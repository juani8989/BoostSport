'use client'

import { useEffect, useState } from 'react'
import useSWR from 'swr'
import { ArrowRight, Award, BadgeCheck, Clock, Download, ExternalLink, Flag, Megaphone, MoonStar, PenLine, Sparkles, TrendingUp } from 'lucide-react'
import {
  adminAnnounce,
  adminExportCsv,
  adminNudgeOffers,
  adminRemindIncomplete,
  adminResolveReport,
  adminSetHighPerformance,
  adminWinBack,
  type Segment,
} from '@/app/actions/admin-insights'
import { Avatar, Button, RoleBadge, Section, formatDate, useAdminFeedback } from '@/components/admin/admin-ui'
import { RingsLoader } from '@/components/app/rings-loader'
import { load } from '@/lib/load'
import { cn } from '@/lib/utils'

export type AdminTab = 'hoy' | 'comunidad' | 'revisar' | 'metricas' | 'mas'

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

function Loading() {
  return (
    <div className="flex min-h-[40dvh] items-center justify-center">
      <RingsLoader label="Cargando" className="w-20" />
    </div>
  )
}

// Cards the admin already acted on stay hidden for a few days, so the same reminder isn't sent every morning.
const HIDE_DAYS = 3
function useDismissed() {
  const [hidden, setHidden] = useState<Record<string, number>>({})
  useEffect(() => {
    try {
      setHidden(JSON.parse(localStorage.getItem('admin:dismissed') ?? '{}'))
    } catch {}
  }, [])
  const isHidden = (key: string) => (hidden[key] ?? 0) > Date.now() - HIDE_DAYS * 86_400_000
  const hide = (key: string) =>
    setHidden((h) => {
      const next = { ...h, [key]: Date.now() }
      localStorage.setItem('admin:dismissed', JSON.stringify(next))
      return next
    })
  return { isHidden, hide }
}

function TodoCard({ icon: Icon, tone, title, children, actions }: { icon: typeof Flag; tone: string; title: string; children?: React.ReactNode; actions: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 animate-in fade-in">
      <div className="flex gap-3">
        <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-xl', tone)}>
          <Icon className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{title}</p>
          {children ? <div className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{children}</div> : null}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">{actions}</div>
    </div>
  )
}

const names = (list: string[]) => (list.length <= 3 ? list.join(', ') : `${list.slice(0, 3).join(', ')} y ${list.length - 3} más`)

