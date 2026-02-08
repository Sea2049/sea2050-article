import { createElement } from 'react'
import { VerifyEmailTemplate } from './templates/verify-email'
import { sendEmail } from './sender'

export async function sendVerificationEmail(email: string, verifyUrl: string): Promise<boolean> {
  return sendEmail(
    email,
    '验证您的邮箱 - PIP 论文智能获取与分析平台',
    createElement(VerifyEmailTemplate, { verifyUrl })
  )
}
