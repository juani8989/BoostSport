'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig, animate, motion, useMotionValue, useTransform } from 'motion/react'
import { ArrowLeft, ArrowRight, Bell, Bookmark, Check, ChevronsUp, Hand, HandHeart, Heart, Menu, MessageCircle, Share2, UserRound, X } from 'lucide-react'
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

const matchCards: Record<Role, MatchCard[]> = {
  deportista: [
    { name: 'Andes Sport', detail: 'Indumentaria · busca nadadores', bg: photos[0] },
    { name: 'Río Bebidas', detail: 'Hidratación · busca atletas', bg: photos[1] },
    { name: 'Pampa Bikes', detail: 'Ciclismo · producto y viajes', bg: photos[2] },
  ],
  empresa: [
    { name: 'Ana, 19', detail: 'Natación · Rosario', bg: photos[0] },
    { name: 'Bruno, 24', detail: 'Atletismo · 400 m', bg: photos[1] },
    { name: 'Caro, 22', detail: 'Ciclismo de ruta', bg: photos[2] },
  ],
  evento: [
    { name: 'Ana, 19', detail: 'Natación · encaja con tu evento', bg: photos[0] },
    { name: 'Bruno, 24', detail: 'Atletismo · 400 m', bg: photos[1] },
    { name: 'Caro, 22', detail: 'Ciclismo de ruta', bg: photos[2] },
  ],
}

const matchChat: Record<Role, [string, string]> = {
  deportista: ['¡Hola! Nos encantó tu perfil 👋', 'Propuesta: indumentaria · 6 meses'],
  empresa: ['¡Hola! Me sumo con gusto 🙌', 'Tu propuesta: embajada · 1 año'],
  evento: ['¡Gracias por la invitación! 🙌', 'Invitación: largada élite · abril'],
}

/** A Match card you can really drag (with a 3D tilt): right is "me interesa", left is "paso". */
function MatchPractice({ role }: { role: Role }) {
  const cards = matchCards[role]
  const [index, setIndex] = useState(0)
  const [matched, setMatched] = useState<MatchCard | null>(null)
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
              {matchChat[role].map((text, i) => (
                <motion.span
                  key={text}
                  className={cn('w-full rounded-2xl px-3 py-2 text-left text-[11px]', i ? 'bg-olympic-yellow/20 font-semibold' : 'bg-secondary')}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.45 + i * 0.35 }}
                >
                  {text}
                </motion.span>
              ))}
              <button type="button" onClick={() => setMatched(null)} className="mt-1 text-xs font-bold text-olympic-blue underline underline-offset-4">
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

/** Where everything lives: tiles that flip in one after the other. */
function PlacesGrid({ role }: { role: Role }) {
  const athlete = role === 'deportista'
  const tiles: { icon: LucideIcon; title: string; text: string; tone: string }[] = [
    { icon: UserRound, title: 'Tu perfil', text: athlete ? 'Foto, logros y qué necesitás. Con el + publicás.' : 'Tu logo y qué buscan. Es lo que miran los deportistas.', tone: 'bg-olympic-blue text-olympic-white' },
    { icon: MessageCircle, title: 'Mensajes', text: athlete ? 'Chats y propuestas que te llegan.' : 'Chats y propuestas que mandás.', tone: 'bg-olympic-green text-olympic-white' },
    { icon: Bell, title: 'Avisos', text: 'La campanita te cuenta todo lo nuevo.', tone: 'bg-olympic-red text-olympic-white' },
    { icon: Menu, title: 'Configuración', text: 'Tema, privacidad y este tutorial, en Ayuda.', tone: 'bg-olympic-yellow text-olympic-black' },
  ]
  return (
    <div className="grid w-full max-w-sm grid-cols-2 gap-3 [perspective:800px]">
      {tiles.map((t, i) => (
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
      <motion.p
        className="col-span-2 flex items-center justify-center gap-2 text-xs text-muted-foreground"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.7 }}
      >
        <Bookmark className="size-3.5" /> Guardá y <Share2 className="size-3.5" /> compartí desde cada publicación
      </motion.p>
    </div>
  )
}

type Step = { id: string; title: string; body: string; demo: React.ReactNode }

const intro: Record<Role, string> = {
  deportista: 'Acá las marcas y los eventos te encuentran para apoyarte. Son 4 pasos y en menos de un minuto ya estás.',
  empresa: 'Acá encontrás deportistas que pueden ser la cara de tu marca. Son 4 pasos y en menos de un minuto ya estás.',
  evento: 'Acá sumás deportistas a tu competencia y conseguís quien la apoye. Son 4 pasos y en menos de un minuto ya estás.',
}

const matchText: Record<Role, string> = {
  deportista: 'En Match aparecen marcas que buscan a alguien como vos. Arrastrá a la derecha si te interesa; si te eligen también, se abre el chat con su propuesta.',
  empresa: 'En Match aparecen deportistas que encajan con tu marca. Arrastrá a la derecha si te interesa; si te eligen también, les mandás tu propuesta por chat.',
  evento: 'En Match aparecen deportistas que encajan con tu evento. Arrastrá a la derecha para invitarlos; si aceptan, coordinan todo por chat.',
}

function stepsFor(role: Role, name: string): Step[] {
  return [
    { id: 'welcome', title: `¡Bienvenid@, ${name}!`, body: intro[role], demo: <LightRings /> },
    {
      id: 'gestures',
      title: 'Probalo vos',
      body: 'Así se usa el Inicio. Deslizá para pasar, doble toque para el me gusta, y doble toque sostenido para dar tu apoyo, que vale más.',
      demo: <GesturePractice />,
    },
    { id: 'match', title: 'Hacé match', body: matchText[role], demo: <MatchPractice role={role} /> },
    { id: 'places', title: '¡Listo, ya sabés todo!', body: 'Esto es lo que vas a usar todos los días.', demo: <PlacesGrid role={role} /> },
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
              <p className="text-pretty text-[15px] leading-relaxed text-muted-foreground">{step.body}</p>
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
