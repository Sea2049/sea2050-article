import { SignJWT, jwtVerify } from 'jose'

const JWT_EXPIRY = '7d'

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET 必须至少 32 个字符')
  }
  return new TextEncoder().encode(secret)
}

export interface JWTPayload {
  userId: string
  email: string
  tokenVersion: number
}

export async function signToken(payload: JWTPayload): Promise<string> {
  const secret = getJwtSecret()
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(JWT_EXPIRY)
    .sign(secret)
}

export async function verifyToken(token: string): Promise<JWTPayload | null> {
  try {
    const secret = getJwtSecret()
    const { payload } = await jwtVerify(token, secret)
    return {
      userId: payload.userId as string,
      email: payload.email as string,
      tokenVersion: payload.tokenVersion as number,
    }
  } catch {
    return null
  }
}

// F18: 仅用于已通过 verifyToken 验证的 token。勿对未验证的 token 使用（payload 可被伪造）
export function getTokenExpirySeconds(token: string): number | null {
  try {
    const parts = token.split('.')
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString())
    if (payload.exp) {
      return payload.exp - Math.floor(Date.now() / 1000)
    }
    return null
  } catch {
    return null
  }
}
