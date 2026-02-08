'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import Link from 'next/link'

export default function RegisterPage() {
  const [email, setEmail] = useState('')
  const [confirmEmail, setConfirmEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  const validatePassword = (pwd: string) => {
    const issues: string[] = []
    if (pwd.length < 8) issues.push('至少 8 个字符')
    if (!/[a-zA-Z]/.test(pwd)) issues.push('至少 1 个字母')
    if (!/[0-9]/.test(pwd)) issues.push('至少 1 个数字')
    return issues
  }

  const passwordIssues = validatePassword(password)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrors({})

    if (email !== confirmEmail) {
      setErrors({ confirmEmail: '邮箱不一致' })
      return
    }

    if (passwordIssues.length > 0) {
      setErrors({ password: passwordIssues.join('、') })
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, confirmEmail, password }),
      })
      const data = await res.json()

      if (!res.ok) {
        if (data.details) {
          const fieldErrors: Record<string, string> = {}
          for (const [key, value] of Object.entries(data.details)) {
            fieldErrors[key] = (value as string[]).join('、')
          }
          setErrors(fieldErrors)
        } else {
          setErrors({ general: data.error })
        }
        return
      }

      setSuccess(true)
    } catch {
      setErrors({ general: '注册失败，请稍后重试' })
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <Card padding="lg">
        <div className="text-center">
          <div className="text-4xl mb-4">📧</div>
          <h2 className="text-xl font-bold mb-2">验证邮件已发送</h2>
          <p className="text-[var(--muted)] mb-4">
            请查收 <strong>{email}</strong> 的邮箱，点击验证链接完成注册。
          </p>
          <p className="text-sm text-[var(--muted)]">
            验证链接 24 小时内有效
          </p>
          <Link href="/login" className="mt-4 inline-block text-[var(--primary)] hover:underline">
            前往登录
          </Link>
        </div>
      </Card>
    )
  }

  return (
    <Card padding="lg">
      <h1 className="text-2xl font-bold text-center mb-6">注册 PIP</h1>
      <p className="text-center text-[var(--muted)] mb-6 text-sm">
        论文智能获取与分析平台
      </p>

      {errors.general && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 text-[var(--danger)] text-sm">
          {errors.general}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          id="email"
          type="email"
          label="邮箱"
          placeholder="your@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
          required
        />
        <Input
          id="confirmEmail"
          type="email"
          label="确认邮箱"
          placeholder="再次输入邮箱"
          value={confirmEmail}
          onChange={(e) => setConfirmEmail(e.target.value)}
          error={errors.confirmEmail}
          required
        />
        <div>
          <Input
            id="password"
            type="password"
            label="密码"
            placeholder="至少 8 位，含字母和数字"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            required
          />
          {password.length > 0 && (
            <div className="mt-2 space-y-1">
              {[
                { label: '至少 8 个字符', ok: password.length >= 8 },
                { label: '包含字母', ok: /[a-zA-Z]/.test(password) },
                { label: '包含数字', ok: /[0-9]/.test(password) },
              ].map(({ label, ok }) => (
                <p key={label} className={`text-xs ${ok ? 'text-[var(--success)]' : 'text-[var(--muted)]'}`}>
                  {ok ? '✓' : '○'} {label}
                </p>
              ))}
            </div>
          )}
        </div>

        <Button type="submit" className="w-full" loading={loading}>
          注册
        </Button>
      </form>

      <p className="text-center text-sm text-[var(--muted)] mt-4">
        已有账号？{' '}
        <Link href="/login" className="text-[var(--primary)] hover:underline">
          登录
        </Link>
      </p>
    </Card>
  )
}
