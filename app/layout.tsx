import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'PIP - 论文智能获取与分析平台',
  description: '论文界的智能助手——帮研究人员发现最新论文并用 AI 解读要点',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased min-h-screen bg-[var(--background)] text-[var(--foreground)]">
        {children}
      </body>
    </html>
  )
}
