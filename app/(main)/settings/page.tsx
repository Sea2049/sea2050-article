'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { LoadingSpinner } from '@/components/ui/loading-spinner'

const ARXIV_CATEGORIES = [
  { value: 'cs.RO', label: '机器人学 (cs.RO)' },
  { value: 'cs.AI', label: '人工智能 (cs.AI)' },
  { value: 'cs.LG', label: '机器学习 (cs.LG)' },
  { value: 'cs.CL', label: '计算语言学 (cs.CL)' },
  { value: 'q-fin', label: '量化金融 (q-fin.*)' },
  { value: 'eess', label: '电气与系统科学 (eess.*)' },
  { value: 'physics', label: '物理学 (physics.*)' },
  { value: 'math', label: '数学 (math.*)' },
]

export default function SettingsPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [email, setEmail] = useState('')
  const [category, setCategory] = useState('')
  const [keywords, setKeywords] = useState<string[]>([])
  const [keywordInput, setKeywordInput] = useState('')
  const [pushEnabled, setPushEnabled] = useState(true)
  const [message, setMessage] = useState('')

  useEffect(() => {
    fetch('/api/subscription')
      .then((res) => res.json())
      .then((data) => {
        setEmail(data.email || '')
        setCategory(data.arxivCategories?.[0] || '')
        setKeywords(data.keywords || [])
        setPushEnabled(data.pushEnabled ?? true)
      })
      .finally(() => setLoading(false))
  }, [])

  function addKeyword() {
    const kw = keywordInput.trim()
    if (kw && keywords.length < 3 && !keywords.includes(kw)) {
      setKeywords([...keywords, kw])
      setKeywordInput('')
    }
  }

  async function handleSave() {
    setSaving(true)
    setMessage('')
    try {
      const res = await fetch('/api/subscription', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ arxivCategory: category, keywords, pushEnabled }),
      })
      if (res.ok) {
        setMessage('设置已保存')
      } else {
        setMessage('保存失败，请重试')
      }
    } catch {
      setMessage('保存失败，请重试')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto py-8 px-4">
        <LoadingSpinner className="mt-20" />
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto py-8 px-4">
      <h1 className="text-2xl font-bold mb-6">设置</h1>

      <div className="space-y-6">
        {/* 邮箱 */}
        <Card>
          <label className="block text-sm font-medium mb-1">邮箱</label>
          <p className="text-[var(--muted)]">{email}</p>
        </Card>

        {/* 研究领域 */}
        <Card>
          <label className="block text-sm font-medium mb-3">研究领域</label>
          <div className="grid grid-cols-2 gap-2">
            {ARXIV_CATEGORIES.map((cat) => (
              <button
                key={cat.value}
                onClick={() => setCategory(cat.value)}
                className={`p-2 rounded-lg border text-sm text-left transition-colors
                  ${
                    category === cat.value
                      ? 'border-[var(--primary)] bg-blue-50 text-[var(--primary)]'
                      : 'border-[var(--border)] hover:bg-[var(--secondary)]'
                  }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </Card>

        {/* 关键词 */}
        <Card>
          <label className="block text-sm font-medium mb-2">关键词（最多 3 个）</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addKeyword())}
              placeholder="英文关键词"
              className="flex-1 px-3 py-2 rounded-lg border border-[var(--border)] text-sm
                bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              disabled={keywords.length >= 3}
            />
            <Button variant="secondary" size="sm" onClick={addKeyword}>
              添加
            </Button>
          </div>
          {keywords.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {keywords.map((kw, i) => (
                <span key={i} className="px-2 py-1 bg-[var(--secondary)] rounded text-sm flex items-center gap-1">
                  {kw}
                  <button
                    onClick={() => setKeywords(keywords.filter((_, idx) => idx !== i))}
                    className="text-[var(--muted)] hover:text-[var(--danger)]"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </Card>

        {/* 推送设置 */}
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <label className="block text-sm font-medium">每日论文推送</label>
              <p className="text-xs text-[var(--muted)]">每天 8:00 推送您关注领域的最新论文</p>
            </div>
            <button
              onClick={() => setPushEnabled(!pushEnabled)}
              className={`relative w-12 h-6 rounded-full transition-colors ${
                pushEnabled ? 'bg-[var(--primary)]' : 'bg-gray-300'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${
                  pushEnabled ? 'translate-x-6' : ''
                }`}
              />
            </button>
          </div>
        </Card>

        {message && (
          <p className={`text-sm ${message.includes('失败') ? 'text-[var(--danger)]' : 'text-[var(--success)]'}`}>
            {message}
          </p>
        )}

        <Button className="w-full" onClick={handleSave} loading={saving}>
          保存设置
        </Button>
      </div>
    </div>
  )
}
