'use client'

import { useState } from 'react'
import { Card } from '@/components/ui/card'
import { AnalysisViewer } from '@/components/analysis-viewer'
import { ArxivPaper } from '@/lib/arxiv/types'

interface PaperCardProps {
  paper: ArxivPaper
  analysis?: {
    content: string
    done: boolean
    budgetExceeded?: boolean
    error?: boolean
  }
}

export function PaperCard({ paper, analysis }: PaperCardProps) {
  const [expanded, setExpanded] = useState(false)

  const date = new Date(paper.published).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  return (
    <Card className="hover:shadow-md transition-shadow">
      <div className="space-y-3">
        {/* 标题 */}
        <h3 className="text-lg font-semibold leading-tight">
          <a
            href={`https://arxiv.org/abs/${paper.arxivId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[var(--primary)] transition-colors"
          >
            {paper.title}
          </a>
        </h3>

        {/* 元信息 */}
        <div className="flex flex-wrap gap-2 text-sm text-[var(--muted)]">
          <span>{paper.authors.slice(0, 3).join(', ')}{paper.authors.length > 3 ? ' 等' : ''}</span>
          <span>·</span>
          <span>{date}</span>
          <span>·</span>
          <span className="text-xs bg-[var(--secondary)] px-2 py-0.5 rounded">{paper.arxivId}</span>
        </div>

        {/* AI 分析 */}
        {analysis && (
          <div className="pt-2 border-t border-[var(--border)]">
            <AnalysisViewer {...analysis} />
          </div>
        )}

        {/* 展开/折叠摘要 */}
        <div>
          <button
            onClick={() => setExpanded(!expanded)}
            className="text-sm text-[var(--primary)] hover:underline"
          >
            {expanded ? '收起摘要' : '查看摘要'}
          </button>
          {expanded && (
            <p className="mt-2 text-sm text-[var(--muted)] leading-relaxed">
              {paper.abstract}
            </p>
          )}
        </div>

        {/* 操作按钮 */}
        <div className="flex gap-3 pt-1">
          <a
            href={paper.pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-[var(--primary)] hover:underline flex items-center gap-1"
          >
            📄 下载 PDF
          </a>
          <a
            href={`/paper/${paper.arxivId}`}
            className="text-sm text-[var(--primary)] hover:underline flex items-center gap-1"
          >
            📋 查看详情
          </a>
        </div>
      </div>
    </Card>
  )
}
