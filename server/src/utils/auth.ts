import { verify } from 'hono/jwt'
import { eq } from 'drizzle-orm'
import { db } from '../db/client.js'
import { users } from '../db/schema.js'

export const JWT_SECRET = process.env.JWT_SECRET ?? 'super-secret-key-change-in-prod'

/** Verify a GM JWT and confirm the account still exists. */
export async function authenticateToken(token?: string | null): Promise<string | null> {
  if (!token) return null
  try {
    const payload = await verify(token, JWT_SECRET, 'HS256')
    const sub = payload.sub as string
    if (!sub) return null
    const [user] = await db.select({ id: users.id }).from(users).where(eq(users.id, sub)).limit(1)
    return user ? sub : null
  } catch {
    return null
  }
}

/** Read `Authorization: Bearer <jwt>` and verify the GM account. */
export async function authenticateGM(c: any): Promise<string | null> {
  const authHeader = c.req.header('Authorization')
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null
  return authenticateToken(authHeader.slice('Bearer '.length))
}
