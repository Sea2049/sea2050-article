import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { verifyUnsubscribeToken } from '@/lib/email/unsubscribe-token'
import { logger } from '@/lib/logger'

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token')

  if (!token) {
    return new Response(unsubscribeHtml('无效的退订链接', false), {
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    })
  }

  const userId = await verifyUnsubscribeToken(token)
  if (!userId) {
    return new Response(unsubscribeHtml('退订链接无效或已过期', false), {
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    })
  }

  try {
    await prisma.user.update({
      where: { id: userId },
      data: { pushEnabled: false },
    })

    logger.info({ userId }, '用户通过邮件退订推送')
    return new Response(unsubscribeHtml('已成功退订每日论文推送', true), {
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    })
  } catch (error) {
    logger.error({ error, userId }, '退订处理失败')
    return new Response(unsubscribeHtml('退订处理失败，请稍后重试', false), {
      status: 500,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    })
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function unsubscribeHtml(message: string, success: boolean): string {
  const baseUrl = escapeHtml(process.env.NEXT_PUBLIC_BASE_URL || '')
  const safeMessage = escapeHtml(message)
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="utf-8"><title>退订 - PIP</title>
<style>body{font-family:-apple-system,sans-serif;display:flex;justify-content:center;align-items:center;min-height:100vh;background:#f6f9fc}
.card{background:white;padding:48px;border-radius:12px;text-align:center;max-width:400px;box-shadow:0 2px 8px rgba(0,0,0,.1)}
.icon{font-size:48px;margin-bottom:16px}
h1{font-size:20px;margin:0 0 16px}
p{color:#6b7280;font-size:14px}
a{color:#2563eb;text-decoration:none}</style></head>
<body><div class="card">
<div class="icon">${success ? '✅' : '❌'}</div>
<h1>${safeMessage}</h1>
${success ? `<p>如果想重新订阅，请访问 <a href="${baseUrl}/settings">设置页面</a></p>` : ''}
<p style="margin-top:24px"><a href="${baseUrl}">返回 PIP</a></p>
</div></body></html>`
}
