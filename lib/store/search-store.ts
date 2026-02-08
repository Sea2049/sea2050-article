'use client'

import { create } from 'zustand'
import { ArxivPaper } from '@/lib/arxiv/types'

type SearchStep = 'idle' | 'preprocessing' | 'searching' | 'analyzing' | 'done' | 'error'

interface SearchState {
  query: string
  papers: ArxivPaper[]
  processedQuery: string
  isQuestion: boolean
  step: SearchStep
  error: string | null
  setQuery: (q: string) => void
  setStep: (step: SearchStep) => void
  setError: (error: string | null) => void
  setPapers: (papers: ArxivPaper[], processedQuery: string, isQuestion: boolean) => void
  reset: () => void
}

export const useSearchStore = create<SearchState>((set) => ({
  query: '',
  papers: [],
  processedQuery: '',
  isQuestion: false,
  step: 'idle',
  error: null,
  setQuery: (query) => set({ query }),
  setStep: (step) => set({ step }),
  setError: (error) => set({ error, step: error ? 'error' : 'idle' }),
  setPapers: (papers, processedQuery, isQuestion) =>
    set({ papers, processedQuery, isQuestion, step: 'analyzing' }),
  reset: () =>
    set({
      query: '',
      papers: [],
      processedQuery: '',
      isQuestion: false,
      step: 'idle',
      error: null,
    }),
}))
