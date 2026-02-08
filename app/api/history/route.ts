import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getSession } from '@/lib/auth/session'

export async function GET(request: NextRequest) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: '请先登录' }, { status: 401 })
  }

  const page = parseInt(request.nextUrl.searchParams.get('page') || '1', 10)
  const limit = 20
  const skip = (page - 1) * limit

  const [histories, total] = await Promise.all([
    prisma.searchHistory.findMany({
      where: { userId: session.userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip,
    }),
    prisma.searchHistory.count({ where: { userId: session.userId } }),
  ])

  return NextResponse.json({
    histories,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  })
}
