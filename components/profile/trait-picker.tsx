'use client'

import { MAX_TRAITS, traitGroups } from '@/lib/traits'
import { cn } from '@/lib/utils'

/** "Cómo soy": chips by category. Institutions see them on the athlete's card. */
export function TraitPicker({ value, onChange }: { value: string[]; onChange: (next: string[]) => void }) {
  const full = value.length >= MAX_TRAITS
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((t) => t !== id) : full ? value : [...value, id])
  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-1.5 text-sm font-semibold text-olympic-white/80">Cómo soy</legend>
      <p className="-mt-2 text-xs leading-relaxed text-olympic-white/60">
        Elegí lo que mejor te describe. Es lo primero que ven los eventos cuando buscan deportistas. {value.length} de {MAX_TRAITS}.
      </p>
      {traitGroups.map((g) => (
        <div key={g.id} className="flex flex-col gap-2">
          <p className="text-xs font-bold uppercase tracking-wide text-olympic-white/70">
            {g.title} <span className="font-normal normal-case tracking-normal text-olympic-white/45">· {g.hint}</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {g.traits.map((t) => {
              const on = value.includes(t.id)
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={on}
                  disabled={!on && full}
                  onClick={() => toggle(t.id)}
                  className={cn(
                    'rounded-full border px-3 py-1.5 text-[13px] font-semibold transition-colors disabled:opacity-40',
                    on ? 'border-olympic-blue bg-olympic-blue text-olympic-white' : 'border-olympic-white/25 text-olympic-white/80',
                  )}
                >
                  <span aria-hidden>{t.emoji}</span> {t.label}
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </fieldset>
  )
}
