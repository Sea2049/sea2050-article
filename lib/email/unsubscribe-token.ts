import { SignJWT, jwtVerify } from 'jose'

function getSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET
  if (!secret) throw new Error('JWT_SECRET 未配置')
  return new TextEncoder().encode(secret)
}

export async function generateUnsubscribeToken(userId: string): Promise<string> {
  const secret = getSecret()
  return new SignJWT({ userId, type: 'unsubscribe' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('365d')
    .sign(secret)
}

export async function verifyUnsubscribeToken(token: string): Promise<string | null> {
  try {
    const secret = getSecret()
    const { payload } = await jwtVerify(token, secret)
    if (payload.type !== 'unsubscribe') return null
    return payload.userId as string
  } catch {
    return null
  }
}
