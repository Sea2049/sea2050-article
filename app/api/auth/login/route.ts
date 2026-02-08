import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { comparePassword } from '@/lib/auth/password'
import { createSession } from '@/lib/auth/session'
import { loginSchema } from '@/lib/auth/validation'
import { logger } from '@/lib/logger'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const result = loginSchema.safeParse(body)

    if (!result.success) {
      return NextResponse.json(
        { error: '请输入有效的邮箱和密码' },
        { status: 400 }
      )
    }

    const { email, password } = result.data

    const user = await prisma.user.findUnique({ where: { email } })
    if (!user) {
      return NextResponse.json({ error: '邮箱或密码错误' }, { status: 401 })
    }

    const passwordMatch = await comparePassword(password, user.passwordHash)
    if (!passwordMatch) {
      return NextResponse.json({ error: '邮箱或密码错误' }, { status: 401 })
    }

    if (!user.emailVerified) {
      return NextResponse.json(
        { error: '请先验证邮箱', code: 'EMAIL_NOT_VERIFIED' },
        { status: 403 }
      )
    }

    // 签发 JWT → Set-Cookie
    await createSession({
      userId: user.id,
      email: user.email,
      tokenVersion: user.tokenVersion,
    })

    const needsOnboarding = user.arxivCategories.length === 0

    logger.info({ userId: user.id }, '登录成功')
    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        arxivCategories: user.arxivCategories,
        keywords: user.keywords,
      },
      needsOnboarding,
    })
  } catch (error) {
    logger.error({ error }, '登录失败')
    return NextResponse.json({ error: '登录失败，请稍后重试' }, { status: 500 })
  }
}
