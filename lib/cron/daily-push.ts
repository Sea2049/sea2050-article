import { prisma } from '@/lib/db'
import { buildArxivQuery, searchArxiv } from '@/lib/arxiv/client'
import { streamWithFallback } from '@/lib/llm/provider'
import { buildOverviewPrompt } from '@/lib/llm/prompts'
import { sanitizeLLMOutput } from '@/lib/llm/output-sanitizer'
import { getAnalysisCache, setAnalysisCache } from '@/lib/cache/analysis-cache'
import { reserveBudget, correctCost } from '@/lib/llm/budget'
import { sendEmail } from '@/lib/email/sender'
import { generateUnsubscribeToken } from '@/lib/email/unsubscribe-token'
import { DailyDigestTemplate } from '@/lib/email/templates/daily-digest'
import { ExpandedSearchTemplate } from '@/lib/email/templates/expanded-search'
import { logger } from '@/lib/logger'
import { createElement } from 'react'

const ARXIV_REQUEST_INTERVAL = 3000 // 3 秒间隔
const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function getTodayDate(): Date {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

export async function executeDailyPush(): Promise<void> {
  const startedAt = new Date()
  const today = getTodayDate()
  let usersProcessed = 0
  let emailsFailed = 0
  const errors: string[] = []

  logger.info('每日推送任务开始')

  try {
    // F13-fix: 清理过期缓存
    await prisma.searchCache.deleteMany({ where: { expiresAt: { lt: new Date() } } })
    await prisma.analysis.deleteMany({ where: { expiresAt: { lt: new Date() } } })
    logger.info('过期缓存已清理')

    // 查找所有需要推送的用户
    const users = await prisma.user.findMany({
      where: {
        emailVerified: true,
        pushEnabled: true,
        arxivCategories: { isEmpty: false },
      },
    })

    logger.info({ userCount: users.length }, '待推送用户数')

    for (const user of users) {
      try {
        // 1. 构建 arXiv query
        const arxivQuery = buildArxivQuery(user.arxivCategories, user.keywords)

        // 2. 搜索 arXiv（3s 间隔）
        await sleep(ARXIV_REQUEST_INTERVAL)
        const papers = await searchArxiv(arxivQuery, 5)

        // 3. 过滤已推过的论文
        const existingPushed = await prisma.pushedPaper.findMany({
          where: {
            userId: user.id,
            paper: {
              arxivId: { in: papers.map((p) => p.arxivId) },
            },
          },
          include: { paper: true },
        })
        const pushedArxivIds = new Set(existingPushed.map((pp) => pp.paper.arxivId))
        const newPapers = papers.filter((p) => !pushedArxivIds.has(p.arxivId))

        // 4. 处理无新论文情况
        if (newPapers.length === 0) {
          const newConsecutive = user.consecutiveNoNewDays + 1

          if (newConsecutive < 3) {
            // 跳过
            await prisma.user.update({
              where: { id: user.id },
              data: { consecutiveNoNewDays: newConsecutive },
            })
            usersProcessed++
            continue
          }

          // 连续 3 天无新论文 → 扩展搜索（F8-fix）
          await sleep(ARXIV_REQUEST_INTERVAL)
          const categoryQuery = buildArxivQuery(user.arxivCategories, [])
          const expandedPapers = await searchArxiv(categoryQuery, 5)

          if (expandedPapers.length > 0) {
            const unsubscribeToken = await generateUnsubscribeToken(user.id)
            const unsubscribeUrl = `${BASE_URL}/api/subscription/unsubscribe?token=${unsubscribeToken}`
            const settingsUrl = `${BASE_URL}/settings`

            const emailContent = createElement(ExpandedSearchTemplate, {
              category: user.arxivCategories[0] || '未知领域',
              papers: expandedPapers.map((p) => ({
                title: p.title,
                arxivId: p.arxivId,
                pdfUrl: p.pdfUrl,
              })),
              baseUrl: BASE_URL,
              unsubscribeUrl,
              settingsUrl,
            })

            const sent = await sendEmail(
              user.email,
              `[PIP] ${user.arxivCategories[0]} · 近期热门论文`,
              emailContent
            )

            if (!sent) emailsFailed++
          }

          await prisma.user.update({
            where: { id: user.id },
            data: { consecutiveNoNewDays: newConsecutive },
          })
          usersProcessed++
          continue
        }

        // 5. 存入 Paper 表 + LLM 分析
        const paperDigests: Array<{
          title: string
          arxivId: string
          overview: string
          pdfUrl: string
        }> = []

        for (const paper of newPapers.slice(0, 3)) {
          // upsert Paper
          const dbPaper = await prisma.paper.upsert({
            where: { arxivId: paper.arxivId },
            update: {},
            create: {
              arxivId: paper.arxivId,
              title: paper.title,
              abstract: paper.abstract,
              authors: paper.authors,
              publishedAt: new Date(paper.published),
              pdfUrl: paper.pdfUrl,
            },
          })

          // LLM 分析（查缓存 → 调 LLM）
          let overview = ''
          const cached = await getAnalysisCache(dbPaper.id, 'overview')

          if (cached) {
            overview = cached.content
          } else {
            const budget = await reserveBudget(0.003)
            if (budget.allowed) {
              try {
                const { systemPrompt, userPrompt } = buildOverviewPrompt(paper.title, paper.abstract)
                let fullContent = ''
                const usage = await streamWithFallback(userPrompt, systemPrompt, (chunk) => {
                  fullContent += chunk
                })
                const sanitized = sanitizeLLMOutput(fullContent)
                overview = sanitized.overview
                await setAnalysisCache(dbPaper.id, 'overview', overview, usage.cost)
                await correctCost(today, usage.cost, 0.003)
              } catch (error) {
                logger.warn({ error, paperId: paper.arxivId }, '推送 LLM 分析失败')
                overview = '分析额度已用完'
              }
            } else {
              overview = '分析额度已用完'
            }
          }

          paperDigests.push({
            title: paper.title,
            arxivId: paper.arxivId,
            overview,
            pdfUrl: paper.pdfUrl,
          })
        }

        // 6. F8-fix: 先写 PushedPaper（短事务），再发邮件（避免长事务占连接池）
        const unsubscribeToken = await generateUnsubscribeToken(user.id)
        const unsubscribeUrl = `${BASE_URL}/api/subscription/unsubscribe?token=${unsubscribeToken}`
        const settingsUrl = `${BASE_URL}/settings`
        const dateStr = today.toLocaleDateString('zh-CN')

        const pushedPaperIds: string[] = []
        await prisma.$transaction(async (tx) => {
          for (const paper of newPapers.slice(0, 3)) {
            const dbPaper = await tx.paper.findUnique({ where: { arxivId: paper.arxivId } })
            if (dbPaper) {
              const pp = await tx.pushedPaper.create({
                data: { userId: user.id, paperId: dbPaper.id },
              })
              pushedPaperIds.push(pp.id)
            }
          }
        })

        const emailContent = createElement(DailyDigestTemplate, {
          category: user.arxivCategories[0] || '未知领域',
          papers: paperDigests,
          date: dateStr,
          baseUrl: BASE_URL,
          unsubscribeUrl,
          settingsUrl,
        })

        const sent = await sendEmail(
          user.email,
          `[PIP] ${user.arxivCategories[0]} · ${paperDigests.length}篇新论文 · ${dateStr}`,
          emailContent
        )

        if (!sent) {
          emailsFailed++
          await prisma.pushedPaper.deleteMany({ where: { id: { in: pushedPaperIds } } })
        }

        // 重置连续无新论文天数
        await prisma.user.update({
          where: { id: user.id },
          data: { consecutiveNoNewDays: 0 },
        })

        usersProcessed++
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error)
        logger.error({ userId: user.id, error: errorMsg }, '用户推送失败')
        errors.push(`User ${user.id}: ${errorMsg}`)
        usersProcessed++
      }
    }

    // 写入执行日志
    const status =
      emailsFailed === 0
        ? 'success'
        : emailsFailed < users.length
        ? 'partial_failure'
        : 'failed'

    await prisma.cronExecutionLog.create({
      data: {
        date: today,
        taskType: 'daily_push',
        status,
        usersProcessed,
        emailsFailed,
        startedAt,
        finishedAt: new Date(),
        errorLog: errors.length > 0 ? errors.join('\n') : null,
      },
    })

    logger.info({ status, usersProcessed, emailsFailed }, '每日推送任务完成')
  } catch (error) {
    logger.error({ error }, '每日推送任务异常')

    await prisma.cronExecutionLog.create({
      data: {
        date: today,
        taskType: 'daily_push',
        status: 'failed',
        usersProcessed,
        emailsFailed,
        startedAt,
        finishedAt: new Date(),
        errorLog: error instanceof Error ? error.message : String(error),
      },
    })
  }
}
