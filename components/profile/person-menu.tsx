'use client'

import { useState } from 'react'
import { mutate as globalMutate } from 'swr'
import { Ban, BellOff, Check, MoreHorizontal, UserRoundX } from 'lucide-react'
import { Sheet } from '@/components/app/kit'
import { useSettings } from '@/components/settings/use-settings'
import { cn } from '@/lib/utils'

const OPTIONS = [
  { list: 'muted', icon: BellOff, on: 'Silenciar', off: 'Silenciada', hint: 'Dejás de ver sus publicaciones sin dejar de seguirla. No se entera.' },
  { list: 'restricted', icon: UserRoundX, on: 'Restringir', off: 'Restringida', hint: 'Sus comentarios en tus publicaciones solo los ve esa persona. No se entera.' },
  { list: 'blocked', icon: Ban, on: 'Bloquear', off: 'Bloqueada', hint: 'No ve tus publicaciones ni puede escribirte o comentarte. Se dejan de seguir. No le avisamos.' },
] as const

/** "⋯" button on someone else's profile. The sheet renders at the screen's root (see PersonMenuSheet). */
export function PersonMenuButton({ name, onOpen }: { name: string; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Más opciones sobre ${name}`}
      className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary transition-colors hover:bg-secondary/70"
    >
      <MoreHorizontal className="size-5" />
    </button>
  )
}

/** Mute, restrict or block one person. */
export function PersonMenuSheet({ personKey, name, onClose }: { personKey: string; name: string; onClose: () => void }) {
  const { settings, ready, setMember } = useSettings()
  const [busy, setBusy] = useState(false)

  async function toggle(list: (typeof OPTIONS)[number]['list'], on: boolean) {
    setBusy(true)
    try {
      await setMember(list, personKey, on)
    } finally {
      setBusy(false)
    }
    globalMutate('companeros')
    globalMutate('deck')
  }

  return (
    <Sheet modal title={name} onClose={onClose}>
      <p className="mb-3 text-sm text-muted-foreground">Todas las cuentas son públicas. Si no querés cruzarte con esta persona, elegí qué hacer:</p>
      <ul className="flex flex-col gap-2">
        {OPTIONS.map((o) => {
          const active = settings[o.list].includes(personKey)
          return (
            <li key={o.list}>
              <button
                type="button"
                disabled={!ready || busy}
                onClick={() => toggle(o.list, !active)}
                aria-pressed={active}
                className={cn(
                  'flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition-colors disabled:opacity-60',
                  active ? 'border-foreground/30 bg-secondary' : 'border-border hover:bg-secondary/60',
                )}
              >
                <o.icon className={cn('mt-0.5 size-5 shrink-0', o.list === 'blocked' && 'text-destructive')} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className={cn('font-semibold', o.list === 'blocked' && !active && 'text-destructive')}>{active ? o.off : o.on}</span>
                  <span className="text-xs leading-relaxed text-muted-foreground">{active ? 'Tocá para deshacerlo.' : o.hint}</span>
                </span>
                {active ? <Check className="mt-0.5 size-5 shrink-0" /> : null}
              </button>
            </li>
          )
        })}
      </ul>
    </Sheet>
  )
}
