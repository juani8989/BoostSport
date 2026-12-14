import { createHmac, timingSafeEqual } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { idNumbers } from '@/lib/db/schema'
import { normalizeIdNumber } from '@/lib/id-number-format'

export { idNumberError } from '@/lib/id-number-format'

// Keyed with the app secret: ID numbers are short, so a plain hash could be reversed by trying them all.
function hashOf(normalized: string) {
  const secret = process.env.BETTER_AUTH_SECRET
  if (!secret) throw new Error('BETTER_AUTH_SECRET is not set')
  return createHmac('sha256', secret).update(`id-number:${normalized}`).digest('hex')
}

export async function saveIdNumber(userId: string, raw: string) {
  const n = normalizeIdNumber(raw)
  const values = { hash: hashOf(n), last3: n.slice(-3), updatedAt: new Date() }
  await db.insert(idNumbers).values({ userId, ...values }).onConflictDoUpdate({ target: idNumbers.userId, set: values })
}

/** The last 3 characters, to show "termina en 678"; null if the account has none. */
export async function idNumberHint(userId: string) {
  const [row] = await db.select({ last3: idNumbers.last3 }).from(idNumbers).where(eq(idNumbers.userId, userId)).limit(1)
  return row?.last3 ?? null
}

export async function idNumberMatches(userId: string, raw: string) {
  const [row] = await db.select({ hash: idNumbers.hash }).from(idNumbers).where(eq(idNumbers.userId, userId)).limit(1)
  const n = normalizeIdNumber(raw)
  if (!row || !n) return false
  return timingSafeEqual(Buffer.from(row.hash), Buffer.from(hashOf(n)))
}
