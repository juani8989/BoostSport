'use client'

import { useState } from 'react'
import { ArrowLeft, MailCheck } from 'lucide-react'
import { getResetInfo, requestPasswordReset, resetPasswordWithIdNumber } from '@/app/actions/password-reset'
import { Field, FormError } from '@/components/auth/field'
import { cn } from '@/lib/utils'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** "¿Te olvidaste la contraseña?": asks for the email and sends the reset link. */
export function ForgotPassword({ initialEmail = '', accent, onBack }: { initialEmail?: string; accent: string; onBack: () => void }) {
  const [email, setEmail] = useState(initialEmail)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [sent, setSent] = useState<{ devLink?: string } | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!EMAIL_RE.test(email.trim())) return setError('Escribí el mail con el que te registraste.')
    setPending(true)
    setError(null)
    const res = await requestPasswordReset(email)
    setPending(false)
    if (!res.ok) return setError(res.error)
    setSent({ devLink: res.devLink })
  }

  if (sent) {
    return (
      <div className="flex flex-col gap-4">
        <MailCheck className="size-10 text-olympic-green" aria-hidden />
        <h3 className="font-display text-2xl font-semibold">Revisá tu mail</h3>
        <p className="text-sm leading-relaxed text-olympic-white/70">
          Si hay una cuenta con <strong className="text-olympic-white">{email.trim().toLowerCase()}</strong>, te llega un mail con un botón para crear una contraseña nueva. Vence en 1 hora. Si no lo ves, mirá en spam.
        </p>
        {sent.devLink ? (
          <a href={sent.devLink} className="text-sm font-semibold text-olympic-blue underline underline-offset-4">
            (Solo en desarrollo) Abrir el link del mail
          </a>
        ) : null}
        <button type="button" onClick={onBack} className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-olympic-white/70">
          <ArrowLeft className="size-4" /> Volver a ingresar
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <h3 className="font-display text-2xl font-semibold">Recuperá tu cuenta</h3>
      <p className="text-sm leading-relaxed text-olympic-white/70">Escribí el mail de tu cuenta y te mandamos un link para crear una contraseña nueva.</p>
      <Field label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <FormError message={error} />
      <button type="submit" disabled={pending} className={cn('rounded-full px-5 py-3 font-bold transition-opacity disabled:opacity-60', accent)}>
        {pending ? 'Enviando…' : 'Mandarme el link'}
      </button>
      <button type="button" onClick={onBack} className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-olympic-white/70">
        <ArrowLeft className="size-4" /> Volver a ingresar
      </button>
    </form>
  )
}

/** The page the mail's button opens: ID number (if the account has one) and the new password. */
export function ResetPasswordForm({ token, info }: { token: string; info: Awaited<ReturnType<typeof getResetInfo>> }) {
  const [idNumber, setIdNumber] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [done, setDone] = useState(false)

  if (!info.valid) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="font-display text-3xl font-semibold">El link venció</h1>
        <p className="text-sm leading-relaxed text-olympic-white/70">Los links para recuperar la cuenta duran 1 hora y sirven una sola vez. Pedí uno nuevo desde “¿Te olvidaste la contraseña?”.</p>
        <a href="/" className="w-fit rounded-full bg-olympic-white px-5 py-3 font-bold text-olympic-black">Ir a BoostSport</a>
      </div>
    )
  }

  if (done) {
    return (
      <div className="flex flex-col gap-4">
        <MailCheck className="size-10 text-olympic-green" aria-hidden />
        <h1 className="font-display text-3xl font-semibold">¡Listo! Ya tenés contraseña nueva</h1>
        <p className="text-sm leading-relaxed text-olympic-white/70">Por seguridad cerramos tu cuenta en todos los dispositivos. Ingresá con la contraseña nueva.</p>
        <a href="/" className="w-fit rounded-full bg-olympic-white px-5 py-3 font-bold text-olympic-black">Ingresar</a>
      </div>
    )
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (info.valid && info.idHint && !idNumber.trim()) return setError('Escribí tu número de documento.')
    if (password.length < 8) return setError('La contraseña debe tener al menos 8 caracteres.')
    if (password !== confirm) return setError('Las contraseñas no coinciden.')
    setPending(true)
    setError(null)
    const res = await resetPasswordWithIdNumber({ token, idNumber, password })
    setPending(false)
    if (!res.ok) return setError(res.error)
    setDone(true)
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <h1 className="font-display text-3xl font-semibold">Creá tu contraseña nueva</h1>
      {info.idHint ? (
        <>
          <p className="text-sm leading-relaxed text-olympic-white/70">Para confirmar que sos vos, escribí el número de documento que registraste (termina en {info.idHint}).</p>
          <Field label="Número de documento" autoComplete="off" value={idNumber} onChange={(e) => setIdNumber(e.target.value)} />
        </>
      ) : null}
      <Field label="Contraseña nueva" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} hint="Al menos 8 caracteres." />
      <Field label="Repetir contraseña nueva" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      <FormError message={error} />
      <button type="submit" disabled={pending} className="rounded-full bg-olympic-blue px-5 py-3 font-bold text-olympic-white disabled:opacity-60">
        {pending ? 'Guardando…' : 'Guardar contraseña'}
      </button>
    </form>
  )
}
