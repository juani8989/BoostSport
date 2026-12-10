'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { BadgeCheck, Heart, Search, Star, UserRound, X } from 'lucide-react'
import type { EventAthlete } from '@/app/actions/event-athletes'
import { useNav } from '@/components/app/nav'
import { InviteButton } from '@/components/org/invite-button'
import { PartyAvatar } from '@/components/app/kit'
import { load } from '@/lib/load'
import { traitById } from '@/lib/traits'
import { cn } from '@/lib/utils'

const filters = [
  { id: 'all', label: 'Todos', test: () => true },
  { id: 'camara', label: '🎥 Le gustan las cámaras', test: (a: EventAthlete) => a.traits.includes('camara') },
  { id: 'onda', label: '😄 Buena onda', test: (a: EventAthlete) => a.traits.includes('onda') },
  { id: 'lider', label: '📣 Líderes', test: (a: EventAthlete) => a.traits.includes('lider') },
  { id: 'medalla', label: '🏅 Con medallas', test: (a: EventAthlete) => a.medals > 0 },
  { id: 'sponsor', label: '🤝 Con sponsor', test: (a: EventAthlete) => a.sponsors.length > 0 },
] as const

const compact = new Intl.NumberFormat('es-AR', { notation: 'compact', maximumFractionDigits: 1 })

export function EventAthletesFeed() {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<(typeof filters)[number]['id']>('all')
  const [open, setOpen] = useState<EventAthlete | null>(null)
  const { data, isLoading, mutate } = useSWR(['event-athletes', query], ([, q]) => load('getEventAthletes', q))
  const test = filters.find((f) => f.id === filter)!.test
  const shown = data?.filter(test)

  return (
    <section aria-label="Deportistas para invitar" className="flex flex-col gap-4">
      <SearchBox value={query} onChange={setQuery} label="Buscar por deporte, nombre o ciudad" />
      <div role="group" aria-label="Filtrar" className="-mt-1 flex flex-wrap gap-1.5">
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={filter === f.id}
            onClick={() => setFilter(f.id)}
            className={cn(
              'rounded-full border px-3 py-1.5 text-xs font-bold transition-colors',
              filter === f.id ? 'border-olympic-blue bg-olympic-blue/20 text-foreground' : 'border-border bg-secondary text-muted-foreground',
            )}
          >
            {f.label}
          </button>
        ))}
      </div>
      {isLoading && !data ? <p className="text-sm text-muted-foreground">Cargando deportistas…</p> : null}
      {shown && !shown.length ? <p className="text-sm text-muted-foreground">No encontramos deportistas con esa búsqueda.</p> : null}
      <ul className="flex flex-col gap-3">
        {shown?.map((a) => (
          <li key={a.party.key}>
            <AthleteCard athlete={a} onChanged={() => mutate()} onOpenPost={() => setOpen(a)} />
          </li>
        ))}
      </ul>
      {open?.highlight ? <HighlightViewer athlete={open} onClose={() => setOpen(null)} /> : null}
    </section>
  )
}

