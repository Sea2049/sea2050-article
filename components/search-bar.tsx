'use client'

import { useState, useEffect, FormEvent } from 'react'
import { Button } from '@/components/ui/button'

interface SearchBarProps {
  onSearch: (query: string) => void
  loading?: boolean
  placeholder?: string
  defaultValue?: string
}

export function SearchBar({ onSearch, loading, placeholder, defaultValue = '' }: SearchBarProps) {
  const [query, setQuery] = useState(defaultValue)

  // F16-fix: 与 store 同步，当 defaultValue 变化时更新
  useEffect(() => {
    setQuery(defaultValue)
  }, [defaultValue])

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (query.trim()) {
      onSearch(query.trim())
    }
  }

  return (
    <form onSubmit={handleSubmit} className="w-full flex gap-3">
      <div className="flex-1 relative">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder || '搜索论文...输入关键词、问题或中文查询'}
          className="w-full px-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--background)] 
            text-[var(--foreground)] text-base
            focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent
            placeholder:text-[var(--muted)]"
          disabled={loading}
        />
        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[var(--muted)]">
          支持中文 / 英文 / 问句
        </div>
      </div>
      <Button type="submit" size="lg" loading={loading} disabled={!query.trim()}>
        搜索
      </Button>
    </form>
  )
}
