'use client'

import { Suspense, useState, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import Link from 'next/link'

function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)
  const [showResend, setShowResend] = useState(false)
  const [resendEmail, setResendEmail] = useState('')
  const [resendLoading, setResendLoading] = useState(false)
  const searchParams = useSearchParams()
  const router = useRouter()

  useEffect(() => {
    if (searchParams.get('verified') === 'true') {
      setInfo('邮箱验证成功，请登录')
    }
    if (searchParams.get('error') === 'invalid_token') {
      setError('验证链接无效或已过期')
      setShowResend(true)
    }
  }, [searchParams])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json()

      if (!res.ok) {
        setError(data.error)
        if (data.code === 'EMAIL_NOT_VERIFIED') {
          setShowResend(true)
          setResendEmail(email)
        }
        return
      }

      if (data.needsOnboarding) {
        router.push('/onboarding')
      } else {
        router.push('/search')
      }
    } catch {
      setError('登录失败，请稍后重试')
    } finally {
      setLoading(false)
    }
  }

  async function handleResend() {
    if (!resendEmail && !email) return
    setResendLoading(true)
    try {
      await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resendEmail || email }),
      })
      setInfo('如果该邮箱已注册，验证邮件已重新发送')
      setShowResend(false)
    } catch {
      // 静默处理
    } finally {
      setResendLoading(false)
    }
  }

  return (
    <Card padding="lg">
      <h1 className="text-2xl font-bold text-center mb-6">登录 PIP</h1>

      {info && (
        <div className="mb-4 p-3 rounded-lg bg-green-50 text-[var(--success)] text-sm">
          {info}
        </div>
      )}

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 text-[var(--danger)] text-sm">
          {error}
          {showResend && (
            <button
              onClick={handleResend}
              disabled={resendLoading}
              className="block mt-2 text-[var(--primary)] hover:underline"
            >
              {resendLoading ? '发送中...' : '重新发送验证邮件'}
            </button>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          id="email"
          type="email"
          label="邮箱"
          placeholder="your@email.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            setResendEmail(e.target.value)
          }}
          required
        />
        <Input
          id="password"
          type="password"
          label="密码"
          placeholder="输入密码"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <Button type="submit" className="w-full" loading={loading}>
          登录
        </Button>
      </form>

      <p className="text-center text-sm text-[var(--muted)] mt-4">
        没有账号？{' '}
        <Link href="/register" className="text-[var(--primary)] hover:underline">
          注册
        </Link>
      </p>
    </Card>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <Card padding="lg">
        <div className="text-center py-8 text-[var(--muted)]">加载中...</div>
      </Card>
    }>
      <LoginForm />
    </Suspense>
  )
}
