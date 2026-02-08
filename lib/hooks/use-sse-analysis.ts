'use client'

import { useState, useCallback, useRef } from 'react'

interface AnalysisState {
  [paperId: string]: {
    content: string
    done: boolean
    budgetExceeded?: boolean
    error?: boolean
  }
}

export function useSSEAnalysis() {
  const [analyses, setAnalyses] = useState<AnalysisState>({})
  const [isStreaming, setIsStreaming] = useState(false)
  const [connectionError, setConnectionError] = useState(false)
  const abortRef = useRef<AbortController | null>(null)

  const startAnalysis = useCallback(
    async (paperIds: string[], question?: string) => {
      // 取消之前的连接
      if (abortRef.current) {
        abortRef.current.abort()
      }

      const controller = new AbortController()
      abortRef.current = controller
      setIsStreaming(true)
      setConnectionError(false)

      // 初始化各论文分析状态
      const initState: AnalysisState = {}
      paperIds.forEach((id) => {
        initState[id] = { content: '', done: false }
      })
      setAnalyses(initState)

      const params = new URLSearchParams({ paperIds: paperIds.join(',') })
      if (question) params.set('question', question)

      try {
        const response = await fetch(`/api/analysis/stream?${params}`, {
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`)
        }

        const reader = response.body?.getReader()
        if (!reader) throw new Error('无法读取响应流')

        const decoder = new TextDecoder()
        let buffer = ''

        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n')
          buffer = lines.pop() || ''

          for (const line of lines) {
            const trimmed = line.trim()
            if (!trimmed || !trimmed.startsWith('data: ')) continue

            try {
              const data = JSON.parse(trimmed.slice(6))
              const { paper_id, chunk, done: isDone, budget_exceeded } = data

              setAnalyses((prev) => ({
                ...prev,
                [paper_id]: {
                  content: isDone && chunk === '' 
                    ? prev[paper_id]?.content || ''
                    : (prev[paper_id]?.content || '') + chunk,
                  done: isDone,
                  budgetExceeded: budget_exceeded,
                },
              }))
            } catch {
              // 忽略解析错误
            }
          }
        }
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') {
          return // 正常取消
        }
        setConnectionError(true)
      } finally {
        setIsStreaming(false)
      }
    },
    []
  )

  const retry = useCallback(
    (paperIds: string[], question?: string) => {
      startAnalysis(paperIds, question)
    },
    [startAnalysis]
  )

  const cancel = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort()
    }
  }, [])

  return { analyses, isStreaming, connectionError, startAnalysis, retry, cancel }
}
