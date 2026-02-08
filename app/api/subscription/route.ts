import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getSession } from '@/lib/auth/session'
import { subscriptionUpdateSchema } from '@/lib/auth/validation'
import { logger } from '@/lib/logger'

export async function GET() {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: '请先登录' }, { status: 401 })
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      arxivCategories: true,
      keywords: true,
      pushEnabled: true,
      email: true,
    },
  })

  return NextResponse.json(user)
}

export async function PUT(request: NextRequest) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: '请先登录' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const result = subscriptionUpdateSchema.safeParse(body)
    if (!result.success) {
      return NextResponse.json({ error: '输入校验失败', details: result.error.flatten() }, { status: 400 })
    }
    const { arxivCategory, keywords, pushEnabled } = result.data

    const updateData: Record<string, unknown> = {}
    if (arxivCategory !== undefined) {
      updateData.arxivCategories = [arxivCategory]
    }
    if (keywords !== undefined) {
      updateData.keywords = keywords
    }
    if (pushEnabled !== undefined) {
      updateData.pushEnabled = pushEnabled
    }

    await prisma.user.update({
      where: { id: session.userId },
      data: updateData,
    })

    logger.info({ userId: session.userId, updateData }, '用户偏好已更新')
    return NextResponse.json({ success: true })
  } catch (error) {
    logger.error({ error }, '更新偏好失败')
    return NextResponse.json({ error: '更新失败' }, { status: 500 })
  }
}
