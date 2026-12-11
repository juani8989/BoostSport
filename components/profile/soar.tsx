'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Plus } from 'lucide-react'
import { SOAR_MAX_CHARS, soarSteps, type SoarKey, type SoarStory } from '@/lib/soar'
import { cn } from '@/lib/utils'

type Draft = Record<SoarKey, string>
type Origin = { x: number; y: number }
const empty: Draft = { situation: '', obstacle: '', actions: '', result: '' }

const originOf = (el: HTMLElement): Origin => {
  const r = el.getBoundingClientRect()
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
}

/** One SOAR letter, hollow with a colored outline. */
function Letter({ letter, color, className }: { letter: string; color: string; className?: string }) {
  return (
    <span aria-hidden className={cn('font-black italic leading-[0.82] tracking-tighter text-transparent', className)} style={{ WebkitTextStroke: `1.5px ${color}` }}>
      {letter}
    </span>
  )
}

/** The big "¿A qué obstáculo le ganaste?" card that opens the SOAR sheet. */
export function SoarCta({ onOpen, note = 'Opcional · Se va a ver en la pestaña Logros de tu perfil, donde la leen sponsors e instituciones' }: { onOpen: (origin: Origin) => void; note?: string }) {
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={(e) => onOpen(originOf(e.currentTarget))}
        className="group relative flex w-full items-center gap-4 overflow-hidden rounded-2xl border border-olympic-white/15 bg-[radial-gradient(120%_140%_at_0%_0%,#10273a_0%,#111_55%)] py-3.5 pl-3.5 pr-4 text-left transition hover:-translate-y-px hover:border-olympic-blue"
      >
        <span className="flex flex-col border-r border-olympic-white/15 pr-3.5 text-[26px]">
          {soarSteps.map((s) => (
            <Letter key={s.key} letter={s.letter} color={s.color} />
          ))}
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-olympic-yellow">Historia de superación</span>
          <span className="mt-0.5 text-lg font-extrabold leading-tight tracking-tight">¿A qué obstáculo le ganaste?</span>
          <span className="mt-0.5 text-sm text-olympic-white/65">Contalo en 4 líneas, como a un amigo.</span>
        </span>
        <span className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full bg-olympic-white px-3.5 py-2 text-sm font-extrabold text-olympic-black transition-all group-hover:gap-2.5">
          Contar <span aria-hidden>→</span>
        </span>
      </button>
      <p className="text-xs text-olympic-white/45">{note}</p>
    </div>
  )
}

