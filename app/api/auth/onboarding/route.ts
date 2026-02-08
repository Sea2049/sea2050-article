import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getSession } from '@/lib/auth/session'
import { onboardingSchema } from '@/lib/auth/validation'
import { logger } from '@/lib/logger'

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: '请先登录' }, { status: 401 })
    }

    const body = await request.json()
    const result = onboardingSchema.safeParse(body)

    if (!result.success) {
      return NextResponse.json(
        { error: '输入校验失败', details: result.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const { arxivCategory, keywords } = result.data

    await prisma.user.update({
      where: { id: session.userId },
      data: {
        arxivCategories: [arxivCategory],
        keywords: keywords || [],
      },
    })

    logger.info({ userId: session.userId, arxivCategory, keywords }, 'Onboarding 完成')
    return NextResponse.json({ success: true })
  } catch (error) {
    logger.error({ error }, 'Onboarding 失败')
    return NextResponse.json({ error: '保存偏好失败，请稍后重试' }, { status: 500 })
  }
}
