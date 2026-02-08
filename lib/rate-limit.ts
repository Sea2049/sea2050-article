// 共享速率限制，支持内存修剪
const rateLimitMap = new Map<string, number[]>()
const RATE_LIMIT_WINDOW = 60 * 1000 // 1 分钟
const RATE_LIMIT_MAX = 30 // 每分钟最大请求数
const AUTH_RATE_LIMIT_MAX = 10 // Auth 端点：每分钟 10 次（防暴力破解）
const MAX_MAP_ENTRIES = 50000
const PRUNE_THRESHOLD = 40000

function pruneRateLimitMap(): void {
  if (rateLimitMap.size < PRUNE_THRESHOLD) return
  const now = Date.now()
  for (const [key, timestamps] of rateLimitMap.entries()) {
    const recent = timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW)
    if (recent.length === 0) {
      rateLimitMap.delete(key)
    } else {
      rateLimitMap.set(key, recent)
    }
  }
}

export function checkRateLimit(
  ip: string,
  maxRequests: number = RATE_LIMIT_MAX
): boolean {
  pruneRateLimitMap()

  const now = Date.now()
  const timestamps = rateLimitMap.get(ip) || []
  const recentTimestamps = timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW)

  if (recentTimestamps.length >= maxRequests) {
    return false
  }

  recentTimestamps.push(now)
  rateLimitMap.set(ip, recentTimestamps)
  return true
}

export const AUTH_RATE_LIMIT = AUTH_RATE_LIMIT_MAX
