'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig, animate, motion, useMotionValue, useTransform } from 'motion/react'
import { ArrowLeft, ArrowRight, CalendarDays, Check, ChevronsUp, Hand, HandHeart, Heart, Medal, MessageCircle, Search, ShoppingBag, Sparkles, Target, Tag, Trophy, UserRound, Users, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useCheer } from '@/components/app/cheer'
import { cn } from '@/lib/utils'

type Role = 'deportista' | 'empresa' | 'evento'

const OLYMPIC = { blue: '#0081c8', yellow: '#fcb131', grey: '#c8c8c8', green: '#00a651', red: '#ee334e' }
const photos = [
  `linear-gradient(160deg, ${OLYMPIC.blue} 0%, ${OLYMPIC.green} 45%, ${OLYMPIC.yellow} 80%, ${OLYMPIC.red} 100%)`,
  `linear-gradient(200deg, ${OLYMPIC.red} 0%, ${OLYMPIC.yellow} 100%)`,
  `linear-gradient(140deg, ${OLYMPIC.green} 0%, ${OLYMPIC.blue} 100%)`,
]
const pop = { type: 'spring', stiffness: 420, damping: 22 } as const

/** "Boceto de luz": the Olympic rings draw themselves in glowing strokes, then the name pops in. */
function LightRings() {
  const rings = [
    { c: OLYMPIC.blue, x: 30, y: 30 },
    { c: OLYMPIC.grey, x: 80, y: 30 },
    { c: OLYMPIC.red, x: 130, y: 30 },
    { c: OLYMPIC.yellow, x: 55, y: 55 },
    { c: OLYMPIC.green, x: 105, y: 55 },
  ]
  return (
    <div className="flex flex-col items-center gap-4">
      <svg viewBox="0 0 160 85" className="w-60 overflow-visible" aria-hidden>
        {rings.map((r, i) => (
          <motion.circle
            key={r.c}
            cx={r.x}
            cy={r.y}
            r={22}
            fill="none"
            stroke={r.c}
            strokeWidth={5}
            strokeLinecap="round"
            style={{ filter: `drop-shadow(0 0 6px ${r.c})` }}
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ delay: 0.15 + i * 0.22, duration: 0.7, ease: 'easeInOut' }}
          />
        ))}
      </svg>
      <motion.span
        className="font-display text-4xl font-black italic"
        initial={{ opacity: 0, y: 12, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ ...pop, delay: 1.4 }}
      >
        BoostSport
      </motion.span>
    </div>
  )
}

