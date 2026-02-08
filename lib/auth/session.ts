import { cookies } from 'next/headers'
import { signToken, verifyToken, getTokenExpirySeconds, JWTPayload } from './jwt'

const COOKIE_NAME = 'pip_session'
const SLIDING_WINDOW_THRESHOLD = 24 * 60 * 60 // 24 小时（秒）

export async function createSession(payload: JWTPayload): Promise<void> {
  const token = await signToken(payload)
  const cookieStore = await cookies()
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60, // 7 天
  })
}

export async function getSession(): Promise<JWTPayload | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get(COOKIE_NAME)?.value
  if (!token) return null
  return verifyToken(token)
}

export async function renewSessionIfNeeded(): Promise<void> {
  const cookieStore = await cookies()
  const token = cookieStore.get(COOKIE_NAME)?.value
  if (!token) return

  const payload = await verifyToken(token)
  if (!payload) return

  const remainingSeconds = getTokenExpirySeconds(token)
  if (remainingSeconds !== null && remainingSeconds < SLIDING_WINDOW_THRESHOLD) {
    await createSession(payload)
  }
}

export async function clearSession(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.set(COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  })
}
