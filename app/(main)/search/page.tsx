'use client'

import { useEffect, useCallback } from 'react'
import { SearchBar } from '@/components/search-bar'
import { PaperCard } from '@/components/paper-card'
import { useSearchStore } from '@/lib/store/search-store'
import { useSSEAnalysis } from '@/lib/hooks/use-sse-analysis'
import { Button } from '@/components/ui/button'

const STEP_MESSAGES: Record<string, string> = {
  preprocessing: '理解您的问题...',
  searching: '正在搜索 arXiv...',
  analyzing: '正在 AI 分析...',
}

export default function SearchPage() {
  const { query, papers, processedQuery, isQuestion, step, error, setQuery, setStep, setError, setPapers } =
    useSearchStore()
  const { analyses, isStreaming, connectionError, startAnalysis, retry } = useSSEAnalysis()

  const handleSearch = useCallback(
    async (q: string) => {
      setQuery(q)
      setStep('preprocessing')
      setError(null)

      try {
        // 如果是纯英文关键词，跳过预处理提示
        const isChinese = /[\u4e00-\u9fff]/.test(q)
        const isQ = /[?？]/.test(q)
        if (!isChinese && !isQ) {
          setStep('searching')
        }

        const res = await fetch(`/api/papers/search?q=${encodeURIComponent(q)}&count=3`)

        if (res.status === 401) {
          setError('请登录后使用搜索功能')
          return
        }

        if (!res.ok) {
          const data = await res.json()
          setError(data.error || '搜索失败')
          return
        }

        const data = await res.json()

        if (data.papers.length === 0) {
          setError('未找到匹配论文，试试更宽泛的关键词？')
          return
        }

        setPapers(data.papers, data.processedQuery, data.isQuestion)

        // 启动 SSE 分析
        const paperIds = data.papers.map((p: { arxivId: string }) => p.arxivId)
        startAnalysis(paperIds, isQ || isChinese ? q : undefined)
      } catch {
        setError('搜索失败，请稍后重试')
      }
    },
    [setQuery, setStep, setError, setPapers, startAnalysis]
  )

  // 连接中断时设置状态
  useEffect(() => {
    if (connectionError) {
      setStep('error')
    }
  }, [connectionError, setStep])

  // 分析完成时更新状态
  useEffect(() => {
    if (!isStreaming && papers.length > 0 && Object.keys(analyses).length > 0) {
      const allDone = Object.values(analyses).every((a) => a.done)
      if (allDone) {
        setStep('done')
      }
    }
  }, [isStreaming, analyses, papers.length, setStep])

  return (
    <div className="max-w-3xl mx-auto py-8 px-4">
      {/* Logo & 标题 */}
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold mb-2">PIP</h1>
        <p className="text-[var(--muted)]">论文智能获取与分析平台</p>
      </div>

      {/* 搜索框 */}
      <SearchBar
        onSearch={handleSearch}
        loading={step === 'preprocessing' || step === 'searching'}
        defaultValue={query}
      />

      {/* 搜索进度 */}
      {step !== 'idle' && step !== 'done' && step !== 'error' && (
        <div className="mt-4 text-center">
          <p className="text-sm text-[var(--primary)] animate-pulse">
            {STEP_MESSAGES[step] || '处理中...'}
          </p>
        </div>
      )}

      {/* 实际查询展示 */}
      {processedQuery && processedQuery !== query && (
        <div className="mt-4 text-sm text-[var(--muted)] flex items-center gap-2">
          <span>搜索关键词：</span>
          <span className="font-mono bg-[var(--secondary)] px-2 py-1 rounded">{processedQuery}</span>
          {isQuestion && <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">问句模式</span>}
        </div>
      )}

      {/* 错误提示 */}
      {error && (
        <div className="mt-6 text-center">
          <p className="text-[var(--danger)] mb-3">{error}</p>
          {error.includes('数据源') && (
            <Button variant="secondary" onClick={() => handleSearch(query)}>
              重试
            </Button>
          )}
        </div>
      )}

      {/* SSE 连接中断 */}
      {connectionError && (
        <div className="mt-4 text-center">
          <p className="text-[var(--danger)] mb-2">连接中断</p>
          <Button
            variant="secondary"
            onClick={() => retry(papers.map((p) => p.arxivId), query)}
          >
            点击重试
          </Button>
        </div>
      )}

      {/* 论文列表 */}
      {papers.length > 0 && (
        <div className="mt-6 space-y-4">
          {papers.map((paper) => (
            <PaperCard
              key={paper.arxivId}
              paper={paper}
              analysis={analyses[paper.arxivId]}
            />
          ))}
        </div>
      )}

      {/* 空状态 - 热门领域示例 */}
      {step === 'idle' && papers.length === 0 && (
        <div className="mt-12 text-center">
          <p className="text-[var(--muted)] mb-4">试试搜索以下话题</p>
          <div className="flex flex-wrap justify-center gap-2">
            {[
              'reinforcement learning robotics',
              'large language model',
              'quantum computing',
              '深度学习在量化金融中的应用',
              'robot manipulation',
            ].map((example) => (
              <button
                key={example}
                onClick={() => handleSearch(example)}
                className="px-3 py-1.5 text-sm rounded-full border border-[var(--border)] 
                  hover:bg-[var(--secondary)] hover:border-[var(--primary)] transition-colors"
              >
                {example}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