/** Practice the three feed gestures on a real card: swipe up, double tap, double tap and hold. */
function GesturePractice() {
  const [done, setDone] = useState({ swipe: false, like: false, support: false })
  const [slide, setSlide] = useState(0)
  const [hearts, setHearts] = useState<{ id: number; x: number; y: number }[]>([])
  const [cheer, fireCheer] = useCheer()
  const press = useRef<{ y: number; t: number; second: boolean; hold?: ReturnType<typeof setTimeout>; held?: boolean } | null>(null)
  const lastTap = useRef(0)

  useEffect(() => () => clearTimeout(press.current?.hold), [])

  function down(e: React.PointerEvent) {
    const second = Date.now() - lastTap.current < 320
    const state: NonNullable<typeof press.current> = { y: e.clientY, t: Date.now(), second }
    // The second tap of a double tap, kept pressed, is a "support" (like in the feed).
    if (second)
      state.hold = setTimeout(() => {
        state.held = true
        fireCheer()
        setDone((d) => ({ ...d, support: true }))
      }, 450)
    press.current = state
  }

  function up(e: React.PointerEvent) {
    const p = press.current
    press.current = null
    if (!p) return
    clearTimeout(p.hold)
    if (p.held) return
    if (p.y - e.clientY > 40) {
      setSlide((s) => (s + 1) % photos.length)
      setDone((d) => ({ ...d, swipe: true }))
      return
    }
    if (p.second) {
      const box = (e.currentTarget as HTMLElement).getBoundingClientRect()
      const id = Date.now()
      setHearts((h) => [...h, { id, x: e.clientX - box.left, y: e.clientY - box.top }])
      setTimeout(() => setHearts((h) => h.filter((x) => x.id !== id)), 900)
      setDone((d) => ({ ...d, like: true }))
      lastTap.current = 0
    } else lastTap.current = Date.now()
  }

  const goals: { key: keyof typeof done; icon: LucideIcon; label: string }[] = [
    { key: 'swipe', icon: ChevronsUp, label: 'Deslizá hacia arriba' },
    { key: 'like', icon: Heart, label: 'Doble toque' },
    { key: 'support', icon: HandHeart, label: 'Doble toque y mantené' },
  ]
  const all = goals.every((g) => done[g.key])

  return (
    <div className="flex flex-col items-center gap-4">
      <div
        data-no-swipe
        role="img"
        aria-label="Tarjeta de práctica: probá los gestos acá"
        onPointerDown={down}
        onPointerUp={up}
        onPointerCancel={() => (clearTimeout(press.current?.hold), (press.current = null))}
        className="relative h-60 w-44 cursor-pointer touch-none select-none overflow-hidden rounded-[1.8rem] border-4 border-foreground/80 shadow-2xl [perspective:600px]"
      >
        <AnimatePresence initial={false}>
          <motion.div
            key={slide}
            className="absolute inset-0"
            style={{ background: photos[slide] }}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '-100%' }}
            transition={{ type: 'spring', stiffness: 260, damping: 30 }}
          >
            <span className="absolute bottom-10 left-3 h-2 w-20 rounded bg-white/80" />
            <span className="absolute bottom-6 left-3 h-2 w-12 rounded bg-white/60" />
          </motion.div>
        </AnimatePresence>
        <AnimatePresence>
          {hearts.map((h) => (
            <motion.span
              key={h.id}
              className="pointer-events-none absolute -ml-8 -mt-8"
              style={{ left: h.x, top: h.y }}
              initial={{ scale: 0, rotate: -20, opacity: 1 }}
              animate={{ scale: 1.2, rotate: 0, opacity: 1 }}
              exit={{ y: -30, opacity: 0 }}
              transition={pop}
            >
              <Heart className="size-16 fill-olympic-red text-olympic-red drop-shadow-xl" />
            </motion.span>
          ))}
        </AnimatePresence>
        {cheer}
        {all ? null : (
          <motion.span
            aria-hidden
            className="pointer-events-none absolute bottom-3 left-1/2 -ml-4 size-8 rounded-full border-2 border-white bg-white/40"
            animate={{ y: [0, -40, 0], opacity: [0, 0.9, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, repeatDelay: 0.6 }}
          />
        )}
      </div>
      <ul className="flex flex-wrap justify-center gap-2">
        {goals.map((g) => (
          <motion.li
            key={g.key}
            animate={done[g.key] ? { scale: [1, 1.15, 1] } : {}}
            className={cn(
              'flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-colors',
              done[g.key] ? 'bg-olympic-green text-olympic-white' : 'bg-secondary text-foreground',
            )}
          >
            {done[g.key] ? <Check className="size-3.5" /> : <g.icon className="size-3.5" />}
            {g.label}
          </motion.li>
        ))}
      </ul>
    </div>
  )
}

type MatchCard = { name: string; detail: string; bg: string }

const matchCards: Record<'deportista' | 'empresa', MatchCard[]> = {
  deportista: [
    { name: 'Andes Sport', detail: 'Indumentaria · busca nadadores', bg: photos[0] },
    { name: 'Río Bebidas', detail: 'Hidratación · busca atletas', bg: photos[1] },
    { name: 'Pampa Bikes', detail: 'Ciclismo · producto y viajes', bg: photos[2] },
  ],
  empresa: [
    { name: 'Tomás, 22', detail: 'Surf · encaja con tu marca · necesita tablas', bg: photos[1] },
    { name: 'Ana, 19', detail: 'Natación · encaja con tu marca · necesita viajes', bg: photos[0] },
    { name: 'Caro, 22', detail: 'Ciclismo de ruta · necesita indumentaria', bg: photos[2] },
  ],
}

const offers = ['Producto', 'Dinero', 'Embajador'] as const

