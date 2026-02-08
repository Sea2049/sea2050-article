import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getSession, clearSession } from '@/lib/auth/session'
import { setTokenVersionCache } from '@/lib/auth/token-version-cache'
import { logger } from '@/lib/logger'

export async function POST() {
  try {
    const session = await getSession()
    if (session) {
      const user = await prisma.user.update({
        where: { id: session.userId },
        data: { tokenVersion: { increment: 1 } },
        select: { tokenVersion: true },
      })
      // F6-fix: 更新缓存使 middleware 能立即拒绝旧 JWT
      setTokenVersionCache(session.userId, user.tokenVersion)
      logger.info({ userId: session.userId }, '用户登出，tokenVersion 已递增')
    }

    await clearSession()
    return NextResponse.json({ success: true })
  } catch (error) {
    logger.error({ error }, '登出失败')
    await clearSession()
    return NextResponse.json({ success: true })
  }
}
