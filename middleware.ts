import { NextRequest, NextResponse } from 'next/server'
import { jwtVerify } from 'jose'
import { checkRateLimit, AUTH_RATE_LIMIT } from '@/lib/rate-limit'
import { getTokenVersionCache, setTokenVersionCache } from '@/lib/auth/token-version-cache'

// 不需要认证的路径
const PUBLIC_PATHS = [
  '/api/auth/',
  '/api/health',
  '/api/subscription/unsubscribe',
  '/login',
  '/register',
  '/',
]

// Auth API 需要单独的速率限制（F2-fix）
const AUTH_API_PATHS = ['/api/auth/login', '/api/auth/register']

// 需要认证的 API 前缀
const PROTECTED_API_PREFIXES = ['/api/papers', '/api/analysis', '/api/subscription', '/api/history']

// 需要认证的页面前缀
const PROTECTED_PAGE_PREFIXES = ['/search', '/paper/', '/history', '/settings', '/onboarding']

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET 必须至少 32 个字符')
  }
  return new TextEncoder().encode(secret)
}

// F9-fix: 优先信任 cf-connecting-ip（Cloudflare 设置，不可伪造）；x-real-ip 由 Nginx 从 $remote_addr 设置；x-forwarded-for 可由客户端伪造，仅作 fallback
function getRealIP(request: NextRequest): string {
  const cfIP = request.headers.get('cf-connecting-ip')
  if (cfIP) return cfIP
  const realIP = request.headers.get('x-real-ip')
  if (realIP) return realIP
  const xff = request.headers.get('x-forwarded-for')
  if (xff) return xff.split(',')[0].trim()
  return '127.0.0.1'
}

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p))
}

function isAuthAPIPath(pathname: string): boolean {
  return AUTH_API_PATHS.some((p) => pathname.startsWith(p))
}

function isProtectedAPI(pathname: string): boolean {
  return PROTECTED_API_PREFIXES.some((p) => pathname.startsWith(p))
}

function isProtectedPage(pathname: string): boolean {
  return PROTECTED_PAGE_PREFIXES.some((p) => pathname.startsWith(p))
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const ip = getRealIP(request)

  // F2-fix: Auth API 速率限制（防暴力破解）
  if (isAuthAPIPath(pathname)) {
    if (!checkRateLimit(ip, AUTH_RATE_LIMIT)) {
      return NextResponse.json({ error: '请求过于频繁，请稍后重试' }, { status: 429 })
    }
  }

  // 公开路径直接通过
  if (isPublicPath(pathname)) {
    return NextResponse.next()
  }

  // 静态资源和内部路径跳过
  if (pathname.startsWith('/_next') || pathname.startsWith('/favicon') || pathname.includes('.')) {
    return NextResponse.next()
  }

  const isAPI = isProtectedAPI(pathname)
  const isPage = isProtectedPage(pathname)

  if (!isAPI && !isPage) {
    return NextResponse.next()
  }

  // 速率限制（受保护 API）
  if (isAPI) {
    if (!checkRateLimit(ip)) {
      return NextResponse.json({ error: '请求过于频繁，请稍后重试' }, { status: 429 })
    }
  }

  // JWT 验证
  const token = request.cookies.get('pip_session')?.value
  if (!token) {
    if (isAPI) {
      return NextResponse.json({ error: '请先登录' }, { status: 401 })
    }
    return NextResponse.redirect(new URL('/login', request.url))
  }

  try {
    const secret = getJwtSecret()
    const { payload } = await jwtVerify(token, secret)

    const userId = payload.userId as string
    const tokenVersion = payload.tokenVersion as number

    // F6-fix: tokenVersion 缓存由 logout 填充，登出时 setTokenVersionCache(userId, newVersion)
    const cached = getTokenVersionCache(userId)
    if (cached && cached.version !== tokenVersion) {
      if (isAPI) {
        return NextResponse.json({ error: '会话已失效，请重新登录' }, { status: 401 })
      }
      return NextResponse.redirect(new URL('/login', request.url))
    }

    const response = NextResponse.next()
    response.headers.set('x-user-id', userId)
    response.headers.set('x-user-email', payload.email as string)
    return response
  } catch {
    if (isAPI) {
      return NextResponse.json({ error: '会话已失效，请重新登录' }, { status: 401 })
    }
    return NextResponse.redirect(new URL('/login', request.url))
  }
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}

// 导出供 logout 使用
export { setTokenVersionCache }
