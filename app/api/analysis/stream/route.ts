import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { getSession } from '@/lib/auth/session'
import { streamWithFallback } from '@/lib/llm/provider'
import { buildOverviewPrompt } from '@/lib/llm/prompts'
import { sanitizeLLMOutput } from '@/lib/llm/output-sanitizer'
import { getAnalysisCache, setAnalysisCache } from '@/lib/cache/analysis-cache'
import { reserveBudget, correctCost } from '@/lib/llm/budget'
import { logger } from '@/lib/logger'
import { LLMStreamMessage } from '@/lib/llm/types'

export async function GET(request: NextRequest) {
  const session = await getSession()
  if (!session) {
    return new Response(JSON.stringify({ error: '请先登录' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const paperIds = request.nextUrl.searchParams.get('paperIds')?.split(',').filter(Boolean)
  const question = request.nextUrl.searchParams.get('question') || undefined

  if (!paperIds || paperIds.length === 0) {
    return new Response(JSON.stringify({ error: '请提供论文 ID' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const papers = await prisma.paper.findMany({
    where: { arxivId: { in: paperIds } },
  })

  if (papers.length === 0) {
    return new Response(JSON.stringify({ error: '未找到指定论文' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      function sendSSE(msg: LLMStreamMessage) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(msg)}\n\n`))
      }

      // F4-fix: 串行处理每篇论文，避免并发 enqueue 竞态
      for (const paper of papers) {
        const cached = await getAnalysisCache(paper.id, 'overview')
        if (cached) {
          sendSSE({ paper_id: paper.arxivId, chunk: cached.content, done: true })
          continue
        }

        const estimatedCost = 0.003
        const budget = await reserveBudget(estimatedCost)
        if (!budget.allowed) {
          sendSSE({
            paper_id: paper.arxivId,
            chunk: '今日 AI 分析额度已用完，明天自动恢复',
            done: true,
            budget_exceeded: true,
          })
          continue
        }

        const { systemPrompt, userPrompt } = buildOverviewPrompt(
          paper.title,
          paper.abstract,
          question
        )

        let fullContent = ''
        try {
          const usage = await streamWithFallback(userPrompt, systemPrompt, (chunk) => {
            fullContent += chunk
          })

          // F3-fix: 仅发送清洗后的概述，不发送原始 JSON
          const sanitized = sanitizeLLMOutput(fullContent)
          sendSSE({ paper_id: paper.arxivId, chunk: sanitized.overview, done: true })

          await setAnalysisCache(paper.id, 'overview', sanitized.overview, usage.cost)

          const today = new Date()
          today.setHours(0, 0, 0, 0)
          await correctCost(today, usage.cost, estimatedCost)
        } catch (error) {
          logger.error({ error, paperId: paper.arxivId }, 'LLM 分析失败')
          sendSSE({ paper_id: paper.arxivId, chunk: '分析生成失败，请稍后重试', done: true })
        }
      }

      controller.close()
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  })
}
