'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card } from '@/components/ui/card'
import { LoadingSpinner } from '@/components/ui/loading-spinner'

interface HistoryItem {
  id: string
  query: string
  createdAt: string
}

export default function HistoryPage() {
  const [histories, setHistories] = useState<HistoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    fetch('/api/history')
      .then((res) => res.json())
      .then((data) => {
        setHistories(data.histories || [])
      })
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto py-8 px-4">
        <LoadingSpinner className="mt-20" />
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto py-8 px-4">
      <h1 className="text-2xl font-bold mb-6">搜索历史</h1>

      {histories.length === 0 ? (
        <p className="text-[var(--muted)] text-center mt-12">暂无搜索记录</p>
      ) : (
        <div className="space-y-2">
          {histories.map((item) => (
            <Card
              key={item.id}
              padding="sm"
              className="cursor-pointer hover:bg-[var(--secondary)] transition-colors"
              onClick={() => router.push(`/search?q=${encodeURIComponent(item.query)}`)}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm">{item.query}</span>
                <span className="text-xs text-[var(--muted)]">
                  {new Date(item.createdAt).toLocaleDateString('zh-CN')}
                </span>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
