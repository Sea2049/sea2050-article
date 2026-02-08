export interface ArxivPaper {
  arxivId: string
  title: string
  abstract: string
  authors: string[]
  published: string // ISO date string
  pdfUrl: string
  categories: string[]
}
