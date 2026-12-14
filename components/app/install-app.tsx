'use client'

import { useEffect, useState } from 'react'
import { Download, EllipsisVertical, Plus, Share, SquarePlus } from 'lucide-react'
import { BrandMark } from '@/components/brand-logo'
import { Sheet } from '@/components/app/kit'
import { cn } from '@/lib/utils'

type Platform = 'iphone' | 'android'
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

// Android Chrome offers its own install dialog once, early; keep it for the "Instalar" button.
let deferred: InstallEvent | null = null
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e as InstallEvent
  })
}

export function isInstalled() {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
}

function detect(): { platform: Platform; browser: 'safari' | 'chrome' | 'other'; mobile: boolean } {
  const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent
  const iphone = /iPhone|iPad|iPod/.test(ua)
  const android = /Android/.test(ua)
  return {
    platform: android ? 'android' : 'iphone',
    browser: iphone ? (/CriOS/.test(ua) ? 'chrome' : /FxiOS|EdgiOS/.test(ua) ? 'other' : 'safari') : /Chrome\//.test(ua) ? 'chrome' : 'other',
    mobile: iphone || android,
  }
}

function Step({ n, children, icon }: { n: number; children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-olympic-blue text-sm font-bold text-white">{n}</span>
      <div className="flex-1 pt-0.5 text-sm leading-relaxed">
        {children}
        {icon ? <span className="ml-1.5 inline-flex size-7 items-center justify-center rounded-lg border border-border bg-secondary align-middle">{icon}</span> : null}
      </div>
    </li>
  )
}

/** Step by step to add BoostSport to the phone's home screen, so it opens like any other app. */
export function InstallSteps({ onDone }: { onDone?: () => void }) {
  const [env] = useState(detect)
  const [platform, setPlatform] = useState<Platform>(env.platform)
  const [canPrompt, setCanPrompt] = useState(false)
  useEffect(() => setCanPrompt(!!deferred), [])

  if (isInstalled()) {
    return <p className="rounded-xl bg-olympic-green/15 p-4 text-sm font-semibold text-olympic-green">¡Ya estás usando BoostSport como app! No hace falta hacer nada más.</p>
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <span className="flex size-14 items-center justify-center rounded-2xl border border-border bg-background">
          <BrandMark className="size-8" />
        </span>
        <p className="text-sm leading-relaxed text-muted-foreground">Te queda el ícono de BoostSport en la pantalla de inicio y se abre como cualquier app, sin pasar por Google. Tarda 10 segundos.</p>
      </div>

      <div className="flex rounded-full border border-border p-1 text-sm font-semibold">
        {(['iphone', 'android'] as const).map((p) => (
          <button key={p} type="button" onClick={() => setPlatform(p)} className={cn('flex-1 rounded-full px-4 py-2 transition-colors', platform === p ? 'bg-foreground text-background' : 'text-muted-foreground')}>
            {p === 'iphone' ? 'iPhone' : 'Android'}
          </button>
        ))}
      </div>

      {platform === 'iphone' ? (
        <ol className="flex flex-col gap-4">
          {env.platform === 'iphone' && env.browser === 'other' ? (
            <p className="rounded-xl bg-olympic-yellow/15 p-3 text-sm text-olympic-yellow">Para instalarla abrí BoostSport en Safari o en Chrome.</p>
          ) : null}
          <Step n={1} icon={<Share className="size-4" />}>
            Tocá el botón <b>Compartir</b>. {env.browser === 'chrome' ? 'En Chrome está arriba a la derecha, en la barra de la dirección.' : 'En Safari está abajo, en el medio de la barra (en iPad, arriba a la derecha).'}
          </Step>
          <Step n={2} icon={<SquarePlus className="size-4" />}>
            Bajá un poco y tocá <b>Agregar a pantalla de inicio</b>. Si no la ves, tocá <b>Editar acciones</b> al final de la lista y sumala.
          </Step>
          <Step n={3} icon={<Plus className="size-4" />}>
            Tocá <b>Agregar</b>, arriba a la derecha.
          </Step>
          <Step n={4}>¡Listo! Buscá el ícono del triángulo de BoostSport en tu pantalla de inicio y abrila desde ahí.</Step>
        </ol>
      ) : (
        <ol className="flex flex-col gap-4">
          {canPrompt ? (
            <button
              type="button"
              onClick={async () => {
                if (!deferred) return
                await deferred.prompt()
                const { outcome } = await deferred.userChoice
                deferred = null
                setCanPrompt(false)
                if (outcome === 'accepted') onDone?.()
              }}
              className="flex items-center justify-center gap-2 rounded-xl bg-olympic-blue px-4 py-3 text-sm font-bold text-white"
            >
              <Download className="size-4" /> Instalar BoostSport ahora
            </button>
          ) : null}
          {canPrompt ? <p className="text-xs text-muted-foreground">Si el botón no anda, hacelo a mano:</p> : null}
          <Step n={1} icon={<EllipsisVertical className="size-4" />}>
            En Chrome, tocá los <b>tres puntitos</b> arriba a la derecha.
          </Step>
          <Step n={2} icon={<SquarePlus className="size-4" />}>
            Tocá <b>Agregar a la pantalla principal</b> (en algunos celulares dice <b>Instalar app</b>).
          </Step>
          <Step n={3}>
            Confirmá con <b>Instalar</b> o <b>Agregar</b>.
          </Step>
          <Step n={4}>¡Listo! BoostSport queda en tu pantalla de inicio, con las demás apps.</Step>
        </ol>
      )}
    </div>
  )
}

const DISMISS_KEY = 'boostsport:install-hint'

/**
 * Offers the step by step once, to people using BoostSport from the phone's browser. "Ahora no"
 * asks again in two weeks; "Ya la tengo" never again.
 */
export function InstallHint() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (isInstalled() || !detect().mobile) return
    const saved = Number(localStorage.getItem(DISMISS_KEY) ?? 0)
    if (saved === -1 || saved > Date.now() - 14 * 86_400_000) return
    const id = setTimeout(() => setOpen(true), 20_000)
    return () => clearTimeout(id)
  }, [])
  if (!open) return null
  const close = (forever: boolean) => {
    localStorage.setItem(DISMISS_KEY, String(forever ? -1 : Date.now()))
    setOpen(false)
  }
  return (
    <Sheet title="Tené BoostSport como app" onClose={() => close(false)} modal>
      <InstallSteps onDone={() => close(true)} />
      <div className="mt-5 flex gap-2">
        <button type="button" onClick={() => close(false)} className="flex-1 rounded-xl bg-secondary px-4 py-3 text-sm font-semibold">
          Ahora no
        </button>
        <button type="button" onClick={() => close(true)} className="flex-1 rounded-xl bg-foreground px-4 py-3 text-sm font-bold text-background">
          Ya la tengo
        </button>
      </div>
    </Sheet>
  )
}
