import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getSession } from '@/lib/auth/session'
import { preprocessQuery } from '@/lib/arxiv/query-preprocessor'
import { searchArxiv } from '@/lib/arxiv/client'
import { getSearchCache, setSearchCache } from '@/lib/cache/search-cache'
import { logger } from '@/lib/logger'

export async function GET(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: '请先登录' }, { status: 401 })
    }

    const q = request.nextUrl.searchParams.get('q')
    const count = parseInt(request.nextUrl.searchParams.get('count') || '3', 10)

    if (!q || q.trim().length === 0) {
      return NextResponse.json({ error: '请输入搜索关键词' }, { status: 400 })
    }

    const maxResults = Math.min(Math.max(count, 1), 20)

    // 1. 查询预处理
    const processed = await preprocessQuery(q)

    // 2. 查搜索缓存
    const cached = await getSearchCache(processed.arxivQuery)
    if (cached) {
      logger.info({ query: q, cached: true }, '搜索缓存命中')
      // 记录搜索历史
      await prisma.searchHistory.create({
        data: { userId: session.userId, query: q },
      })
      return NextResponse.json({
        papers: cached,
        processedQuery: processed.processedKeywords,
        isQuestion: processed.isQuestion,
        cached: true,
      })
    }

    // 3. 调用 arXiv API
    const papers = await searchArxiv(processed.arxivQuery, maxResults)

    // 4. F11-fix: 批量 upsert，减少 N+1 查询
    await prisma.$transaction(
      papers.map((paper) =>
        prisma.paper.upsert({
          where: { arxivId: paper.arxivId },
          update: {
            title: paper.title,
            abstract: paper.abstract,
            authors: paper.authors,
            publishedAt: new Date(paper.published),
            pdfUrl: paper.pdfUrl,
          },
          create: {
            arxivId: paper.arxivId,
            title: paper.title,
            abstract: paper.abstract,
            authors: paper.authors,
            publishedAt: new Date(paper.published),
            pdfUrl: paper.pdfUrl,
          },
        })
      )
    )

    // 5. 写搜索缓存
    await setSearchCache(processed.arxivQuery, papers)

    // 6. 记录搜索历史
    await prisma.searchHistory.create({
      data: { userId: session.userId, query: q },
    })

    return NextResponse.json({
      papers,
      processedQuery: processed.processedKeywords,
      isQuestion: processed.isQuestion,
      cached: false,
    })
  } catch (error) {
    logger.error({ error }, '论文搜索失败')
    const message =
      error instanceof Error && error.message.includes('arXiv')
        ? '论文数据源暂时不可用，请稍后重试'
        : '搜索失败，请稍后重试'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