function AthleteCard({ athlete: a, onChanged, onOpenPost }: { athlete: EventAthlete; onChanged: () => void; onOpenPost: () => void }) {
  const nav = useNav()
  const openProfile = () => nav.openProfile(a.party.key)
  const facts = [
    { value: String(a.medals), label: a.medals === 1 ? 'medalla' : 'medallas', icon: '🏅' },
    { value: String(a.press), label: a.press === 1 ? 'nota en medios' : 'notas en medios', icon: '📰' },
    a.followers === null ? null : { value: compact.format(a.followers), label: 'seguidores', icon: '👥' },
    { value: a.sponsors.length === 1 ? a.sponsors[0] : a.sponsors.length ? String(a.sponsors.length) : '—', label: a.sponsors.length === 1 ? 'sponsor actual' : a.sponsors.length ? 'sponsors' : 'sin sponsor', icon: '🤝' },
  ].filter((f): f is NonNullable<typeof f> => !!f)

  return (
    <article className={cn('grid overflow-hidden rounded-2xl border border-border bg-card text-card-foreground', a.highlight && 'sm:grid-cols-[180px_minmax(0,1fr)]')}>
      {a.highlight ? (
        <button type="button" onClick={onOpenPost} aria-label={`Ver la publicación destacada de ${a.party.name}`} className="group relative min-h-52 overflow-hidden bg-secondary text-left">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={a.highlight.image} alt="" loading="lazy" className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-105" />
          <span className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/80" />
          <span className="absolute left-2.5 top-2.5 flex items-center gap-1 rounded-full bg-olympic-yellow px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-black">
            <Star className="size-3 fill-current" /> DESTACADA
          </span>
          {a.highlight.body || a.highlight.likes ? (
            <span className="absolute inset-x-2.5 bottom-2.5 flex flex-col gap-1 text-xs leading-snug text-white">
              {a.highlight.body ? <span className="line-clamp-3">{a.highlight.body}</span> : null}
              {a.highlight.likes ? (
                <span className="flex items-center gap-1 font-bold">
                  <Heart className="size-3 fill-current" /> {a.highlight.likes.toLocaleString('es-AR')}
                </span>
              ) : null}
            </span>
          ) : null}
        </button>
      ) : null}
      <div className="flex min-w-0 flex-col gap-3 p-4">
        <div className="flex items-center gap-3">
          <button type="button" onClick={openProfile} aria-label={`Ver el perfil de ${a.party.name}`} className="rounded-full">
            <PartyAvatar party={a.party} className="size-12 text-base" />
          </button>
          <div className="min-w-0 flex-1">
            <button type="button" onClick={openProfile} className="flex max-w-full flex-wrap items-center gap-1.5 text-left hover:underline">
              <h3 className="truncate font-display text-lg font-semibold leading-tight">{a.party.name}</h3>
              {a.verified ? <BadgeCheck aria-label="Identidad verificada" className="size-4 shrink-0 text-olympic-blue" /> : null}
              {a.highPerformance ? <span className="rounded-full bg-olympic-yellow/15 px-1.5 py-0.5 text-[10px] font-extrabold text-olympic-yellow">ALTO RENDIMIENTO</span> : null}
            </button>
            <p className="truncate text-xs text-muted-foreground">
              {a.party.subtitle}
              {a.age ? ` · ${a.age} años` : ''}
            </p>
          </div>
        </div>
        {a.quote ? <p className="line-clamp-2 border-l-2 border-olympic-blue pl-2.5 text-sm italic text-foreground/85">“{a.quote}”</p> : null}
        {a.traits.length ? (
          <ul aria-label="Cómo es" className="flex flex-wrap gap-1.5">
            {a.traits.slice(0, 4).map((id) => {
              const t = traitById.get(id)!
              return (
                <li key={id} className="rounded-full border border-olympic-blue/35 bg-olympic-blue/15 px-2.5 py-1 text-xs font-bold">
                  <span aria-hidden>{t.emoji}</span> {t.label}
                </li>
              )
            })}
            {a.traits.length > 4 ? <li className="rounded-full bg-secondary px-2.5 py-1 text-xs font-bold text-muted-foreground">+{a.traits.length - 4}</li> : null}
          </ul>
        ) : null}
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {facts.map((f) => (
            <div key={f.label} className="min-w-0 rounded-xl bg-secondary px-2.5 py-2">
              <dt className="sr-only">{f.label}</dt>
              <dd className="truncate text-sm font-extrabold">
                <span aria-hidden>{f.icon}</span> {f.value}
              </dd>
              <dd className="truncate text-[11px] text-muted-foreground">{f.label}</dd>
            </div>
          ))}
        </dl>
        <div className="flex items-center justify-end gap-2">
          <button type="button" onClick={openProfile} className="flex items-center gap-1.5 rounded-full bg-secondary px-3 py-2 text-xs font-bold text-secondary-foreground">
            <UserRound className="size-3.5" />
            Ver perfil
          </button>
          <InviteButton candidate={a} onInvited={onChanged} />
        </div>
      </div>
    </article>
  )
}

function HighlightViewer({ athlete: a, onClose }: { athlete: EventAthlete; onClose: () => void }) {
  const nav = useNav()
  return (
    <div role="dialog" aria-modal aria-label={`Publicación de ${a.party.name}`} onClick={onClose} className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <button type="button" onClick={onClose} aria-label="Cerrar" className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white">
        <X className="size-5" />
      </button>
      <figure onClick={(e) => e.stopPropagation()} className="flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-2xl bg-card">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={a.highlight!.image} alt="" className="max-h-[65vh] w-full bg-black object-contain" />
        <figcaption className="flex flex-col gap-2 p-4 text-sm">
          <button type="button" onClick={() => (onClose(), nav.openProfile(a.party.key))} className="flex items-center gap-2 text-left font-bold hover:underline">
            <PartyAvatar party={a.party} className="size-8" /> {a.party.name}
          </button>
          {a.highlight!.body ? <p className="leading-relaxed">{a.highlight!.body}</p> : null}
        </figcaption>
      </figure>
    </div>
  )
}

export function SearchBox({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <label className="flex items-center gap-2 rounded-full border border-border bg-input px-4 py-2.5 focus-within:ring-2 focus-within:ring-ring">
      <Search className="size-4 shrink-0 text-muted-foreground" />
      <span className="sr-only">{label}</span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={label}
        className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
      />
    </label>
  )
}
