'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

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

export default function OnboardingPage() {
  const [selectedCategory, setSelectedCategory] = useState('')
  const [keywords, setKeywords] = useState<string[]>([])
  const [keywordInput, setKeywordInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  function addKeyword() {
    const kw = keywordInput.trim()
    if (kw && keywords.length < 3 && !keywords.includes(kw)) {
      setKeywords([...keywords, kw])
      setKeywordInput('')
    }
  }

  function removeKeyword(index: number) {
    setKeywords(keywords.filter((_, i) => i !== index))
  }

  async function handleSubmit() {
    if (!selectedCategory) {
      setError('请选择一个研究领域')
      return
    }

    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/auth/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          arxivCategory: selectedCategory,
          keywords: keywords.length > 0 ? keywords : undefined,
        }),
      })

      if (!res.ok) {
        const data = await res.json()
        setError(data.error || '保存失败')
        return
      }

      router.push('/search')
    } catch {
      setError('保存失败，请稍后重试')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card padding="lg">
      <div className="space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-2">设置您的研究偏好</h1>
          <p className="text-[var(--muted)] text-sm">
            选择关注的领域，我们将为您推送最新论文
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 text-[var(--danger)] text-sm">{error}</div>
        )}

        {/* 领域选择 */}
        <div>
          <label className="block text-sm font-medium mb-3">选择研究领域</label>
          <div className="grid grid-cols-2 gap-2">
            {ARXIV_CATEGORIES.map((cat) => (
              <button
                key={cat.value}
                onClick={() => setSelectedCategory(cat.value)}
                className={`p-3 rounded-lg border text-sm text-left transition-colors
                  ${
                    selectedCategory === cat.value
                      ? 'border-[var(--primary)] bg-blue-50 text-[var(--primary)]'
                      : 'border-[var(--border)] hover:bg-[var(--secondary)]'
                  }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* 关键词 */}
        <div>
          <label className="block text-sm font-medium mb-2">
            英文关键词（可选，最多 3 个）
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addKeyword())}
              placeholder="例：reinforcement learning"
              className="flex-1 px-3 py-2 rounded-lg border border-[var(--border)] text-sm
                bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              disabled={keywords.length >= 3}
            />
            <Button variant="secondary" size="sm" onClick={addKeyword} disabled={keywords.length >= 3}>
              添加
            </Button>
          </div>
          {keywords.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {keywords.map((kw, i) => (
                <span
                  key={i}
                  className="px-2 py-1 bg-[var(--secondary)] rounded text-sm flex items-center gap-1"
                >
                  {kw}
                  <button onClick={() => removeKeyword(i)} className="text-[var(--muted)] hover:text-[var(--danger)]">
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <Button className="w-full" onClick={handleSubmit} loading={loading}>
          开始使用
        </Button>
      </div>
    </Card>
  )
}
