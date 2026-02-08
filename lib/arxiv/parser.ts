import { XMLParser } from 'fast-xml-parser'
import { ArxivPaper } from './types'

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
  isArray: (name) => name === 'entry' || name === 'author' || name === 'category',
})

export function parseArxivResponse(xml: string): ArxivPaper[] {
  const parsed = parser.parse(xml)
  const feed = parsed.feed

  if (!feed || !feed.entry) {
    return []
  }

  const entries = Array.isArray(feed.entry) ? feed.entry : [feed.entry]

  return entries.map((entry: Record<string, unknown>): ArxivPaper => {
    // 提取 arXiv ID
    const id = (entry.id as string) || ''
    const arxivId = id.replace('http://arxiv.org/abs/', '').replace(/v\d+$/, '')

    // 提取标题
    const title = ((entry.title as string) || '').replace(/\s+/g, ' ').trim()

    // 提取摘要
    const abstract = ((entry.summary as string) || '').replace(/\s+/g, ' ').trim()

    // 提取作者
    const authorEntries = entry.author as Array<Record<string, unknown>> | undefined
    const authors = authorEntries
      ? authorEntries.map((a) => (a.name as string) || '').filter(Boolean)
      : []

    // 提取发布日期
    const published = (entry.published as string) || ''

    // 提取 PDF URL
    const links = entry.link as Array<Record<string, unknown>> | Record<string, unknown> | undefined
    let pdfUrl = ''
    if (Array.isArray(links)) {
      const pdfLink = links.find(
        (l) => (l['@_title'] as string) === 'pdf' || (l['@_type'] as string) === 'application/pdf'
      )
      pdfUrl = (pdfLink?.['@_href'] as string) || `https://arxiv.org/pdf/${arxivId}`
    } else {
      pdfUrl = `https://arxiv.org/pdf/${arxivId}`
    }

    // 提取分类
    const categoryEntries = entry.category as Array<Record<string, unknown>> | undefined
    const categories = categoryEntries
      ? categoryEntries.map((c) => (c['@_term'] as string) || '').filter(Boolean)
      : []

    return {
      arxivId,
      title,
      abstract,
      authors,
      published,
      pdfUrl,
      categories,
    }
  })
}
