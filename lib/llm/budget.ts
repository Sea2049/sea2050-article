import { prisma } from '@/lib/db'
import { logger } from '@/lib/logger'

const DEFAULT_DAILY_LIMIT = parseFloat(process.env.LLM_DAILY_BUDGET || '5')

function getTodayDate(): Date {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

export async function reserveBudget(
  estimatedCost: number
): Promise<{ allowed: boolean; remaining: number }> {
  const today = getTodayDate()

  try {
    // 原子操作：upsert + 条件更新，防止并发超支（F11-fix）
    const result = await prisma.$queryRawUnsafe<
      Array<{ totalCost: number; callCount: number }>
    >(
      `INSERT INTO "DailyLlmCost" (id, date, "totalCost", "callCount", "updatedAt")
       VALUES (gen_random_uuid(), $1, $2, 1, NOW())
       ON CONFLICT (date) DO UPDATE
       SET "totalCost" = "DailyLlmCost"."totalCost" + $2,
           "callCount" = "DailyLlmCost"."callCount" + 1,
           "updatedAt" = NOW()
       WHERE "DailyLlmCost"."totalCost" + $2 <= $3
       RETURNING "totalCost", "callCount"`,
      today,
      estimatedCost,
      DEFAULT_DAILY_LIMIT
    )

    if (result.length === 0) {
      // 超预算
      const current = await prisma.dailyLlmCost.findUnique({ where: { date: today } })
      const remaining = Math.max(0, DEFAULT_DAILY_LIMIT - (current?.totalCost || 0))
      logger.warn({ estimatedCost, remaining }, 'LLM 日预算不足')
      return { allowed: false, remaining }
    }

    const remaining = DEFAULT_DAILY_LIMIT - result[0].totalCost
    return { allowed: true, remaining }
  } catch (error) {
    logger.error({ error }, '预算检查失败')
    // F10-fix: fail-closed，DB 不可用时拒绝新请求，避免无限 LLM 开支
    return { allowed: false, remaining: 0 }
  }
}

export async function correctCost(
  date: Date,
  actualCost: number,
  estimatedCost: number
): Promise<void> {
  const diff = actualCost - estimatedCost
  if (Math.abs(diff) < 0.0001) return // 差值太小忽略

  try {
    await prisma.$queryRawUnsafe(
      `UPDATE "DailyLlmCost" SET "totalCost" = "totalCost" + $1, "updatedAt" = NOW() WHERE date = $2`,
      diff,
      date
    )
  } catch (error) {
    logger.error({ error, diff }, '成本修正失败')
  }
}