/** A Match card you can really drag (with a 3D tilt): right is "me interesa", left is "paso". */
function MatchPractice({ role }: { role: 'deportista' | 'empresa' }) {
  const cards = matchCards[role]
  const [index, setIndex] = useState(0)
  const [matched, setMatched] = useState<MatchCard | null>(null)
  const [offer, setOffer] = useState<string | null>(null)
  const x = useMotionValue(0)
  const rotate = useTransform(x, [-160, 160], [-14, 14])
  const rotateY = useTransform(x, [-160, 160], [18, -18])
  const like = useTransform(x, [20, 100], [0, 1])
  const pass = useTransform(x, [-100, -20], [1, 0])
  const card = cards[index % cards.length]
  const next = cards[(index + 1) % cards.length]

  async function decide(dir: 1 | -1) {
    await animate(x, dir * 420, { duration: 0.28 })
    if (dir === 1) setMatched(card)
    setIndex((i) => i + 1)
    x.set(0)
  }

  return (
    <div data-no-swipe className="flex flex-col items-center gap-4">
      <div className="relative h-60 w-48 [perspective:800px]">
        <div className="absolute inset-0 translate-y-2 scale-95 overflow-hidden rounded-3xl opacity-60" style={{ background: next.bg }} />
        <AnimatePresence mode="wait">
          {matched ? (
            <motion.div
              key="match"
              className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-3xl bg-card p-3 shadow-xl"
              initial={{ rotateX: 80, opacity: 0 }}
              animate={{ rotateX: 0, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={pop}
            >
              <motion.p className="font-display text-2xl font-black italic text-olympic-green" initial={{ scale: 0 }} animate={{ scale: [0, 1.3, 1] }} transition={{ delay: 0.15 }}>
                ¡Es un match!
              </motion.p>
              <motion.span className="w-full rounded-2xl bg-secondary px-3 py-2 text-left text-[11px]" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}>
                {role === 'deportista' ? `${matched.name}: ¡Hola! Nos encantó tu perfil 👋` : `${matched.name.split(',')[0]}: ¡Hola! Me encanta su marca 🙌`}
              </motion.span>
              {role === 'deportista' ? (
                <motion.span className="w-full rounded-2xl bg-olympic-yellow/20 px-3 py-2 text-left text-[11px] font-semibold" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}>
                  Propuesta: indumentaria · 6 meses
                </motion.span>
              ) : (
                <motion.div className="flex w-full flex-col items-center gap-1.5" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}>
                  <span className="text-[11px] text-muted-foreground">{offer ? `Propuesta enviada: ${offer} ✓` : 'Mandale tu propuesta:'}</span>
                  <div className="flex gap-1">
                    {offers.map((o) => (
                      <motion.button
                        key={o}
                        type="button"
                        whileTap={{ scale: 0.9 }}
                        onClick={() => setOffer(o)}
                        className={cn('rounded-full px-2 py-1 text-[11px] font-bold', offer === o ? 'bg-olympic-blue text-olympic-white' : 'bg-secondary')}
                      >
                        {o}
                      </motion.button>
                    ))}
                  </div>
                </motion.div>
              )}
              <button type="button" onClick={() => (setMatched(null), setOffer(null))} className="mt-1 text-xs font-bold text-olympic-blue underline underline-offset-4">
                Seguir probando
              </button>
            </motion.div>
          ) : (
            <motion.div
              key={index}
              drag="x"
              dragSnapToOrigin
              onDragEnd={(_, info) => (Math.abs(info.offset.x) > 90 ? decide(info.offset.x > 0 ? 1 : -1) : undefined)}
              style={{ x, rotate, rotateY, background: card.bg }}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={pop}
              className="absolute inset-0 cursor-grab touch-none overflow-hidden rounded-3xl shadow-2xl active:cursor-grabbing"
            >
              <motion.span style={{ opacity: like }} className="absolute left-3 top-4 -rotate-12 rounded border-2 border-olympic-green bg-white/80 px-1.5 text-xs font-black text-olympic-green">
                ME INTERESA
              </motion.span>
              <motion.span style={{ opacity: pass }} className="absolute right-3 top-4 rotate-12 rounded border-2 border-olympic-red bg-white/80 px-1.5 text-xs font-black text-olympic-red">
                PASO
              </motion.span>
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3 pt-10 text-left text-white">
                <span className="block font-display text-lg font-semibold leading-tight">{card.name}</span>
                <span className="block text-xs text-white/80">{card.detail}</span>
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {matched ? null : (
        <div className="flex gap-4">
          <button type="button" aria-label="Paso" onClick={() => decide(-1)} className="flex size-12 items-center justify-center rounded-full border-2 border-olympic-red text-olympic-red">
            <X className="size-6" />
          </button>
          <button type="button" aria-label="Me interesa" onClick={() => decide(1)} className="flex size-12 items-center justify-center rounded-full bg-olympic-green text-olympic-white">
            <Heart className="size-6 fill-current" />
          </button>
        </div>
      )}
    </div>
  )
}

/** Sponsor practice: an AI brief that types itself, then ranked athletes with a score, a reason and Contactar. */
function ScoutPractice() {
  const brief = 'Nadadoras jóvenes de Argentina para nuestra campaña de verano'
  const [typed, setTyped] = useState(0)
  const [phase, setPhase] = useState<'idle' | 'loading' | 'done'>('idle')
  const [contacted, setContacted] = useState<string[]>([])
  useEffect(() => {
    if (typed >= brief.length) return
    const t = setTimeout(() => setTyped((n) => n + 1), 22)
    return () => clearTimeout(t)
  }, [typed])
  const results = [
    { name: 'Lucía, 19', meta: 'Natación · Rosario', score: 94, why: 'Nadadora joven, de Argentina y sin sponsor: encaja justo con tu campaña.', tone: 'bg-olympic-blue' },
    { name: 'Mateo, 21', meta: 'Natación · Mariposa', score: 88, why: 'Buen alcance en redes y busca indumentaria.', tone: 'bg-olympic-green' },
    { name: 'Valentina, 23', meta: 'Atletismo · Córdoba', score: 71, why: 'Muy buena imagen, aunque no es nadadora.', tone: 'bg-olympic-yellow' },
  ]
  function search() {
    setTyped(brief.length)
    setPhase('loading')
    setTimeout(() => setPhase('done'), 900)
  }
  return (
    <div data-no-swipe className="flex w-full max-w-xs flex-col gap-2 text-left">
      <p className="min-h-12 rounded-2xl border border-border bg-card px-3 py-2 text-xs">
        {brief.slice(0, typed)}
        {typed < brief.length ? <span className="ml-0.5 inline-block h-3 w-0.5 animate-pulse bg-olympic-blue align-middle" /> : null}
      </p>
      {phase === 'idle' ? (
        <motion.button type="button" onClick={search} whileTap={{ scale: 0.96 }} className="flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-olympic-blue to-olympic-green py-2.5 text-sm font-bold text-olympic-white">
          <Sparkles className="size-4" /> Buscar con IA
        </motion.button>
      ) : null}
      {phase === 'loading' ? [0, 1, 2].map((i) => <div key={i} className="h-14 animate-pulse rounded-2xl bg-secondary" />) : null}
      {phase === 'done'
        ? results.map((r, i) => (
            <motion.div key={r.name} className="rounded-2xl bg-secondary p-2.5" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...pop, delay: i * 0.12 }}>
              <div className="flex items-center gap-2">
                <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-olympic-white', r.tone)}>{r.name[0]}</span>
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block text-xs font-bold">{r.name}</span>
                  <span className="block text-[11px] text-muted-foreground">{r.meta}</span>
                </span>
                <span className="text-xs font-black text-olympic-green">{r.score}%</span>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setContacted((v) => (v.includes(r.name) ? v : [...v, r.name]))}
                  className={cn('rounded-full px-2.5 py-1 text-[11px] font-bold', contacted.includes(r.name) ? 'bg-olympic-green/20 text-olympic-green' : 'bg-olympic-blue text-olympic-white')}
                >
                  {contacted.includes(r.name) ? 'Chat abierto ✓' : 'Contactar'}
                </motion.button>
              </div>
              <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{r.why}</p>
            </motion.div>
          ))
        : null}
    </div>
  )
}

