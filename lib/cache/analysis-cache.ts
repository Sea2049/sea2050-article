import { prisma } from '@/lib/db'
import { logger } from '@/lib/logger'

const CACHE_TTL = 7 * 24 * 60 * 60 * 1000 // 7 天

export interface CachedAnalysis {
  content: string
  cost: number
}

export async function getAnalysisCache(
  paperId: string,
  mode: string = 'overview'
): Promise<CachedAnalysis | null> {
  try {
    const cached = await prisma.analysis.findUnique({
      where: { paperId_mode: { paperId, mode } },
    })

    if (!cached) return null
    if (cached.expiresAt < new Date()) {
      await prisma.analysis.delete({ where: { paperId_mode: { paperId, mode } } }).catch(() => {})
      return null
    }

    return { content: cached.content, cost: cached.cost }
  } catch (error) {
    logger.error({ error }, '分析缓存读取失败')
    return null
  }
}

export async function setAnalysisCache(
  paperId: string,
  mode: string,
  content: string,
  cost: number
): Promise<void> {
  const expiresAt = new Date(Date.now() + CACHE_TTL)

  try {
    // upsert 避免与 @@unique 冲突
    await prisma.analysis.upsert({
      where: { paperId_mode: { paperId, mode } },
      update: {
        content,
        cost,
        expiresAt,
      },
      create: {
        paperId,
        mode,
        content,
        cost,
        expiresAt,
      },
    })
  } catch (error) {
    logger.error({ error }, '分析缓存写入失败')
  }
}