/** "Hoy": what happened yesterday and what's waiting for the admin, each with its one-tap action. */
export function TodayView({ onGo }: { onGo: (tab: AdminTab, sub?: string) => void }) {
  const { data, mutate } = useSWR('admin:today', () => load('getAdminToday'))
  const { confirm, toast } = useAdminFeedback()
  const { isHidden, hide } = useDismissed()
  const [busy, setBusy] = useState<string | null>(null)
  if (!data) return <Loading />

  const { yesterday: y, todo } = data
  const diff = y.signups - y.dayBefore
  const candidates = todo.candidates.filter((c) => !isHidden(`seal:${c.id}`))
  const showIncomplete = todo.incomplete.length > 0 && !isHidden('incomplete')
  const showOffers = todo.staleOffers.length > 0 && !isHidden('offers')
  const pendingCount = (todo.selfies.length ? 1 : 0) + (todo.reports ? 1 : 0) + (showIncomplete ? 1 : 0) + candidates.length + (showOffers ? 1 : 0)

  async function run(key: string, action: () => Promise<{ ok: true; sent: number; failed: number } | { ok: false; error: string }>, done: (sent: number) => string) {
    setBusy(key)
    const res = await action()
    setBusy(null)
    if (!res.ok) return toast(res.error, 'error')
    hide(key)
    toast(res.failed ? `${done(res.sent)} (${res.failed} no salieron)` : done(res.sent), res.sent ? 'ok' : 'error')
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-2xl border border-olympic-blue/30 bg-gradient-to-br from-olympic-blue/15 to-card p-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-muted-foreground">Ayer en BoostSport</p>
        <div className="mt-2 flex items-end gap-3">
          <p className="font-display text-5xl font-semibold tabular-nums">+{y.signups}</p>
          <p className="pb-1.5 text-sm text-muted-foreground">
            {y.signups === 1 ? 'persona nueva' : 'personas nuevas'}
            {diff ? <span className={cn('ml-2 font-bold', diff > 0 ? 'text-olympic-green' : 'text-olympic-red')}>{diff > 0 ? `▲ ${diff}` : `▼ ${-diff}`} vs. el día anterior</span> : null}
          </p>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {[
            [y.matches, y.matches === 1 ? 'match' : 'matches'],
            [y.offers, y.offers === 1 ? 'propuesta' : 'propuestas'],
            [y.active, 'entraron'],
          ].map(([n, label]) => (
            <div key={label} className="rounded-xl bg-background/40 p-3">
              <p className="font-display text-2xl font-semibold tabular-nums">{n}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-baseline justify-between px-1">
        <h2 className="text-xs font-bold uppercase tracking-[0.15em] text-muted-foreground">Para hacer hoy</h2>
        <span className="text-xs font-semibold text-muted-foreground">{pendingCount ? plural(pendingCount, 'pendiente', 'pendientes') : 'al día'}</span>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {todo.selfies.length ? (
          <TodoCard icon={BadgeCheck} tone="bg-olympic-blue/15 text-olympic-blue" title={plural(todo.selfies.length, 'selfie para revisar', 'selfies para revisar')} actions={<Button variant="primary" size="sm" onClick={() => onGo('revisar', 'selfies')}>Revisar <ArrowRight className="size-3.5" /></Button>}>
            {names(todo.selfies)}
          </TodoCard>
        ) : null}

        {todo.reports ? (
          <TodoCard icon={Flag} tone="bg-olympic-red/15 text-olympic-red" title={plural(todo.reports, 'denuncia sin revisar', 'denuncias sin revisar')} actions={<Button variant="primary" size="sm" onClick={() => onGo('revisar', 'denuncias')}>Ver denuncias <ArrowRight className="size-3.5" /></Button>}>
            {plural(todo.reportedTimes, 'persona marcó contenido', 'personas marcaron contenido')} para que lo mires.
          </TodoCard>
        ) : null}

        {showIncomplete ? (
          <TodoCard
            icon={PenLine}
            tone="bg-olympic-yellow/15 text-olympic-yellow"
            title={plural(todo.incomplete.length, 'perfil a medio hacer', 'perfiles a medio hacer')}
            actions={
              <>
                <Button
                  variant="primary"
                  size="sm"
                  pending={busy === 'incomplete'}
                  onClick={() =>
                    confirm({
                      title: 'Mandar recordatorio',
                      body: `Le mandamos un mail a ${plural(todo.incomplete.length, 'persona', 'personas')} con lo que le falta completar del perfil.`,
                      confirmLabel: 'Mandar',
                      onConfirm: () => run('incomplete', adminRemindIncomplete, (n) => `Le mandamos el recordatorio a ${plural(n, 'persona', 'personas')}`),
                    })
                  }
                >
                  Recordarles {todo.incomplete.length === 1 ? '' : `a los ${todo.incomplete.length}`}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => hide('incomplete')}>Ahora no</Button>
              </>
            }
          >
            Se registraron hace más de 3 días y tienen el perfil por debajo del 80%: {names(todo.incomplete.map((p) => p.name))}.
          </TodoCard>
        ) : null}

        {candidates.map((c) => (
          <TodoCard
            key={c.id}
            icon={Award}
            tone="bg-olympic-green/15 text-olympic-green"
            title={`Candidato al sello Alto rendimiento: ${c.name}`}
            actions={
              <>
                <Button
                  variant="primary"
                  size="sm"
                  pending={busy === `seal:${c.id}`}
                  onClick={async () => {
                    setBusy(`seal:${c.id}`)
                    const res = await adminSetHighPerformance(c.id, true)
                    setBusy(null)
                    if (!res.ok) return toast(res.error, 'error')
                    toast(`${c.name} ya tiene el sello de alto rendimiento`)
                    mutate()
                  }}
                >
                  Dar el sello
                </Button>
                <Button size="sm" variant="ghost" onClick={() => hide(`seal:${c.id}`)}>Ahora no</Button>
              </>
            }
          >
            {[c.detail, c.country].filter(Boolean).join(' · ')}. Aparece en:{' '}
            {c.sources.map((s, i) => (
              <span key={s.url}>
                {i ? ', ' : ''}
                <a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 font-semibold text-foreground underline underline-offset-2">
                  {s.source || 'fuente oficial'} <ExternalLink className="size-3" />
                </a>
              </span>
            ))}
          </TodoCard>
        ))}

        {showOffers ? (
          <TodoCard
            icon={Clock}
            tone="bg-secondary text-foreground"
            title={plural(todo.staleOffers.length, 'propuesta sin respuesta', 'propuestas sin respuesta')}
            actions={
              <>
                <Button
                  variant="primary"
                  size="sm"
                  pending={busy === 'offers'}
                  onClick={() =>
                    confirm({
                      title: 'Avisar a los deportistas',
                      body: 'Les mandamos un mail a los deportistas que tienen una propuesta sin contestar hace más de 5 días, para que entren a responder.',
                      confirmLabel: 'Avisarles',
                      onConfirm: () => run('offers', adminNudgeOffers, (n) => `Le avisamos a ${plural(n, 'deportista', 'deportistas')}`),
                    })
                  }
                >
                  Avisarles
                </Button>
                <Button size="sm" variant="ghost" onClick={() => hide('offers')}>Ahora no</Button>
              </>
            }
          >
            Marcas que mandaron propuesta hace más de 5 días y el deportista no contestó: {names(todo.staleOffers.map((o) => `${o.org} → ${o.athlete.name}`))}.
          </TodoCard>
        ) : null}
      </div>

      {!pendingCount ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center">
          <p className="text-3xl">🎉</p>
          <p className="mt-2 font-semibold">Todo al día</p>
          <p className="text-sm text-muted-foreground">No queda nada pendiente por ahora.</p>
        </div>
      ) : null}

      <Section title="En vivo" description="Lo último que pasó en la comunidad">
        <ul className="-my-2 divide-y divide-border">
          {data.live.map((e, i) => (
            <li key={i} className="flex gap-3 py-2.5 text-sm">
              <span
                className={cn(
                  'mt-1.5 size-2 shrink-0 rounded-full',
                  e.tone === 'green' ? 'bg-olympic-green' : e.tone === 'blue' ? 'bg-olympic-blue' : e.tone === 'yellow' ? 'bg-olympic-yellow' : 'bg-olympic-silver',
                )}
              />
              <span className="min-w-0 flex-1">{e.text}</span>
              <span className="shrink-0 text-xs text-muted-foreground">{formatDate(e.at, true)}</span>
            </li>
          ))}
          {!data.live.length ? <li className="py-6 text-center text-sm text-muted-foreground">Todavía no pasó nada.</li> : null}
        </ul>
      </Section>
    </div>
  )
}

function Bar({ value, max, className }: { value: number; max: number; className: string }) {
  return (
    <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-secondary">
      <span className={cn('block h-full rounded-full', className)} style={{ width: `${max ? Math.max(3, (value / max) * 100) : 0}%` }} />
    </span>
  )
}

/** The community at a glance: who's growing, where people are from, and who stopped coming. */
export function CommunityInsights({ onOpenUser }: { onOpenUser: (id: string) => void }) {
  const { data } = useSWR('admin:community', () => load('getAdminCommunity'))
  const { confirm, toast } = useAdminFeedback()
  const { isHidden, hide } = useDismissed()
  if (!data) return <Loading />
  const colors = ['bg-olympic-blue', 'bg-olympic-yellow', 'bg-olympic-green', 'bg-olympic-red', 'bg-olympic-silver']
  const topCountry = data.countries[0]?.n ?? 0

  return (
    <div className="grid gap-4 xl:grid-cols-3">
      <Section title="En ascenso" description="Los que más seguidores sumaron en 7 días">
        <ul className="-my-2 divide-y divide-border">
          {data.rising.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => onOpenUser(p.id)} className="flex w-full items-center gap-3 py-2.5 text-left">
                <Avatar name={p.name} image={p.image} role={p.role} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{p.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{p.detail}</span>
                </span>
                <span className="flex items-center gap-1 text-xs font-bold text-olympic-green">
                  <TrendingUp className="size-3.5" /> +{p.gained}
                </span>
              </button>
            </li>
          ))}
          {!data.rising.length ? <li className="py-6 text-center text-sm text-muted-foreground">Nadie sumó seguidores esta semana.</li> : null}
        </ul>
      </Section>

      <Section title="De dónde son" description={`${data.total} personas en la comunidad`}>
        <div className="flex flex-col gap-3">
          {data.countries.map((c, i) => (
            <div key={c.name}>
              <p className="flex justify-between text-sm">
                <span>{c.name}</span>
                <b className="tabular-nums">{c.n}</b>
              </p>
              <Bar value={c.n} max={topCountry} className={colors[i % colors.length]} />
            </div>
          ))}
          {data.sports.length ? <p className="pt-1 text-xs leading-relaxed text-muted-foreground">Deportes más fuertes: {data.sports.map((s) => `${s.name} ${s.n}`).join(' · ')}</p> : null}
        </div>
      </Section>

      <Section title="Dormidos" description="No abren la app hace más de 14 días">
        <div className="flex flex-col gap-3">
          <p className="font-display text-4xl font-semibold tabular-nums">{data.dormant.total}</p>
          <p className="text-sm text-muted-foreground">
            {plural(data.dormant.athletes, 'deportista', 'deportistas')} y {plural(data.dormant.orgs, 'sponsor o institución', 'sponsors o instituciones')}.
          </p>
          <div className="flex -space-x-2">
            {data.dormant.people.map((p) => (
              <Avatar key={p.id} name={p.name} image={p.image} role={p.role} className="ring-2 ring-card" />
            ))}
          </div>
          {data.dormant.total && !isHidden('winback') ? (
            <Button
              variant="primary"
              size="sm"
              className="w-fit"
              onClick={() =>
                confirm({
                  title: 'Mandar un “te extrañamos”',
                  body: `Le mandamos un mail a ${plural(data.dormant.total, 'persona', 'personas')} invitándolas a volver a ver qué hay de nuevo.`,
                  confirmLabel: 'Mandar',
                  onConfirm: async () => {
                    const res = await adminWinBack()
                    if (!res.ok) return toast(res.error, 'error')
                    hide('winback')
                    toast(`Le escribimos a ${plural(res.sent, 'persona', 'personas')}`)
                  },
                })
              }
            >
              <MoonStar className="size-3.5" /> Mandarles un “te extrañamos”
            </Button>
          ) : data.dormant.total ? (
            <p className="text-xs text-muted-foreground">Ya les escribiste hace poco.</p>
          ) : null}
        </div>
      </Section>
    </div>
  )
}