/** Institution practice: invite athletes and watch invited and confirmed go up. */
function InvitePractice() {
  const people = [
    { name: 'Valentina Ríos', meta: 'Atletismo · 400 m · Córdoba', tone: 'bg-olympic-blue' },
    { name: 'Mateo Ibáñez', meta: 'Natación · Mariposa · Rosario', tone: 'bg-olympic-green' },
    { name: 'Camila Sosa', meta: 'Boxeo · 57 kg · Buenos Aires', tone: 'bg-olympic-red' },
  ]
  const [invited, setInvited] = useState<string[]>([])
  const [confirmed, setConfirmed] = useState<string[]>([])
  const [joined, setJoined] = useState<string | null>(null)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  function invite(name: string) {
    if (invited.includes(name)) return
    setInvited((v) => [...v, name])
    timers.current.push(
      setTimeout(() => {
        setConfirmed((v) => [...v, name])
        setJoined(name)
      }, 1000),
      setTimeout(() => setJoined((j) => (j === name ? null : j)), 3200),
    )
  }
  const counters = [
    { label: 'Invitados', value: invited.length },
    { label: 'Confirmados', value: confirmed.length },
  ]
  return (
    <div data-no-swipe className="relative flex w-full max-w-xs flex-col gap-2 text-left">
      <div className="grid grid-cols-2 gap-2">
        {counters.map((c) => (
          <div key={c.label} className="rounded-2xl bg-secondary px-3 py-2 text-center">
            <motion.span key={c.value} className="block font-display text-2xl font-black" initial={{ scale: 1.5, color: OLYMPIC.green }} animate={{ scale: 1, color: 'currentColor' }} transition={pop}>
              {c.value}
            </motion.span>
            <span className="text-[11px] text-muted-foreground">{c.label}</span>
          </div>
        ))}
      </div>
      {people.map((p, i) => (
        <motion.div key={p.name} className="flex items-center gap-2 rounded-2xl bg-secondary p-2.5" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ ...pop, delay: 0.1 + i * 0.1 }}>
          <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-olympic-white', p.tone)}>{p.name[0]}</span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block text-xs font-bold">{p.name}</span>
            <span className="block truncate text-[11px] text-muted-foreground">{p.meta}</span>
          </span>
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={() => invite(p.name)}
            className={cn(
              'rounded-full px-2.5 py-1 text-[11px] font-bold',
              confirmed.includes(p.name) ? 'bg-olympic-green text-olympic-white' : invited.includes(p.name) ? 'bg-secondary text-muted-foreground' : 'bg-olympic-blue text-olympic-white',
            )}
          >
            {confirmed.includes(p.name) ? 'Va a estar ✓' : invited.includes(p.name) ? 'Invitado…' : 'Invitar'}
          </motion.button>
        </motion.div>
      ))}
      <AnimatePresence>
        {joined ? (
          <motion.div
            key={joined}
            role="status"
            className="pointer-events-none absolute inset-x-0 top-14 z-10 mx-auto flex w-fit items-center gap-2 rounded-full bg-olympic-green px-4 py-2 text-sm font-bold text-olympic-white shadow-2xl"
            initial={{ opacity: 0, y: 12, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12 }}
            transition={pop}
          >
            🎉 ¡{joined.split(' ')[0]} se suma a tu evento!
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

/** Institution practice: pick a brand, the AI drafts a fair contract, and you can rewrite it and add your own message. */
function ContractPractice({ eventName }: { eventName: string }) {
  const brands = ['Andes Sport', 'Delfín', 'Hidra+']
  const [brand, setBrand] = useState<string | null>(null)
  const [shown, setShown] = useState(0)
  const [sent, setSent] = useState(false)
  const [message, setMessage] = useState('')
  const lines = brand
    ? [
        [brand, 'aporta indumentaria para 40 atletas y $1.500.000.'],
        [eventName, 'aporta el logo en remeras y podio, y 3 posteos.'],
        ['Duración:', '3 meses.'],
        ['Por qué es justo:', 'la marca llega a 2.000 asistentes con un aporte acorde.'],
      ]
    : []
  useEffect(() => {
    if (!brand || shown >= lines.length) return
    const t = setTimeout(() => setShown((n) => n + 1), shown ? 450 : 700)
    return () => clearTimeout(t)
  }, [brand, shown, lines.length])
  return (
    <div data-no-swipe className="flex w-full max-w-xs flex-col gap-2 text-left">
      <div className="grid grid-cols-3 gap-1.5">
        {brands.map((b) => (
          <motion.button
            key={b}
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => (setBrand(b), setShown(0), setSent(false))}
            className={cn('rounded-2xl border px-2 py-2 text-xs font-bold', brand === b ? 'border-olympic-blue bg-olympic-blue/15' : 'border-border bg-secondary')}
          >
            {b}
          </motion.button>
        ))}
      </div>
      <div className="min-h-40 rounded-2xl bg-[#f6f3ea] p-3 text-[11px] leading-snug text-[#1a1a1a] shadow-xl">
        <p className="mb-1 flex items-center justify-between text-xs font-black tracking-wide">
          CONTRATO DE SPONSOREO
          {brand && shown >= lines.length ? <span className="rounded-full bg-olympic-blue/15 px-2 py-0.5 text-[10px] font-bold tracking-normal text-olympic-blue">✏️ Tocá para editar</span> : null}
        </p>
        {!brand ? <p className="text-[#777]">Elegí una marca y la IA te arma un acuerdo equilibrado.</p> : null}
        {brand && !shown ? <p className="animate-pulse text-[#777]">La IA está redactando…</p> : null}
        {lines.slice(0, shown).map(([b, t]) => (
          <motion.p
            key={b}
            className="mt-1 rounded px-0.5 outline-none focus:bg-olympic-blue/10 focus:ring-1 focus:ring-olympic-blue"
            contentEditable={shown >= lines.length}
            suppressContentEditableWarning
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <strong>{b}</strong> {t}
          </motion.p>
        ))}
      </div>
      {brand && shown >= lines.length ? (
        <motion.textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={2}
          placeholder={`Tu mensaje para ${brand}, con tus palabras…`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="resize-none rounded-2xl border border-border bg-card px-3 py-2 text-xs leading-snug outline-none focus:ring-2 focus:ring-ring"
        />
      ) : null}
      {brand && shown >= lines.length ? (
        <motion.button
          type="button"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => setSent(true)}
          className={cn('rounded-full py-2.5 text-sm font-bold', sent ? 'bg-olympic-green/20 text-olympic-green' : 'bg-gradient-to-r from-olympic-blue to-olympic-green text-olympic-white')}
        >
          {sent ? `Enviado ✓ ${brand} lo ve en el chat` : `Enviar a ${brand}`}
        </motion.button>
      ) : null}
    </div>
  )
}

type Tile = { icon: LucideIcon; title: string; text: string; tone: string }

const places: Record<Role, Tile[]> = {
  deportista: [
    { icon: Trophy, title: 'Desafíos', text: 'Postulate a los que lanzan las marcas, en Sponsors.', tone: 'bg-olympic-yellow text-olympic-black' },
    { icon: Medal, title: 'Tu vitrina', text: 'Medallas y marcas que te hacen brillar.', tone: 'bg-olympic-green text-olympic-white' },
    { icon: MessageCircle, title: 'Mensajes', text: 'Chats y propuestas de tus sponsors.', tone: 'bg-olympic-blue text-olympic-white' },
    { icon: UserRound, title: 'Tu perfil', text: 'Lo que ven las marcas de vos. Con el + publicás.', tone: 'bg-olympic-red text-olympic-white' },
  ],
  empresa: [
    { icon: Target, title: 'Desafíos', text: 'Lanzá retos con premio y fecha límite, desde tu perfil.', tone: 'bg-olympic-yellow text-olympic-black' },
    { icon: ShoppingBag, title: 'Tienda', text: 'Tus productos, a la vista de los atletas.', tone: 'bg-olympic-green text-olympic-white' },
    { icon: MessageCircle, title: 'Mensajes', text: 'Chats, propuestas y acuerdos.', tone: 'bg-olympic-blue text-olympic-white' },
    { icon: Search, title: 'Scout con IA', text: 'En tu perfil, cuando quieras.', tone: 'bg-olympic-red text-olympic-white' },
  ],
  evento: [
    { icon: CalendarDays, title: 'Tu evento', text: 'Fecha, sede y requisitos, en tu perfil.', tone: 'bg-olympic-yellow text-olympic-black' },
    { icon: Users, title: 'Deportistas', text: 'Invitalos desde Inicio y mirá quién confirma.', tone: 'bg-olympic-green text-olympic-white' },
    { icon: Tag, title: 'Marcas', text: 'Proponé contratos de sponsoreo.', tone: 'bg-olympic-blue text-olympic-white' },
    { icon: MessageCircle, title: 'Mensajes', text: 'Coordiná todo por chat.', tone: 'bg-olympic-red text-olympic-white' },
  ],
}

/** Where everything lives: tiles that flip in one after the other. */
function PlacesGrid({ role }: { role: Role }) {
  return (
    <div className="grid w-full max-w-sm grid-cols-2 gap-3 [perspective:800px]">
      {places[role].map((t, i) => (
        <motion.div
          key={t.title}
          className="flex flex-col items-start gap-2 rounded-2xl bg-secondary p-3 text-left"
          initial={{ rotateX: -90, opacity: 0 }}
          animate={{ rotateX: 0, opacity: 1 }}
          transition={{ ...pop, delay: 0.1 + i * 0.12 }}
        >
          <span className={cn('flex size-9 items-center justify-center rounded-xl', t.tone)}>
            <t.icon className="size-5" />
          </span>
          <span className="text-sm font-bold">{t.title}</span>
          <span className="text-xs leading-snug text-muted-foreground">{t.text}</span>
        </motion.div>
      ))}
    </div>
  )
}

/** Three things this role gets out of BoostSport, popping in under the welcome. */
function WelcomeChips({ role }: { role: Role }) {
  return (
    <motion.div className="flex flex-wrap justify-center gap-1.5" initial="hidden" animate="show" variants={{ show: { transition: { delayChildren: 1.9, staggerChildren: 0.12 } } }}>
        {chips[role].map((c) => (
          <motion.span key={c} variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } }} className="rounded-full bg-secondary px-3 py-1.5 text-xs font-bold">
            {c}
          </motion.span>
        ))}
    </motion.div>
  )
}

