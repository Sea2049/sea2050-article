import { z } from 'zod'

export const registerSchema = z.object({
  email: z.string().email('请输入有效的邮箱地址'),
  confirmEmail: z.string().email('请输入有效的邮箱地址'),
  password: z
    .string()
    .min(8, '密码至少 8 个字符')
    .regex(/[a-zA-Z]/, '密码至少包含 1 个字母')
    .regex(/[0-9]/, '密码至少包含 1 个数字'),
}).refine((data) => data.email === data.confirmEmail, {
  message: '邮箱不一致',
  path: ['confirmEmail'],
})

export const loginSchema = z.object({
  email: z.string().email('请输入有效的邮箱地址'),
  password: z.string().min(1, '请输入密码'),
})

export const onboardingSchema = z.object({
  arxivCategory: z.string().min(1, '请选择一个研究领域'),
  keywords: z.array(z.string()).max(3, '最多 3 个关键词').optional(),
})

export const resendVerificationSchema = z.object({
  email: z.string().email('请输入有效的邮箱地址'),
})

const ALLOWED_CATEGORIES = ['cs.RO', 'cs.AI', 'cs.LG', 'cs.CL', 'q-fin', 'eess', 'physics', 'math']

export const subscriptionUpdateSchema = z.object({
  arxivCategory: z.string().refine((c) => ALLOWED_CATEGORIES.includes(c)).optional(),
  keywords: z.array(z.string().max(50)).max(3).optional(),
  pushEnabled: z.boolean().optional(),
}).strict()
