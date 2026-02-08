import { ArxivPaper } from './types'
import { parseArxivResponse } from './parser'
import { logger } from '@/lib/logger'

const ARXIV_API_URL = 'http://export.arxiv.org/api/query'
const REQUEST_TIMEOUT = 15000 // 15 秒

export function buildArxivQuery(categories: string[], keywords: string[]): string {
  const parts: string[] = []

  // Category 部分
  if (categories.length > 0) {
    const catQuery = categories.map((c) => `cat:${c}`).join('+OR+')
    parts.push(categories.length > 1 ? `(${catQuery})` : catQuery)
  }

  // Keywords 部分
  if (keywords.length > 0) {
    const kwQuery = keywords.map((k) => `all:"${k.replace(/\s+/g, '+')}"`).join('+OR+')
    parts.push(keywords.length > 1 ? `(${kwQuery})` : kwQuery)
  }

  return parts.join('+AND+')
}

export async function searchArxiv(
  query: string,
  maxResults: number = 3
): Promise<ArxivPaper[]> {
  const params = new URLSearchParams({
    search_query: query,
    sortBy: 'submittedDate',
    sortOrder: 'descending',
    max_results: maxResults.toString(),
  })

  const url = `${ARXIV_API_URL}?${params.toString()}`
  logger.info({ url, maxResults }, '调用 arXiv API')

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT)

  try {
    const response = await fetch(url, { signal: controller.signal })
    clearTimeout(timeout)

    if (!response.ok) {
      throw new Error(`arXiv API error: ${response.status}`)
    }

    const xml = await response.text()
    const papers = parseArxivResponse(xml)
    logger.info({ count: papers.length }, 'arXiv 搜索结果')
    return papers
  } catch (error) {
    clearTimeout(timeout)
    if (error instanceof Error && error.name === 'AbortError') {
      logger.error('arXiv API 请求超时')
      throw new Error('arXiv API 请求超时，请稍后重试')
    }
    logger.error({ error }, 'arXiv API 调用失败')
    throw error
  }
}

export async function searchArxivByKeywords(
  keywords: string,
  maxResults: number = 3
): Promise<ArxivPaper[]> {
  // 简单关键词搜索
  const query = `all:${keywords.replace(/\s+/g, '+AND+all:')}`
  return searchArxiv(query, maxResults)
}
