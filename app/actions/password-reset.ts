'use server'

import { and, eq, gt } from 'drizzle-orm'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { verification } from '@/lib/db/schema'
import { devVerificationLink, takeEmailFailure } from '@/lib/email'
import { idNumberError, idNumberHint, idNumberMatches, saveIdNumber } from '@/lib/id-number'
import { requireViewer } from '@/lib/viewer'
import { withinLimit } from '@/lib/rate-limit'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
// Wrong ID numbers allowed per link before it stops working.
const MAX_TRIES = 5

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string }

/** Emails a reset link. Answers the same whether or not the account exists, so emails can't be probed. */
export async function requestPasswordReset(email: string): Promise<Result<{ devLink?: string }>> {
  const clean = typeof email === 'string' ? email.trim().toLowerCase() : ''
  if (!EMAIL_RE.test(clean)) return { ok: false, error: 'El email no es válido.' }
  if (!(await withinLimit(`reset-mail:${clean}`, 3, 60 * 60))) return { ok: false, error: 'Ya te mandamos varios mails. Revisá tu casilla o probá en una hora.' }
  try {
    await auth.api.requestPasswordReset({ body: { email: clean, redirectTo: '/restablecer' } })
  } catch (error) {
    console.error('[password-reset] request failed', error)
    return { ok: false, error: 'No pudimos mandar el mail. Probá en unos minutos.' }
  }
  if (takeEmailFailure(clean)) return { ok: false, error: 'No pudimos mandar el mail. Probá en unos minutos.' }
  return { ok: true, devLink: devVerificationLink(clean) }
}

async function userOfToken(token: unknown) {
  if (typeof token !== 'string' || !token || token.length > 200) return null
  const [row] = await db
    .select({ userId: verification.value })
    .from(verification)
    .where(and(eq(verification.identifier, `reset-password:${token}`), gt(verification.expiresAt, new Date())))
    .limit(1)
  return row?.userId ?? null
}

/** What the reset screen needs: whether the link still works and, if so, the end of the ID number to ask for. */
export async function getResetInfo(token: string): Promise<{ valid: false } | { valid: true; idHint: string | null }> {
  const userId = await userOfToken(token)
  if (!userId) return { valid: false }
  return { valid: true, idHint: await idNumberHint(userId) }
}

export async function resetPasswordWithIdNumber(input: { token: string; idNumber?: string; password: string }): Promise<Result> {
  const userId = await userOfToken(input.token)
  if (!userId) return { ok: false, error: 'El link venció o ya se usó. Pedí uno nuevo.' }
  if (typeof input.password !== 'string' || input.password.length < 8) return { ok: false, error: 'La contraseña debe tener al menos 8 caracteres.' }
  if (input.password.length > 128) return { ok: false, error: 'La contraseña es demasiado larga.' }

  if (await idNumberHint(userId)) {
    if (!(await idNumberMatches(userId, input.idNumber ?? ''))) {
      if (!(await withinLimit(`reset-id:${input.token}`, MAX_TRIES - 1, 60 * 60))) {
        // Too many wrong guesses: this link is burnt, a new one needs the mailbox again.
        await db.delete(verification).where(eq(verification.identifier, `reset-password:${input.token}`))
        return { ok: false, error: 'Probaste demasiadas veces. Pedí un link nuevo desde “¿Te olvidaste la contraseña?”.' }
      }
      return { ok: false, error: 'El número de documento no coincide con el de tu cuenta.' }
    }
  }

  try {
    await auth.api.resetPassword({ body: { token: input.token, newPassword: input.password } })
  } catch (error) {
    console.error('[password-reset] reset failed', error)
    return { ok: false, error: 'No pudimos cambiar la contraseña. Pedí un link nuevo.' }
  }
  return { ok: true }
}

/** For Settings: the end of the signed-in user's ID number, or null if they never added one. */
export async function getMyIdNumberHint() {
  const viewer = await requireViewer()
  return idNumberHint(viewer.id)
}

/** Adds the ID number; replacing one already saved needs the current password. */
export async function saveMyIdNumber(input: { idNumber: string; password?: string }): Promise<Result<{ hint: string }>> {
  const viewer = await requireViewer()
  const error = idNumberError(input.idNumber) ?? (input.idNumber?.trim() ? null : 'Escribí tu número de documento.')
  if (error) return { ok: false, error }
  if (await idNumberHint(viewer.id)) {
    try {
      await auth.api.verifyPassword({ body: { password: input.password ?? '' }, headers: await headers() })
    } catch {
      return { ok: false, error: 'La contraseña no es correcta.' }
    }
  }
  await saveIdNumber(viewer.id, input.idNumber)
  return { ok: true, hint: (await idNumberHint(viewer.id)) ?? '' }
}
