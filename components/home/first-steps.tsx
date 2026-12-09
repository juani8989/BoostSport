'use client'

import { useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { BadgeCheck, Check, ChevronDown, Flame, ImagePlus, PenLine, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Account } from '@/lib/profile-types'
import type { MainTab } from '@/components/app/nav'
import { useCheer } from '@/components/app/cheer'
import { cn } from '@/lib/utils'

type Task = { id: string; icon: LucideIcon; label: string; done: boolean; go: MainTab }

function tasksFor(account: Account, triedMatch: boolean): Task[] {
  const p = account.profile
  if (p.kind === 'deportista')
    return [
      { id: 'photo', icon: ImagePlus, label: 'Subí tu foto de perfil', done: !!p.photo, go: 'perfil' },
      { id: 'summary', icon: PenLine, label: 'Contá quién sos en tu resumen', done: !!p.summary?.trim(), go: 'perfil' },
      { id: 'match', icon: Flame, label: 'Probá Match con las marcas', done: triedMatch, go: 'match' },
    ]
  return [
    { id: 'logo', icon: ImagePlus, label: 'Subí tu logo', done: !!p.logo, go: 'perfil' },
    { id: 'about', icon: PenLine, label: p.kind === 'evento' ? 'Contá de qué se trata tu evento' : 'Contá qué hace tu marca', done: !!p.description?.trim(), go: 'perfil' },
    { id: 'match', icon: Flame, label: 'Probá Match con deportistas', done: triedMatch, go: 'match' },
  ]
}

/** A small, playful checklist on Inicio for new accounts. It goes away once done or hidden. */
export function FirstSteps({ account, triedMatch, onGo, onHide }: { account: Account; triedMatch: boolean; onGo: (tab: MainTab) => void; onHide: () => void }) {
  const tasks = tasksFor(account, triedMatch)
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
          'absolute left-1/2 top-40 z-20 -translate-x-1/2 overflow-hidden md:fixed md:bottom-20 md:left-auto md:right-6 md:top-auto md:translate-x-0 border border-border bg-card/95 shadow-2xl backdrop-blur',
          open ? 'w-[min(20rem,calc(100%-2rem))] rounded-3xl' : 'rounded-full',
        )}
      >
        <motion.button
          layout="position"
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="flex w-full items-center gap-2.5 py-2 pl-2.5 pr-3.5 text-left"
        >
          <svg viewBox="0 0 24 24" className="size-7 shrink-0 -rotate-90" aria-hidden>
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
          <span className="flex-1 text-sm font-bold">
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
