import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { hashPassword } from '@/lib/auth/password'
import { registerSchema } from '@/lib/auth/validation'
import { sendVerificationEmail } from '@/lib/email/verify-email'
import { randomUUID } from 'crypto'
import { logger } from '@/lib/logger'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const result = registerSchema.safeParse(body)

    if (!result.success) {
      const errors = result.error.flatten()
      return NextResponse.json(
        { error: '输入校验失败', details: errors.fieldErrors },
        { status: 400 }
      )
    }

    const { email, password } = result.data

    // 检查邮箱是否已注册
    const existingUser = await prisma.user.findUnique({ where: { email } })
    if (existingUser) {
      return NextResponse.json({ error: '该邮箱已注册' }, { status: 409 })
    }

    // 创建用户
    const passwordHash = await hashPassword(password)
    const verifyToken = randomUUID()
    const verifyTokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 小时

    await prisma.user.create({
      data: {
        email,
        passwordHash,
        verifyToken,
        verifyTokenExpiry,
      },
    })

    const verifyUrl = `${process.env.NEXT_PUBLIC_BASE_URL}/api/auth/verify?token=${verifyToken}`
    const sent = await sendVerificationEmail(email, verifyUrl)
    logger.info({ email, sent }, '注册成功，验证邮件发送结果')

    if (!sent) {
      logger.warn({ email }, '验证邮件发送失败，用户需使用重新发送功能')
    }

    return NextResponse.json(
      { success: true, message: '验证邮件已发送，请查收邮箱' },
      { status: 201 }
    )
  } catch (error) {
    logger.error({ error }, '注册失败')
    return NextResponse.json({ error: '注册失败，请稍后重试' }, { status: 500 })
  }
}
