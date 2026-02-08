import { prisma } from '@/lib/db'
import { notFound } from 'next/navigation'
import { Card } from '@/components/ui/card'

interface Props {
  params: Promise<{ id: string }>
}

export default async function PaperDetailPage({ params }: Props) {
  const { id } = await params

  const paper = await prisma.paper.findFirst({
    where: { OR: [{ arxivId: id }, { id }] },
    include: {
      analyses: {
        where: { mode: 'overview', expiresAt: { gt: new Date() } },
        take: 1,
      },
    },
  })

  if (!paper) {
    notFound()
  }

  const analysis = paper.analyses[0]
  const date = paper.publishedAt.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  return (
    <div className="max-w-3xl mx-auto py-8 px-4">
      <Card padding="lg">
        <div className="space-y-6">
          {/* 标题 */}
          <h1 className="text-2xl font-bold leading-tight">{paper.title}</h1>

          {/* 元信息 */}
          <div className="flex flex-wrap gap-2 text-sm text-[var(--muted)]">
            <span>{paper.authors.join(', ')}</span>
            <span>·</span>
            <span>{date}</span>
            <span>·</span>
            <span className="font-mono bg-[var(--secondary)] px-2 py-0.5 rounded">
              {paper.arxivId}
            </span>
          </div>

          {/* AI 概述 */}
          {analysis && (
            <div className="p-4 rounded-lg bg-blue-50 border border-blue-100">
              <h2 className="font-semibold mb-2 text-blue-800">AI 通俗概述</h2>
              <p className="text-sm leading-relaxed text-blue-900">{analysis.content}</p>
              <p className="text-xs text-blue-600 mt-2 italic">AI 生成，仅供参考</p>
            </div>
          )}

          {/* 摘要 */}
          <div>
            <h2 className="font-semibold mb-2">摘要</h2>
            <p className="text-sm leading-relaxed text-[var(--muted)]">{paper.abstract}</p>
          </div>

          {/* 操作按钮 */}
          <div className="flex gap-4 pt-4 border-t border-[var(--border)]">
            <a
              href={paper.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 bg-[var(--primary)] text-white rounded-lg text-sm hover:opacity-90"
            >
              📄 下载 PDF
            </a>
            <a
              href={`https://arxiv.org/abs/${paper.arxivId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 border border-[var(--border)] rounded-lg text-sm hover:bg-[var(--secondary)]"
            >
              在 arXiv 查看
            </a>
          </div>
        </div>
      </Card>
    </div>
  )
}
