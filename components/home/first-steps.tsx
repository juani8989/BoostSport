'use client'

import { useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { BadgeCheck, CalendarDays, Check, ChevronDown, FileSignature, Flame, ImagePlus, PenLine, Smile, Sparkles, Target, Trophy, UserPlus, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Account } from '@/lib/profile-types'
import type { MainTab } from '@/components/app/nav'
import { useCheer } from '@/components/app/cheer'
import { cn } from '@/lib/utils'

type Task = { id: string; icon: LucideIcon; label: string; done: boolean; go: MainTab }

const STEP_EVENT = 'boostsport:first-step'
/** Tells the Inicio checklist that a first-step action (scout, invite, contract, apply) just happened. */
export const markFirstStep = (id: string) => window.dispatchEvent(new CustomEvent(STEP_EVENT, { detail: id }))
export const onFirstStep = (fn: (id: string) => void) => {
  const handler = (e: Event) => fn((e as CustomEvent<string>).detail)
  window.addEventListener(STEP_EVENT, handler)
  return () => window.removeEventListener(STEP_EVENT, handler)
}

function tasksFor(account: Account, stepsDone: string[]): Task[] {
  const p = account.profile
  const did = (id: string) => stepsDone.includes(id)
  if (p.kind === 'deportista')
    return [
      { id: 'photo', icon: ImagePlus, label: 'Subí tu foto de perfil', done: !!p.photo, go: 'perfil' },
      { id: 'summary', icon: PenLine, label: 'Contá quién sos en tu resumen', done: !!p.summary?.trim(), go: 'perfil' },
      { id: 'traits', icon: Smile, label: 'Elegí cómo sos (lo ven los eventos)', done: !!p.traits?.length, go: 'perfil' },
      { id: 'soar', icon: Flame, label: 'Contá tu historia de superación', done: !!p.soar?.length, go: 'perfil' },
      { id: 'apply', icon: Trophy, label: 'Postulate a un desafío (en Sponsors)', done: did('apply'), go: 'inicio' },
    ]
  if (p.kind === 'empresa')
    return [
      { id: 'logo', icon: ImagePlus, label: 'Subí tu logo', done: !!p.logo, go: 'perfil' },
      { id: 'challenge', icon: Target, label: 'Lanzá tu primer desafío', done: !!p.challenges?.length, go: 'perfil' },
      { id: 'scout', icon: Sparkles, label: 'Buscá atletas con el Scout con IA', done: did('scout'), go: 'perfil' },
    ]
  return [
    { id: 'event', icon: CalendarDays, label: 'Cargá la fecha y la sede de tu evento', done: !!p.eventDate && !!p.eventInfo?.place?.trim(), go: 'perfil' },
    { id: 'invite', icon: UserPlus, label: 'Invitá a tu primer deportista', done: did('invite'), go: 'inicio' },
    { id: 'contract', icon: FileSignature, label: 'Proponé un contrato a una marca', done: did('contract'), go: 'inicio' },
  ]
}

/** A small, playful checklist on Inicio for new accounts. It goes away once done or hidden. */
export function FirstSteps({ account, stepsDone, onGo, onHide }: { account: Account; stepsDone: string[]; onGo: (tab: MainTab) => void; onHide: () => void }) {
  const tasks = tasksFor(account, stepsDone)
  const done = tasks.filter((t) => t.done).length
  const all = done === tasks.length
  const [open, setOpen] = useState(false)
  const [cheer, fireCheer] = useCheer()
  const p = account.profile
  const reviewing = p.kind === 'deportista' && !p.identityVerified
  const ring = 2 * Math.PI * 9

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        layout
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
        className={cn(
          // On phones it sits in the top bar, next to the logo, instead of floating over the feed.
          'absolute left-16 top-3.5 z-40 overflow-hidden md:fixed md:bottom-20 md:left-auto md:right-6 md:top-auto md:z-20 border border-border bg-card/95 shadow-2xl backdrop-blur',
          open ? 'w-[min(20rem,calc(100vw-5rem))] rounded-3xl' : 'rounded-full',
        )}
      >
        <motion.button
          layout="position"
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="flex w-full items-center gap-2 py-1.5 pl-1.5 pr-3 text-left md:gap-2.5 md:py-2 md:pl-2.5 md:pr-3.5"
        >
          <svg viewBox="0 0 24 24" className="size-6 shrink-0 -rotate-90 md:size-7" aria-hidden>
            <circle cx="12" cy="12" r="9" fill="none" strokeWidth="3" className="stroke-secondary" />
            <motion.circle
              cx="12"
              cy="12"
              r="9"
              fill="none"
              strokeWidth="3"
              strokeLinecap="round"
              className="stroke-olympic-green"
              strokeDasharray={ring}
              initial={false}
              animate={{ strokeDashoffset: ring * (1 - done / tasks.length) }}
            />
          </svg>
          <span className="flex-1 text-xs font-bold md:text-sm">
            Primeros pasos <span className="font-semibold text-muted-foreground">{done}/{tasks.length}</span>
          </span>
          <ChevronDown className={cn('size-4 transition-transform', open && 'rotate-180')} />
        </motion.button>

        <AnimatePresence initial={false}>
          {open ? (
            <motion.div
              key="list"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="relative px-3 pb-3"
            >
              {cheer}
              <ul className="flex flex-col gap-1.5">
                {tasks.map((t, i) => (
                  <motion.li key={t.id} initial={{ x: -12, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.05 + i * 0.06 }}>
                    <button
                      type="button"
                      disabled={t.done}
                      onClick={() => onGo(t.go)}
                      className={cn('flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-semibold transition-colors', t.done ? 'text-muted-foreground' : 'bg-secondary hover:bg-secondary/70')}
                    >
                      <span className={cn('flex size-7 shrink-0 items-center justify-center rounded-full', t.done ? 'bg-olympic-green text-olympic-white' : 'bg-background')}>
                        {t.done ? <Check className="size-4" /> : <t.icon className="size-4" />}
                      </span>
                      <span className={cn(t.done && 'line-through')}>{t.label}</span>
                    </button>
                  </motion.li>
                ))}
              </ul>
              {reviewing ? (
                <p className="mt-2 flex items-start gap-2 px-1 text-xs leading-relaxed text-muted-foreground">
                  <BadgeCheck className="mt-0.5 size-4 shrink-0 text-olympic-blue" /> Estamos revisando tu identidad. Cuando esté, te aparece el tilde azul.
                </p>
              ) : null}
              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => (all ? (fireCheer(), setTimeout(onHide, 1200)) : onHide())}
                  className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold', all ? 'bg-olympic-green text-olympic-white' : 'text-muted-foreground hover:bg-secondary')}
                >
                  {all ? '¡Listo, ya estoy!' : <><X className="size-3.5" /> Ocultar</>}
                </button>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </motion.div>
    </MotionConfig>
  )
}
