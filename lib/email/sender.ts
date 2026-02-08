import { Resend } from 'resend'
import { logger } from '@/lib/logger'
import { ReactElement } from 'react'

let resendClient: Resend | null = null

function getEmailFrom(): string {
  return process.env.EMAIL_FROM || 'PIP 论文平台 <noreply@pip.com>'
}

function getResend(): Resend {
  if (!resendClient) {
    const apiKey = process.env.RESEND_API_KEY
    if (!apiKey) throw new Error('RESEND_API_KEY 未配置')
    resendClient = new Resend(apiKey)
  }
  return resendClient
}

// 累计失败计数（每日重置）
let dailyFailCount = 0
let lastResetDate = new Date().toDateString()

function checkAndResetDailyCount() {
  const today = new Date().toDateString()
  if (today !== lastResetDate) {
    dailyFailCount = 0
    lastResetDate = today
  }
}

async function sendAlertWebhook(message: string) {
  const webhookUrl = process.env.ALERT_WEBHOOK_URL
  if (!webhookUrl) return

  try {
    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: message, content: message }),
    })
  } catch (error) {
    logger.error({ error }, 'Webhook 告警发送失败')
  }
}

async function triggerAlert(failCount: number, lastError: string) {
  const alertMessage = `[PIP 告警] 邮件服务异常：当日累计失败 ${failCount} 次。最近错误：${lastError}`

  // 1. FATAL 日志（始终写入）
  logger.fatal({ failCount, lastError }, alertMessage)

  // 2. 尝试告警邮件给管理员
  const adminEmail = process.env.ADMIN_EMAIL
  if (adminEmail) {
    try {
      const resend = getResend()
      await resend.emails.send({
        from: process.env.EMAIL_FROM || 'PIP 告警 <alert@pip.com>',
        to: adminEmail,
        subject: `[PIP 告警] 邮件服务异常 - 累计失败 ${failCount} 次`,
        text: alertMessage,
      })
    } catch {
      logger.fatal('告警邮件发送也失败了，仅依赖日志和 webhook')
    }
  }

  // 3. Webhook 通知（若配置）
  await sendAlertWebhook(alertMessage)
}

export async function sendEmail(
  to: string,
  subject: string,
  react: ReactElement
): Promise<boolean> {
  checkAndResetDailyCount()

  const resend = getResend()
  let lastError = ''

  // 重试 1 次
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const { error } = await resend.emails.send({
        from: getEmailFrom(), // F20: 使用 EMAIL_FROM 环境变量
        to,
        subject,
        react,
      })

      if (error) {
        lastError = JSON.stringify(error)
        logger.warn({ to, subject, attempt, error }, '邮件发送失败')
        continue
      }

      logger.info({ to, subject }, '邮件发送成功')
      return true
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error)
      logger.warn({ to, subject, attempt, error: lastError }, '邮件发送异常')
    }
  }

  // 两次都失败
  dailyFailCount++
  logger.error({ to, subject, dailyFailCount }, '邮件发送最终失败')

  // F21-fix: 累计失败 ≥ 3 → 双通道告警
  if (dailyFailCount >= 3) {
    await triggerAlert(dailyFailCount, lastError)
  }

  return false
}