/** Full-screen sheet that opens like a drop from where it was tapped. */
export function SoarSheet({
  origin,
  initial,
  pending,
  error,
  onCancel,
  onDone,
}: {
  origin: Origin
  initial?: SoarStory
  pending?: boolean
  error?: string | null
  onCancel: () => void
  onDone: (draft: Draft) => void
}) {
  const [draft, setDraft] = useState<Draft>(initial ? { situation: initial.situation, obstacle: initial.obstacle, actions: initial.actions, result: initial.result } : empty)
  const [open, setOpen] = useState(false)
  const [missing, setMissing] = useState(false)
  const firstRef = useRef<HTMLTextAreaElement>(null)
  const cancelRef = useRef(onCancel)
  cancelRef.current = onCancel

  useEffect(() => {
    const id = requestAnimationFrame(() => setOpen(true))
    const t = setTimeout(() => firstRef.current?.focus(), 450)
    // Capture phase on window so Escape closes only this sheet, not the screen behind it.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopImmediatePropagation()
      cancelRef.current()
    }
    window.addEventListener('keydown', onKey, true)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      cancelAnimationFrame(id)
      clearTimeout(t)
      window.removeEventListener('keydown', onKey, true)
      document.body.style.overflow = overflow
    }
  }, [])

  function done() {
    if (soarSteps.some((s) => !draft[s.key].trim())) return setMissing(true)
    onDone(draft)
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="soar-title"
      className="fixed inset-0 z-[60] flex justify-center overflow-y-auto bg-[#0b1620] text-olympic-white transition-[clip-path] duration-[600ms] ease-[cubic-bezier(.6,0,.2,1)] motion-reduce:transition-none"
      style={{ clipPath: `circle(${open ? '150%' : '0px'} at ${origin.x}px ${origin.y}px)` }}
    >
      <div className="flex w-full max-w-xl flex-col px-5 py-10">
        <h2 id="soar-title" className="text-2xl font-extrabold tracking-tight">Tu historia de superación</h2>
        <p className="mb-5 mt-1 text-sm text-[#a9bccb]">Contala como a un amigo. Una o dos frases por letra alcanzan.</p>
        <div className="flex flex-col gap-3.5">
          {soarSteps.map((s, i) => (
            <label key={s.key} className="flex gap-3.5">
              <Letter letter={s.letter} color={s.color} className="w-8 pt-0.5 text-center text-4xl" />
              <span className="flex flex-1 flex-col gap-1.5">
                <span className="text-sm font-bold">
                  {s.label} <span className="font-normal text-olympic-white/55">· {s.question}</span>
                </span>
                <textarea
                  ref={i === 0 ? firstRef : undefined}
                  value={draft[s.key]}
                  maxLength={SOAR_MAX_CHARS}
                  placeholder={s.example}
                  onChange={(e) => (setDraft((d) => ({ ...d, [s.key]: e.target.value })), setMissing(false))}
                  rows={2}
                  className="resize-none rounded-xl border border-[#23384a] bg-[#101b25] px-3 py-2.5 text-base outline-none placeholder:text-[#6b7d8c] focus:border-olympic-blue"
                />
              </span>
            </label>
          ))}
        </div>
        <p role="alert" className="mt-2 min-h-5 text-sm text-[#ff8a9a]">
          {missing ? 'Completá las 4 letras para guardarla (o tocá Cancelar).' : (error ?? '')}
        </p>
        <div className="mt-3 flex gap-2.5">
          <button type="button" onClick={onCancel} className="flex-1 rounded-full bg-[#1f2a33] py-3.5 font-extrabold">
            Cancelar
          </button>
          <button type="button" onClick={done} disabled={pending} className="flex-1 rounded-full bg-olympic-white py-3.5 font-extrabold text-olympic-black disabled:opacity-60">
            {pending ? 'Guardando…' : 'Listo'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

/** One story as sponsors and institutions see it. */
export function SoarStoryCard({ story }: { story: SoarStory }) {
  return (
    <div className="flex flex-col rounded-2xl border border-border bg-card px-4 py-2">
      {soarSteps.map((s) => (
        <div key={s.key} className="flex gap-3.5 border-t border-border/60 py-2 first:border-t-0">
          <Letter letter={s.letter} color={s.color} className="w-6 text-center text-[26px]" />
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">{s.label}</p>
            <p className="text-sm text-pretty">{story[s.key]}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

/** Form block: the SOAR card plus the stories already told, each editable. */
export function SoarField({ value, onChange }: { value: SoarStory[]; onChange: (next: SoarStory[]) => void }) {
  const [editing, setEditing] = useState<{ origin: Origin; index: number } | null>(null)

  function save(draft: Draft) {
    if (!editing) return
    const clean = Object.fromEntries(Object.entries(draft).map(([k, v]) => [k, v.trim()])) as Draft
    onChange(
      editing.index < 0
        ? [{ id: crypto.randomUUID(), ...clean, createdAt: new Date().toISOString() }, ...value]
        : value.map((s, i) => (i === editing.index ? { ...s, ...clean } : s)),
    )
    setEditing(null)
  }

  return (
    <div className="flex flex-col gap-2.5">
      <SoarCta onOpen={(origin) => setEditing({ origin, index: -1 })} />
      {value.map((s, i) => (
        <div key={s.id} className="flex items-center gap-3 rounded-xl border border-olympic-white/15 px-3 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{s.situation}</p>
            <p className="text-xs text-olympic-white/50">Historia {value.length - i}</p>
          </div>
          <button type="button" onClick={(e) => setEditing({ origin: originOf(e.currentTarget), index: i })} className="ml-auto shrink-0 rounded-full border border-olympic-white/15 px-3 py-1 text-xs font-semibold">
            Editar
          </button>
          <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} className="shrink-0 rounded-full px-2 py-1 text-xs text-olympic-white/50 hover:text-olympic-red" aria-label="Borrar historia">
            Borrar
          </button>
        </div>
      ))}
      {editing ? <SoarSheet origin={editing.origin} initial={editing.index >= 0 ? value[editing.index] : undefined} onCancel={() => setEditing(null)} onDone={save} /> : null}
    </div>
  )
}

/** "¿Superaste otra?" row the athlete sees on their own profile. */
export function SoarAddRow({ onAdd }: { onAdd: (origin: Origin) => void }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-olympic-yellow/20 bg-olympic-yellow/[0.06] px-3.5 py-3">
      <p className="text-sm text-muted-foreground">
        <b className="text-foreground">¿Superaste otra?</b> Sumala a tu perfil.
      </p>
      <button
        type="button"
        onClick={(e) => onAdd(originOf(e.currentTarget))}
        className="ml-auto inline-flex shrink-0 animate-[soar-pulse_2.2s_infinite] items-center gap-2 whitespace-nowrap rounded-full bg-gradient-to-r from-olympic-yellow to-[#ffd36b] px-4 py-2.5 text-sm font-extrabold text-olympic-black motion-reduce:animate-none"
      >
        <span className="grid size-5 place-items-center rounded-full bg-olympic-black text-olympic-yellow">
          <Plus className="size-3.5" strokeWidth={3} />
        </span>
        Sumar otra historia
      </button>
    </div>
  )
}

export type { Origin as SoarOrigin }
