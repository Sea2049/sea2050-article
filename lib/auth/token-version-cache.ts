// 共享的 tokenVersion 缓存，供 middleware 和 logout 使用
const tokenVersionCache = new Map<string, { version: number; cachedAt: number }>()
const TOKEN_VERSION_CACHE_TTL = 5 * 60 * 1000 // 5 分钟
const MAX_CACHE_ENTRIES = 10000 // 防止无界增长

export function getTokenVersionCache(userId: string): { version: number; cachedAt: number } | undefined {
  const cached = tokenVersionCache.get(userId)
  if (cached && Date.now() - cached.cachedAt < TOKEN_VERSION_CACHE_TTL) {
    return cached
  }
  return undefined
}

export function setTokenVersionCache(userId: string, version: number): void {
  // 简单修剪：超过容量时删除最旧的 20%
  if (tokenVersionCache.size >= MAX_CACHE_ENTRIES) {
    const entries = Array.from(tokenVersionCache.entries())
      .sort((a, b) => a[1].cachedAt - b[1].cachedAt)
    const toDelete = Math.floor(MAX_CACHE_ENTRIES * 0.2)
    for (let i = 0; i < toDelete && i < entries.length; i++) {
      tokenVersionCache.delete(entries[i][0])
    }
  }
  tokenVersionCache.set(userId, { version, cachedAt: Date.now() })
}