type Step = { id: string; title: string; body: string; demo: React.ReactNode; extra?: React.ReactNode }

/** What each role comes to BoostSport for, in one line. */
const mission: Record<Role, string> = {
  deportista: 'Te tendemos el puente hacia tu sponsor: vos sos su vitrina y ellos, tu impulso para llegar más lejos.',
  empresa: 'Encontrá a los mejores atletas de cada deporte y disciplina para darle la mejor cara a tu marca.',
  evento: 'Las mejores marcas y los mejores atletas, en un mismo lugar, para que tu evento crezca.',
}

const chips: Record<Role, string[]> = {
  deportista: ['🤝 Conseguí sponsor', '👀 Ganá visibilidad', '🏆 Postulate a desafíos'],
  empresa: ['✨ Atletas con IA', '🎯 Lanzá desafíos', '📩 Mandá propuestas'],
  evento: ['🏃 Sumá atletas', '📝 Contratos con IA', '💬 Todo en un chat'],
}

function stepsFor(role: Role, name: string): Step[] {
  const welcome: Step = { id: 'welcome', title: `¡Bienvenid@, ${name}!`, body: mission[role], demo: <LightRings />, extra: <WelcomeChips role={role} /> }
  const places: Step = { id: 'places', title: '¡Listo, ya sabés todo!', body: 'Esto es lo que vas a usar todos los días.', demo: <PlacesGrid role={role} /> }
  if (role === 'empresa')
    return [
      welcome,
      { id: 'scout', title: 'Tus atletas, con IA', body: 'Contale qué buscás y la IA te ordena a los que mejor encajan, con el porqué. Tocá Contactar y se abre el chat para armar tu oferta.', demo: <ScoutPractice /> },
      { id: 'match', title: 'Match y propuesta', body: 'Deslizá a la derecha a quien te interesa. Si hay match, le mandás tu propuesta ahí mismo.', demo: <MatchPractice role="empresa" /> },
      places,
    ]
  if (role === 'evento')
    return [
      welcome,
      { id: 'invite', title: 'Sumá deportistas', body: 'Invitá a los atletas que querés en tu evento y mirá en vivo quién confirma.', demo: <InvitePractice /> },
      { id: 'contract', title: 'Conseguí sponsors', body: 'La IA te arma un borrador justo para las dos partes. Lo cambiás como quieras, le sumás tu propio mensaje y lo mandás. Después siguen la charla en el chat.', demo: <ContractPractice eventName={name} /> },
      places,
    ]
  return [
    welcome,
    {
      id: 'gestures',
      title: 'Probalo vos',
      body: 'Así se usa el Inicio. Deslizá para pasar, doble toque para el me gusta, y doble toque sostenido para dar tu apoyo, que vale más.',
      demo: <GesturePractice />,
    },
    { id: 'match', title: 'Hacé match', body: 'En Match aparecen marcas que buscan a alguien como vos. Arrastrá a la derecha si te interesa; si te eligen también, se abre el chat con su propuesta.', demo: <MatchPractice role="deportista" /> },
    places,
  ]
}

