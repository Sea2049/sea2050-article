import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export async function GET() {
  try {
    // 验证数据库连接
    await prisma.$queryRawUnsafe('SELECT 1')

    return NextResponse.json({
      status: 'ok',
      db: 'connected',
      timestamp: Date.now(),
    })
  } catch {
    return NextResponse.json(
      {
        status: 'error',
        db: 'disconnected',
        timestamp: Date.now(),
      },
      { status: 503 }
    )
  }
}
