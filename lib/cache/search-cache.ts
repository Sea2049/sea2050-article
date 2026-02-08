import { prisma } from '@/lib/db'
import { ArxivPaper } from '@/lib/arxiv/types'
import { createHash } from 'crypto'
import { logger } from '@/lib/logger'

const CACHE_TTL = 60 * 60 * 1000 // 1 小时

function hashQuery(query: string): string {
  return createHash('sha256').update(query.toLowerCase().trim()).digest('hex')
}

export async function getSearchCache(query: string): Promise<ArxivPaper[] | null> {
  const queryHash = hashQuery(query)

  try {
    const cached = await prisma.searchCache.findUnique({
      where: { queryHash },
    })

    if (!cached) return null
    if (cached.expiresAt < new Date()) {
      await prisma.searchCache.delete({ where: { queryHash } }).catch(() => {})
      return null
    }

    return JSON.parse(cached.resultsJson) as ArxivPaper[]
  } catch (error) {
    logger.error({ error }, '搜索缓存读取失败')
    return null
  }
}

export async function setSearchCache(query: string, results: ArxivPaper[]): Promise<void> {
  const queryHash = hashQuery(query)
  const expiresAt = new Date(Date.now() + CACHE_TTL)

  try {
    await prisma.searchCache.upsert({
      where: { queryHash },
      update: {
        resultsJson: JSON.stringify(results),
        expiresAt,
      },
      create: {
        queryHash,
        resultsJson: JSON.stringify(results),
        expiresAt,
      },
    })
  } catch (error) {
    logger.error({ error }, '搜索缓存写入失败')
  }
}
