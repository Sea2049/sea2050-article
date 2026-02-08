import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { logger } from '@/lib/logger'

export async function GET(request: NextRequest) {
  try {
    const token = request.nextUrl.searchParams.get('token')

    if (!token) {
      return NextResponse.redirect(new URL('/login?error=invalid_token', request.url))
    }

    const user = await prisma.user.findFirst({
      where: {
        verifyToken: token,
        verifyTokenExpiry: { gt: new Date() },
      },
    })

    if (!user) {
      return NextResponse.redirect(new URL('/login?error=invalid_token', request.url))
    }

    // 验证邮箱
    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerified: true,
        verifyToken: null,
        verifyTokenExpiry: null,
      },
    })

    logger.info({ userId: user.id }, '邮箱验证成功')
    return NextResponse.redirect(new URL('/login?verified=true', request.url))
  } catch (error) {
    logger.error({ error }, '邮箱验证失败')
    return NextResponse.redirect(new URL('/login?error=server_error', request.url))
  }
}