/** Reported content waiting for a decision. */
export function ReportsList() {
  const { data, mutate } = useSWR('admin:reports', () => load('getAdminReports'))
  const { confirm, toast } = useAdminFeedback()
  const [busy, setBusy] = useState<string | null>(null)
  if (!data) return <Loading />

  async function resolve(targetId: string, action: 'borrar' | 'dejar' | 'avisar', done: string) {
    setBusy(`${targetId}:${action}`)
    const res = await adminResolveReport(targetId, action)
    setBusy(null)
    if (!res.ok) return toast(res.error, 'error')
    toast(done)
    mutate()
  }

  if (!data.length) {
    return (
      <div className="rounded-2xl border border-border bg-card p-8 text-center">
        <p className="text-3xl">🧹</p>
        <p className="mt-2 font-semibold">No hay denuncias sin revisar</p>
        <p className="text-sm text-muted-foreground">Cuando alguien denuncie una publicación, aparece acá para que decidas qué hacer.</p>
      </div>
    )
  }

  return (
    <div className="grid gap-3 lg:grid-cols-2">
      {data.map((r) => (
        <div key={r.targetId} className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center gap-3">
            {r.author ? <Avatar name={r.author.name} image={r.author.image} role={r.author.role} /> : null}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{r.author?.name ?? (r.kind === 'perfil' ? 'Un perfil' : 'Contenido de ejemplo')}</p>
              <p className="text-xs text-muted-foreground">{r.postedAt ? `Publicó el ${formatDate(r.postedAt, true)}` : r.targetId}</p>
            </div>
            <span className={cn('rounded-full px-2 py-0.5 text-xs font-bold', r.count > 1 ? 'bg-olympic-red/15 text-olympic-red' : 'bg-olympic-yellow/15 text-olympic-yellow')}>{plural(r.count, 'denuncia', 'denuncias')}</span>
          </div>
          {r.body || r.mediaUrl ? (
            <div className="mt-3 rounded-xl bg-secondary/60 p-3 text-sm leading-relaxed">
              {r.body}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {r.mediaUrl ? <img src={r.mediaUrl} alt="" className="mt-2 max-h-48 rounded-lg object-cover" /> : null}
            </div>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {r.reasons.map((x) => (
              <span key={x.reason} className="rounded-md bg-secondary px-2 py-0.5 text-xs font-semibold">
                {x.reason} ×{x.n}
              </span>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {r.kind === 'post' ? (
              <>
                <Button
                  variant="danger"
                  size="sm"
                  pending={busy === `${r.targetId}:borrar`}
                  onClick={() =>
                    confirm({
                      title: 'Borrar la publicación',
                      body: 'Se borra para siempre, con sus comentarios. Le avisamos al autor por mail, con buena onda.',
                      confirmLabel: 'Borrar',
                      danger: true,
                      onConfirm: () => resolve(r.targetId, 'borrar', 'Publicación borrada. Le avisamos al autor.'),
                    })
                  }
                >
                  Borrar
                </Button>
                <Button size="sm" pending={busy === `${r.targetId}:avisar`} onClick={() => resolve(r.targetId, 'avisar', 'La dejamos y le mandamos un aviso al autor.')}>
                  Dejarla y avisarle
                </Button>
              </>
            ) : null}
            <Button size="sm" variant="ghost" pending={busy === `${r.targetId}:dejar`} onClick={() => resolve(r.targetId, 'dejar', 'Listo, la dejamos como está.')}>
              Está bien, dejarla
            </Button>
          </div>
        </div>
      ))}
    </div>
  )
}

/** The athlete funnel, the marketplace and the growth numbers. */
export function MetricsView() {
  const [range, setRange] = useState(30)
  const { data } = useSWR(`admin:metrics:${range}`, () => load('getAdminMetrics', range), { keepPreviousData: true })

  const chips = (
    <div className="flex gap-2">
      {[
        [7, '7 días'],
        [30, '30 días'],
        [0, 'Desde el inicio'],
      ].map(([v, label]) => (
        <button key={v} type="button" onClick={() => setRange(v as number)} className={cn('rounded-full border px-3 py-1.5 text-xs font-semibold', range === v ? 'border-foreground bg-foreground text-background' : 'border-border bg-card text-muted-foreground')}>
          {label}
        </button>
      ))}
    </div>
  )
  if (!data) return <div className="flex flex-col gap-4">{chips}<Loading /></div>

  const top = data.funnel[0]?.n ?? 0
  // The step where the most athletes drop, to say where to push.
  let worst = -1
  let worstLoss = 0
  data.funnel.forEach((s, i) => {
    if (!i) return
    const loss = data.funnel[i - 1].n - s.n
    if (loss > worstLoss) {
      worstLoss = loss
      worst = i
    }
  })
  const peak = Math.max(1, ...data.signups.map((s) => s.count))
  const pct = (n: number) => (top ? Math.round((n / top) * 100) : 0)

  return (
    <div className="flex flex-col gap-4">
      {chips}
      <div className="grid gap-4 xl:grid-cols-2">
        <Section title="Dónde se cae la gente" description="El camino de los deportistas, desde que se registran hasta cerrar un acuerdo">
          <div className="flex flex-col divide-y divide-border">
            {data.funnel.map((s, i) => (
              <div key={s.label} className="py-2.5">
                <p className="flex justify-between text-sm">
                  <span>{s.label}</span>
                  <b className="tabular-nums">
                    {s.n}
                    {i ? <span className="font-normal text-muted-foreground"> · {pct(s.n)}%</span> : null}
                  </b>
                </p>
                <Bar value={s.n} max={top} className={i >= 5 ? 'bg-olympic-yellow' : i === 4 ? 'bg-olympic-green' : 'bg-olympic-blue'} />
                {i === worst ? <p className="mt-1.5 text-xs font-semibold text-olympic-yellow">⚠️ Acá se frena más gente: {plural(worstLoss, 'deportista', 'deportistas')}</p> : null}
              </div>
            ))}
          </div>
        </Section>

        <div className="flex flex-col gap-4">
          <Section title="El mercado" description="Matches y propuestas entre marcas y deportistas">
            <div className="grid grid-cols-3 gap-2">
              {[
                [data.market.matches, 'matches'],
                [data.market.offers, 'propuestas'],
                [data.market.accepted, 'acuerdos'],
              ].map(([n, label]) => (
                <div key={label} className="rounded-xl bg-secondary/60 p-3">
                  <p className="font-display text-2xl font-semibold tabular-nums">{n}</p>
                  <p className="text-xs text-muted-foreground">{label}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              {plural(data.market.pending, 'propuesta esperando respuesta', 'propuestas esperando respuesta')} · {plural(data.market.rejected, 'rechazada', 'rechazadas')}
            </p>
            {data.market.deals.length ? (
              <ul className="mt-3 divide-y divide-border">
                {data.market.deals.map((d, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <span className="min-w-0 truncate">
                      <b>{d.org}</b> → {d.athlete}
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground">{d.amount || d.type}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </Section>

          <Section title="Vuelven a entrar" description="De los que se registraron, cuántos volvieron después del primer día">
            <p className="font-display text-4xl font-semibold tabular-nums">{data.returning.cohort ? `${Math.round((data.returning.returned / data.returning.cohort) * 100)}%` : '—'}</p>
            <p className="text-sm text-muted-foreground">
              {data.returning.returned} de {data.returning.cohort}
            </p>
          </Section>
        </div>
      </div>

      <Section title="Registros por día" description={range === 7 ? 'Últimos 7 días' : 'Últimos 30 días'}>
        <div className="flex h-36 items-end gap-1" role="img" aria-label="Gráfico de registros por día">
          {data.signups.map((s) => (
            <div key={s.day} title={`${formatDate(`${s.day}T12:00:00`)}: ${s.count}`} className="flex h-full flex-1 flex-col justify-end">
              <span className={cn('w-full rounded-t', s.count ? 'bg-olympic-blue' : 'bg-secondary')} style={{ height: `${Math.max(4, (s.count / peak) * 100)}%` }} />
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-[10px] text-muted-foreground">
          <span>{data.signups[0] ? formatDate(`${data.signups[0].day}T12:00:00`) : ''}</span>
          <span>Hoy</span>
        </div>
      </Section>
    </div>
  )
}

const segments: { id: Segment; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'deportista', label: 'Deportistas' },
  { id: 'empresa', label: 'Sponsors' },
  { id: 'evento', label: 'Instituciones' },
]

function Announce() {
  const [segment, setSegment] = useState<Segment>('todos')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const { data: audience } = useSWR(`admin:audience:${segment}`, () => load('getAnnounceAudience', segment))
  const { confirm, toast } = useAdminFeedback()
  const label = segments.find((s) => s.id === segment)!.label.toLowerCase()

  return (
    <Section title="Avisarle a la comunidad" description="Un mail del equipo de BoostSport a todo un grupo">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          {segments.map((s) => (
            <button key={s.id} type="button" onClick={() => setSegment(s.id)} className={cn('rounded-full border px-3 py-1.5 text-xs font-semibold', segment === s.id ? 'border-foreground bg-foreground text-background' : 'border-border text-muted-foreground')}>
              {s.label}
            </button>
          ))}
        </div>
        <input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={120} placeholder="Asunto, por ejemplo: ¡Novedades en BoostSport!" className="h-10 rounded-lg border border-border bg-background px-3 text-base sm:text-sm" />
        <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={3000} rows={5} placeholder="Escribí el mensaje. Dejá una línea en blanco para separar párrafos." className="resize-none rounded-lg border border-border bg-background p-3 text-base leading-relaxed sm:text-sm" />
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">{audience === undefined ? '…' : `Le llega por mail a ${plural(audience, 'persona', 'personas')}`}</p>
          <Button
            variant="primary"
            size="sm"
            disabled={subject.trim().length < 3 || body.trim().length < 10 || !audience}
            onClick={() =>
              confirm({
                title: 'Mandar el anuncio',
                body: `Se manda “${subject.trim()}” por mail a ${plural(audience ?? 0, 'persona', 'personas')} (${label}). Una vez enviado no se puede deshacer.`,
                confirmLabel: 'Mandar',
                onConfirm: async () => {
                  const res = await adminAnnounce({ segment, subject, body })
                  if (!res.ok) return toast(res.error, 'error')
                  toast(res.failed ? `Enviado a ${res.sent}; ${res.failed} no salieron` : `Anuncio enviado a ${plural(res.sent, 'persona', 'personas')}`)
                  setSubject('')
                  setBody('')
                },
              })
            }
          >
            <Megaphone className="size-3.5" /> Mandar
          </Button>
        </div>
      </div>
    </Section>
  )
}

function Seals({ onOpenUser }: { onOpenUser: (id: string) => void }) {
  const { data, mutate } = useSWR('admin:seals', () => load('getAdminSeals'))
  const { toast } = useAdminFeedback()
  const set = async (id: string, on: boolean, name: string) => {
    const res = await adminSetHighPerformance(id, on)
    if (!res.ok) return toast(res.error, 'error')
    toast(on ? `${name} ya tiene el sello` : `Le sacaste el sello a ${name}`)
    mutate()
  }
  return (
    <Section title="Sellos de alto rendimiento" description="Para deportistas confirmados en fuentes olímpicas oficiales">
      {!data ? (
        <Loading />
      ) : (
        <ul className="-my-2 divide-y divide-border">
          {[...data.candidates.map((p) => ({ ...p, has: false })), ...data.withSeal.map((p) => ({ ...p, has: true }))].map((p) => (
            <li key={p.id} className="flex items-center gap-3 py-2.5">
              <button type="button" onClick={() => onOpenUser(p.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                <Avatar name={p.name} image={p.image} role={p.role} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{p.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{[p.detail, p.country].filter(Boolean).join(' · ')}</span>
                </span>
              </button>
              {p.has ? (
                <Button size="sm" variant="ghost" onClick={() => set(p.id, false, p.name)}>
                  <Award className="size-3.5 text-olympic-yellow" /> Sacar
                </Button>
              ) : (
                <Button size="sm" variant="primary" onClick={() => set(p.id, true, p.name)}>
                  Dar el sello
                </Button>
              )}
            </li>
          ))}
          {!data.candidates.length && !data.withSeal.length ? <li className="py-6 text-center text-sm text-muted-foreground">Todavía no hay candidatos ni sellos.</li> : null}
        </ul>
      )}
    </Section>
  )
}

/** "Más": announcements, seals and the Excel export. */
export function MoreView({ onOpenUser, testEmail }: { onOpenUser: (id: string) => void; testEmail: React.ReactNode }) {
  const { toast } = useAdminFeedback()
  const [exporting, setExporting] = useState(false)
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Announce />
      <Seals onOpenUser={onOpenUser} />
      <Section title="Herramientas">
        <div className="flex flex-wrap gap-2">
          <Button
            pending={exporting}
            onClick={async () => {
              setExporting(true)
              try {
                const csv = await adminExportCsv()
                const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
                const a = Object.assign(document.createElement('a'), { href: url, download: `boostsport-usuarios-${new Date().toISOString().slice(0, 10)}.csv` })
                a.click()
                URL.revokeObjectURL(url)
              } catch {
                toast('No pudimos armar la lista', 'error')
              }
              setExporting(false)
            }}
          >
            <Download className="size-3.5" /> Bajar la lista de usuarios (Excel)
          </Button>
          {testEmail}
        </div>
      </Section>
      <Section title="Ideas que vienen" description="Lo que todavía no está, para sumar más adelante">
        <ul className="flex flex-col gap-2 text-sm text-muted-foreground">
          <li className="flex gap-2"><Sparkles className="mt-0.5 size-4 shrink-0" /> Ver la app como otro usuario, solo para mirar.</li>
          <li className="flex gap-2"><Sparkles className="mt-0.5 size-4 shrink-0" /> Resumen de la semana por mail cada lunes y aviso al instante cuando hay denuncias.</li>
          <li className="flex gap-2"><Sparkles className="mt-0.5 size-4 shrink-0" /> Suspender una cuenta por unos días.</li>
        </ul>
      </Section>
    </div>
  )
}

export { RoleBadge }
