import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { resendVerificationSchema } from '@/lib/auth/validation'
import { sendVerificationEmail } from '@/lib/email/verify-email'
import { randomUUID } from 'crypto'
import { logger } from '@/lib/logger'

// 速率限制：同一 email 每 5 分钟最多 1 次（F5-fix: 超过 5000 条时修剪最旧的 20%）
const resendRateLimit = new Map<string, number>()
const RESEND_INTERVAL = 5 * 60 * 1000 // 5 分钟
const MAX_ENTRIES = 5000

function pruneResendRateLimit(): void {
  if (resendRateLimit.size < MAX_ENTRIES) return
  const entries = Array.from(resendRateLimit.entries()).sort((a, b) => a[1] - b[1])
  const toDelete = Math.floor(MAX_ENTRIES * 0.2)
  for (let i = 0; i < toDelete && i < entries.length; i++) {
    resendRateLimit.delete(entries[i][0])
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const result = resendVerificationSchema.safeParse(body)

    if (!result.success) {
      return NextResponse.json(
        { message: '如果该邮箱已注册，验证邮件已重新发送' },
        { status: 200 }
      )
    }

    const { email } = result.data

    pruneResendRateLimit()

    // 速率限制检查
    const lastSent = resendRateLimit.get(email)
    if (lastSent && Date.now() - lastSent < RESEND_INTERVAL) {
      return NextResponse.json(
        { message: '如果该邮箱已注册，验证邮件已重新发送' },
        { status: 200 }
      )
    }

    const user = await prisma.user.findUnique({ where: { email } })

    // 统一返回，不泄露注册状态
    if (!user || user.emailVerified) {
      return NextResponse.json(
        { message: '如果该邮箱已注册，验证邮件已重新发送' },
        { status: 200 }
      )
    }

    // 生成新 token
    const verifyToken = randomUUID()
    const verifyTokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000)

    await prisma.user.update({
      where: { id: user.id },
      data: { verifyToken, verifyTokenExpiry },
    })

    const verifyUrl = `${process.env.NEXT_PUBLIC_BASE_URL}/api/auth/verify?token=${verifyToken}`
    await sendVerificationEmail(email, verifyUrl)
    logger.info({ email }, '重新发送验证邮件')

    resendRateLimit.set(email, Date.now())

    return NextResponse.json(
      { message: '如果该邮箱已注册，验证邮件已重新发送' },
      { status: 200 }
    )
  } catch (error) {
    logger.error({ error }, '重新发送验证邮件失败')
    return NextResponse.json(
      { message: '如果该邮箱已注册，验证邮件已重新发送' },
      { status: 200 }
    )
  }
}
