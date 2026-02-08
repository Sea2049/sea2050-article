import cron from 'node-cron'
import { prisma } from '@/lib/db'
import { executeDailyPush } from './daily-push'
import { logger } from '@/lib/logger'

let initialized = false
let pushRunning = false // F17-fix: 执行锁，防止补跑与定时重叠

function getTodayDate(): Date {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

async function runPushWithLock(): Promise<void> {
  if (pushRunning) {
    logger.warn('每日推送已在执行中，跳过')
    return
  }
  pushRunning = true
  try {
    await executeDailyPush()
  } finally {
    pushRunning = false
  }
}

async function checkAndRunMissedPush(): Promise<void> {
  const today = getTodayDate()

  try {
    const todayLog = await prisma.cronExecutionLog.findFirst({
      where: {
        date: today,
        taskType: 'daily_push',
        status: 'success',
      },
    })

    if (!todayLog) {
      logger.info('今日推送未成功执行，启动补跑')
      await runPushWithLock()
    } else {
      logger.info('今日推送已成功执行，跳过')
    }
  } catch (error) {
    logger.error({ error }, '检查补跑失败')
  }
}

export function initCronScheduler(): void {
  if (initialized) {
    logger.info('Cron 调度器已初始化，跳过')
    return
  }

  initialized = true

  cron.schedule('0 0 * * *', async () => {
    logger.info('Cron 每日推送任务触发')
    await runPushWithLock()
  })

  logger.info('Cron 调度器已注册：每日 00:00 UTC (08:00 UTC+8)')

  checkAndRunMissedPush()
}
