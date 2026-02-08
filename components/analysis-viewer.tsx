'use client'

import { LoadingSpinner } from '@/components/ui/loading-spinner'

interface AnalysisViewerProps {
  content: string
  done: boolean
  budgetExceeded?: boolean
  error?: boolean
}

export function AnalysisViewer({ content, done, budgetExceeded, error }: AnalysisViewerProps) {
  if (error) {
    return (
      <div className="p-3 rounded-lg bg-red-50 text-[var(--danger)] text-sm">
        分析生成失败，请稍后重试
      </div>
    )
  }

  if (budgetExceeded) {
    return (
      <div className="p-3 rounded-lg bg-yellow-50 text-yellow-700 text-sm">
        今日 AI 分析额度已用完，明天自动恢复
      </div>
    )
  }

  if (!content && !done) {
    return (
      <div className="flex items-center gap-2 text-sm text-[var(--muted)]">
        <LoadingSpinner size="sm" />
        <span>AI 分析中...</span>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <div className="text-sm leading-relaxed text-[var(--foreground)]">
        {content}
        {!done && <span className="animate-pulse">▊</span>}
      </div>
      {done && (
        <p className="text-xs text-[var(--muted)] italic">
          AI 生成，仅供参考
        </p>
      )}
    </div>
  )
}
