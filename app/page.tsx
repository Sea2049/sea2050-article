import Link from 'next/link'

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4">
      <div className="text-center max-w-2xl">
        <h1 className="text-4xl font-bold mb-4">PIP</h1>
        <h2 className="text-xl text-[var(--muted)] mb-2">论文智能获取与分析平台</h2>
        <p className="text-[var(--muted)] mb-8">
          帮研究人员发现最新论文并用 AI 解读要点
        </p>

        <div className="flex gap-4 justify-center">
          <Link
            href="/register"
            className="px-6 py-3 bg-[var(--primary)] text-white rounded-lg font-medium hover:opacity-90 transition-opacity"
          >
            免费注册
          </Link>
          <Link
            href="/login"
            className="px-6 py-3 border border-[var(--border)] rounded-lg font-medium hover:bg-[var(--secondary)] transition-colors"
          >
            登录
          </Link>
        </div>

        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
          <div className="p-6 rounded-xl border border-[var(--border)]">
            <h3 className="font-semibold mb-2">智能搜索</h3>
            <p className="text-sm text-[var(--muted)]">
              支持中英文搜索，自动翻译并在 arXiv 上找到最相关的论文
            </p>
          </div>
          <div className="p-6 rounded-xl border border-[var(--border)]">
            <h3 className="font-semibold mb-2">AI 解读</h3>
            <p className="text-sm text-[var(--muted)]">
              用通俗语言为你解释论文核心内容，快速判断是否值得精读
            </p>
          </div>
          <div className="p-6 rounded-xl border border-[var(--border)]">
            <h3 className="font-semibold mb-2">每日推送</h3>
            <p className="text-sm text-[var(--muted)]">
              订阅你关注的领域，每天自动推送最新论文到邮箱
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