/** First-run walkthrough: four short, playable steps adapted to each role. */
export function Tutorial({ role, name, onDone }: { role: Role; name: string; onDone: () => void }) {
  const steps = stepsFor(role, name)
  const [[index, dir], setPage] = useState<[number, number]>([0, 1])
  const touch = useRef<number | null>(null)
  const step = steps[index]
  const last = index === steps.length - 1

  const go = (delta: number) => setPage(([i]) => [Math.max(0, Math.min(steps.length - 1, i + delta)), delta])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1)
      else if (e.key === 'ArrowLeft') go(-1)
      else if (e.key === 'Escape') onDone()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <MotionConfig reducedMotion="user">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Cómo usar BoostSport"
        className="fixed inset-0 z-[80] flex flex-col bg-background animate-in fade-in duration-300 motion-reduce:animate-none"
        onTouchStart={(e) => (touch.current = (e.target as Element).closest('[data-no-swipe]') ? null : e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touch.current === null) return
          const dx = e.changedTouches[0].clientX - touch.current
          touch.current = null
          if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1)
        }}
      >
        <header className="flex items-center justify-between gap-3 px-4 pb-2 pt-5">
          <div className="flex flex-1 gap-1.5" aria-label={`Paso ${index + 1} de ${steps.length}`}>
            {steps.map((s, i) => (
              <button key={s.id} type="button" aria-label={`Ir al paso ${i + 1}`} onClick={() => setPage([i, i > index ? 1 : -1])} className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
                <motion.span className="block h-full bg-olympic-blue" initial={false} animate={{ width: i <= index ? '100%' : '0%' }} transition={{ duration: 0.35 }} />
              </button>
            ))}
          </div>
          {last ? null : (
            <button type="button" onClick={onDone} className="shrink-0 rounded-full border border-border px-3 py-1.5 text-sm font-semibold hover:bg-secondary">
              Saltar
            </button>
          )}
        </header>

        <AnimatePresence mode="wait" custom={dir} initial={false}>
          <motion.div
            key={step.id}
            custom={dir}
            variants={{ enter: (d: number) => ({ x: d * 60, opacity: 0 }), center: { x: 0, opacity: 1 }, exit: (d: number) => ({ x: d * -60, opacity: 0 }) }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="flex min-h-0 flex-1 flex-col items-center justify-center gap-7 overflow-y-auto px-6 text-center"
          >
            <div className="relative flex min-h-60 items-center justify-center">{step.demo}</div>
            <div className="flex max-w-md flex-col gap-3">
              <h2 className="font-display text-3xl font-semibold leading-tight" aria-label={step.id === 'welcome' ? `¡Te damos la bienvenida, ${name}!` : undefined}>
                {step.title}
              </h2>
              <p
                className={cn(
                  'text-pretty text-[15px] leading-relaxed',
                  step.id === 'welcome' ? 'rounded-2xl border border-olympic-blue/40 bg-olympic-blue/10 px-4 py-3 font-semibold text-foreground' : 'text-muted-foreground',
                )}
              >
                {step.body}
              </p>
              {step.extra}
            </div>
          </motion.div>
        </AnimatePresence>

        <footer className="flex items-center gap-3 px-4 pb-8 pt-4 md:justify-center">
          {index > 0 ? (
            <button type="button" onClick={() => go(-1)} aria-label="Paso anterior" className="flex size-12 shrink-0 items-center justify-center rounded-full bg-secondary">
              <ArrowLeft className="size-5" />
            </button>
          ) : null}
          <motion.button
            type="button"
            onClick={() => (last ? onDone() : go(1))}
            whileTap={{ scale: 0.96 }}
            className="flex flex-1 items-center justify-center gap-2 rounded-full bg-olympic-blue px-6 py-3.5 font-bold text-olympic-white md:max-w-sm"
          >
            {last ? (
              <>
                ¡A jugar! <Hand className="size-5" />
              </>
            ) : index === 0 ? (
              <>
                Empecemos <ArrowRight className="size-5" />
              </>
            ) : (
              <>
                Siguiente <ArrowRight className="size-5" />
              </>
            )}
          </motion.button>
        </footer>
      </div>
    </MotionConfig>
  )
}

/** Lets other screens (Ayuda) open the tutorial again. */
export const OPEN_TUTORIAL_EVENT = 'boostsport:open-tutorial'
