'use client'

import { useEffect, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { AuthError, EmailNotVerifiedError, signIn, type PendingVerification, type Role } from '@/lib/auth-store'
import { pendingDevLink } from '@/app/actions/register'
import { roleConfig } from '@/lib/roles'
import { Field, FormError, validateCredentials } from '@/components/auth/field'
import { OrgSignup } from '@/components/auth/org-signup'
import { AthleteSignup } from '@/components/auth/athlete-signup'
import { CheckEmail } from '@/components/auth/check-email'
import { ForgotPassword } from '@/components/auth/password-reset'
import { cn } from '@/lib/utils'

type Entry = Role | 'admin'

const adminConfig = {
  label: 'Admin',
  tagline: 'Acceso del equipo de BoostSport',
  bg: 'bg-olympic-red',
  text: 'text-olympic-white',
  button: 'bg-olympic-red text-olympic-white',
}

const configOf = (entry: Entry) => (entry === 'admin' ? adminConfig : roleConfig[entry])

function SignInForm({ role }: { role: Entry }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [verification, setVerification] = useState<PendingVerification | null>(null)
  const [forgot, setForgot] = useState(false)

  // A field's error goes away as soon as the person edits that field.
  const edit = (key: 'email' | 'password', setValue: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setValue(e.target.value)
    setErrors(({ [key]: _, ...rest }) => rest)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const nextErrors = validateCredentials(email, password)
    setErrors(nextErrors)
    setFormError(null)
    if (Object.keys(nextErrors).length) return
    setPending(true)
    try {
      await signIn(role, email, password)
    } catch (error) {
      if (error instanceof EmailNotVerifiedError) {
        // Sign-in already re-sent the link; show the same screen as after sign-up.
        setVerification({ email: error.email, devLink: await pendingDevLink(error.email) })
      } else {
        setFormError(error instanceof AuthError ? error.message : 'No pudimos ingresar. Probá de nuevo.')
      }
      setPending(false)
    }
  }

  if (forgot) return <ForgotPassword initialEmail={email} accent={configOf(role).button} onBack={() => setForgot(false)} />

  if (verification) {
    return <CheckEmail pending={verification} accent={configOf(role).button} onBack={() => setVerification(null)} />
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <Field label="Email" type="email" autoComplete="email" value={email} onChange={edit('email', setEmail)} error={errors.email} />
      <Field label="Contraseña" type="password" autoComplete="current-password" value={password} onChange={edit('password', setPassword)} error={errors.password} />
      <button type="button" onClick={() => setForgot(true)} className="-mt-2 w-fit text-sm font-semibold text-olympic-white/70 underline underline-offset-4 hover:text-olympic-white">
        ¿Te olvidaste la contraseña?
      </button>
      <FormError message={formError} />
      <button type="submit" disabled={pending} className={cn('rounded-full px-5 py-3 font-bold transition-opacity disabled:opacity-60', configOf(role).button)}>
        {pending ? 'Ingresando…' : 'Ingresar'}
      </button>
    </form>
  )
}

export function AuthPanel({ role, onClose }: { role: Entry; onClose: () => void }) {
  const [view, setView] = useState<'sign-in' | 'sign-up'>('sign-in')
  const config = configOf(role)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="auth-title" className="fixed inset-0 z-50 flex overflow-y-auto bg-olympic-black text-olympic-white animate-in fade-in duration-300">
      <aside className={cn('sticky top-0 hidden h-dvh w-2/5 max-w-md shrink-0 flex-col justify-end self-start p-10 md:flex', config.bg, config.text)}>
        <p className="font-display text-sm font-semibold tracking-[0.3em] opacity-70">¿Quién soy?</p>
        <p className="font-display text-6xl font-semibold leading-none text-balance">{config.label}</p>
        <p className="mt-3 text-lg leading-relaxed opacity-90">{config.tagline}</p>
      </aside>

      <section className="flex flex-1 justify-center px-5 py-8 md:px-10">
        <div className="flex w-full max-w-lg flex-col gap-6">
          <button type="button" onClick={onClose} className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-olympic-white/70 hover:text-olympic-white">
            <ArrowLeft className="size-4" /> Cambiar perfil
          </button>

          <div className="flex flex-col gap-1">
            <span aria-hidden className={cn('h-1.5 w-10 rounded-full md:hidden', config.bg)} />
            <h2 id="auth-title" className="font-display text-4xl font-semibold">
              {view === 'sign-in' ? 'Ingresar' : 'Crear usuario'}
              <span className="block text-lg font-semibold normal-case tracking-normal text-olympic-white/60">{config.label}</span>
            </h2>
          </div>

          {role === 'admin' ? null : <div role="tablist" aria-label="Modo de acceso" className="flex rounded-full border border-olympic-white/15 p-1 text-sm font-semibold">
            {(['sign-in', 'sign-up'] as const).map((v) => (
              <button
                key={v}
                type="button"
                role="tab"
                aria-selected={view === v}
                onClick={() => setView(v)}
                className={cn('flex-1 rounded-full px-4 py-2 transition-colors', view === v ? 'bg-olympic-white text-olympic-black' : 'text-olympic-white/70')}
              >
                {v === 'sign-in' ? 'Ya tengo usuario' : 'Soy nuevo'}
              </button>
            ))}
          </div>}

          {role === 'admin' ? (
            <SignInForm role={role} />
          ) : view === 'sign-in' ? (
            <>
              <SignInForm role={role} />
              <p className="text-center text-sm text-olympic-white/60">
                ¿No tenés usuario?{' '}
                <button type="button" onClick={() => setView('sign-up')} className="font-bold text-olympic-white underline underline-offset-4">
                  Crealo acá
                </button>
              </p>
            </>
          ) : role === 'deportista' ? (
            <AthleteSignup />
          ) : (
            <OrgSignup role={role} />
          )}
        </div>
      </section>
    </div>
  )
}
