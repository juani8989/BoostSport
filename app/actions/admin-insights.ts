'use server'

import { desc, eq, gte, inArray, max, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { follows, identityReviews, matches, messages, posts, profiles, reportResolutions, reports, session, user } from '@/lib/db/schema'
import { ADMIN_ROLE, requireAdmin } from '@/lib/admin'
import { profileDisplayName, profileImage } from '@/lib/admin-profiles'
import { completenessOf, profileChecklist } from '@/lib/profile-checklist'
import { describeParties } from '@/lib/viewer'
import { sendEmail } from '@/lib/email'
import { adminNoticeMessage } from '@/lib/emails/admin-notice'
import { siteUrl } from '@/lib/site-url'
import { adminDeletePost, adminRemindProfile } from '@/app/actions/admin'
import type { OfferMeta } from '@/app/actions/match'
import type { AthleteProfile, OrgProfile, Role } from '@/lib/profile-types'

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string }

const DAY = 86_400_000
// Days are Argentine days (UTC-3, no daylight saving), like the rest of the admin.
const AR_OFFSET = 3 * 3_600_000
const startOfArDay = (t: number) => Math.floor((t - AR_OFFSET) / DAY) * DAY + AR_OFFSET
const userIdOf = (key: string) => (key.startsWith('user:') ? key.slice(5) : null)

export type Person = { id: string; name: string; role: Role | null; image?: string; detail: string }

/**
 * Everything the insight screens read, in one go.
 * shortcut: loads every user and offer into memory, fine for the beta's few hundred users; move the counts to SQL past ~10k.
 */
async function snapshot() {
  const [users, seen, postRows, matchRows, offerRows, identity] = await Promise.all([
    db
      .select({ id: user.id, name: user.name, email: user.email, emailVerified: user.emailVerified, createdAt: user.createdAt, role: profiles.role, data: profiles.data })
      .from(user)
      .leftJoin(profiles, eq(profiles.userId, user.id)),
    db.select({ userId: session.userId, last: max(session.updatedAt) }).from(session).groupBy(session.userId),
    db.select({ id: posts.id, userId: posts.userId, kind: posts.kind, body: posts.body, createdAt: posts.createdAt }).from(posts).orderBy(desc(posts.createdAt)),
    db.select().from(matches),
    db.select({ id: messages.id, matchId: messages.matchId, senderKey: messages.senderKey, body: messages.body, meta: messages.meta, createdAt: messages.createdAt }).from(messages).where(eq(messages.kind, 'offer')),
    db.select({ userId: identityReviews.userId, status: identityReviews.status, evidence: identityReviews.evidence, createdAt: identityReviews.createdAt }).from(identityReviews),
  ])
  const people = users
    .filter((u) => u.role !== ADMIN_ROLE)
    .map((u) => {
      const profile = (u.data as AthleteProfile | OrgProfile | null) ?? null
      return {
        ...u,
        role: (u.role as Role | null) ?? null,
        profile,
        displayName: profileDisplayName(profile, u.name),
        completeness: completenessOf(profileChecklist(profile)),
      }
    })
  const lastSeen = new Map(seen.map((s) => [s.userId, s.last?.getTime() ?? 0]))
  const byId = new Map(people.map((p) => [p.id, p]))
  const matchById = new Map(matchRows.map((m) => [m.id, m]))
  return { people, byId, lastSeen, postRows, matchRows, matchById, offerRows, identity }
}

type Snap = Awaited<ReturnType<typeof snapshot>>

function personOf(p: Snap['people'][number]): Person {
  const isAthlete = p.profile?.kind === 'deportista'
  return {
    id: p.id,
    name: p.displayName,
    role: p.role,
    image: profileImage(p.profile),
    detail: p.profile ? (isAthlete ? (p.profile as AthleteProfile).discipline : (p.profile as OrgProfile).category) : 'Sin perfil',
  }
}

/** Offers that wait on an athlete's answer: sent by the brand, still pending, older than `days`. */
function staleOffers(s: Snap, days: number) {
  const cutoff = Date.now() - days * DAY
  const out: { athlete: Person; org: string }[] = []
  for (const o of s.offerRows) {
    const meta = o.meta as OfferMeta | null
    const m = s.matchById.get(o.matchId)
    if (!m || meta?.status !== 'pendiente' || o.createdAt.getTime() > cutoff || o.senderKey === m.athleteKey) continue
    const athlete = s.byId.get(userIdOf(m.athleteKey) ?? '')
    if (athlete) out.push({ athlete: personOf(athlete), org: o.body.replace(/^.*? de /, '') })
  }
  return out
}

function incompletePeople(s: Snap) {
  const cutoff = Date.now() - 3 * DAY
  return s.people.filter((p) => p.profile && p.completeness < 80 && p.createdAt.getTime() < cutoff)
}

function candidates(s: Snap) {
  return s.identity
    .map((r) => {
      const p = s.byId.get(r.userId)
      const official = ((r.evidence as { official?: { source: string; url: string }[] } | null)?.official ?? []).filter((o) => o?.url)
      if (!p || p.profile?.kind !== 'deportista' || p.profile.highPerformance || !official.length || r.status === 'rechazada') return null
      return { ...personOf(p), country: p.profile.country, sources: official }
    })
    .filter((c): c is NonNullable<typeof c> => !!c)
}

function dormantPeople(s: Snap) {
  const cutoff = Date.now() - 14 * DAY
  return s.people.filter((p) => p.emailVerified && p.createdAt.getTime() < cutoff && (s.lastSeen.get(p.id) ?? 0) < cutoff)
}

async function openReportTargets() {
  const [rows, resolutions] = await Promise.all([db.select().from(reports).orderBy(desc(reports.createdAt)), db.select().from(reportResolutions)])
  const resolvedAt = new Map(resolutions.map((r) => [r.targetId, r.resolvedAt.getTime()]))
  const groups = new Map<string, { targetId: string; reasons: Record<string, number>; count: number; last: number }>()
  for (const r of rows) {
    if (r.createdAt.getTime() <= (resolvedAt.get(r.targetId) ?? 0)) continue
    const g = groups.get(r.targetId) ?? { targetId: r.targetId, reasons: {}, count: 0, last: 0 }
    g.reasons[r.reason] = (g.reasons[r.reason] ?? 0) + 1
    g.count++
    g.last = Math.max(g.last, r.createdAt.getTime())
    groups.set(r.targetId, g)
  }
  return [...groups.values()].sort((a, b) => b.count - a.count || b.last - a.last)
}

export type AdminToday = Awaited<ReturnType<typeof getAdminToday>>

export async function getAdminToday() {
  await requireAdmin()
  const [s, openReports] = await Promise.all([snapshot(), openReportTargets()])
  const today = startOfArDay(Date.now())
  const yesterday = today - DAY
  const inDay = (d: Date, from: number) => d.getTime() >= from && d.getTime() < from + DAY

  const pending = s.identity.filter((r) => r.status === 'pendiente' && s.byId.has(r.userId))
  const incomplete = incompletePeople(s)
  const stale = staleOffers(s, 5)

  // What happened lately, newest first, from every table that says something about the community.
  const parties = await describeParties([...new Set(s.matchRows.flatMap((m) => [m.athleteKey, m.orgKey]))])
  const nameOfKey = (key: string) => parties.get(key)?.name ?? s.byId.get(userIdOf(key) ?? '')?.displayName ?? 'Alguien'
  const live = [
    ...s.people.map((p) => ({ at: p.createdAt, tone: 'yellow', text: `${p.displayName} se registró${p.role ? ` como ${p.role === 'deportista' ? 'deportista' : p.role === 'empresa' ? 'sponsor' : 'institución'}` : ''}` })),
    ...s.postRows.slice(0, 20).map((p) => ({ at: p.createdAt, tone: 'silver', text: `${s.byId.get(p.userId)?.displayName ?? 'Alguien'} publicó algo nuevo` })),
    ...s.matchRows.map((m) => ({ at: m.createdAt, tone: 'green', text: `${nameOfKey(m.orgKey)} y ${nameOfKey(m.athleteKey)} hicieron match` })),
    ...s.offerRows.map((o) => {
      const m = s.matchById.get(o.matchId)
      const meta = o.meta as OfferMeta | null
      const who = m ? `${nameOfKey(m.orgKey)} → ${nameOfKey(m.athleteKey)}` : ''
      return { at: o.createdAt, tone: meta?.status === 'aceptada' ? 'green' : 'blue', text: `${meta?.status === 'aceptada' ? 'Acuerdo cerrado' : 'Propuesta nueva'}${who ? `: ${who}` : ''}${meta?.amount ? ` (${meta.amount})` : ''}` }
    }),
    ...s.identity.filter((r) => s.byId.has(r.userId)).map((r) => ({ at: r.createdAt, tone: 'blue', text: `${s.byId.get(r.userId)!.displayName} mandó su selfie` })),
  ]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, 12)
    .map((e) => ({ ...e, at: e.at.toISOString() }))

  return {
    yesterday: {
      signups: s.people.filter((p) => inDay(p.createdAt, yesterday)).length,
      dayBefore: s.people.filter((p) => inDay(p.createdAt, yesterday - DAY)).length,
      matches: s.matchRows.filter((m) => inDay(m.createdAt, yesterday)).length,
      offers: s.offerRows.filter((o) => inDay(o.createdAt, yesterday)).length,
      active: s.people.filter((p) => (s.lastSeen.get(p.id) ?? 0) >= yesterday).length,
    },
    todo: {
      selfies: pending.map((r) => s.byId.get(r.userId)!.displayName),
      reports: openReports.length,
      reportedTimes: openReports.reduce((n, r) => n + r.count, 0),
      incomplete: incomplete.map(personOf),
      candidates: candidates(s),
      staleOffers: stale,
    },
    live,
  }
}

export type AdminCommunity = Awaited<ReturnType<typeof getAdminCommunity>>

export async function getAdminCommunity() {
  await requireAdmin()
  const s = await snapshot()
  const weekAgo = new Date(Date.now() - 7 * DAY)
  const gained = await db.select({ targetId: follows.targetId, n: sql<number>`count(*)`.mapWith(Number) }).from(follows).where(gte(follows.createdAt, weekAgo)).groupBy(follows.targetId)
  const rising = gained
    .map((g) => ({ person: s.byId.get(userIdOf(g.targetId) ?? ''), n: g.n }))
    .filter((g) => g.person)
    .sort((a, b) => b.n - a.n)
    .slice(0, 5)
    .map((g) => ({ ...personOf(g.person!), gained: g.n }))

  const tally = (values: string[]) => {
    const m = new Map<string, number>()
    for (const v of values.map((x) => x.trim()).filter(Boolean)) m.set(v, (m.get(v) ?? 0) + 1)
    return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([name, n]) => ({ name, n }))
  }
  const dormant = dormantPeople(s)
  return {
    total: s.people.length,
    rising,
    countries: tally(s.people.map((p) => p.profile?.country ?? '')).slice(0, 8),
    sports: tally(s.people.flatMap((p) => (p.profile?.kind === 'deportista' ? [p.profile.discipline] : []))).slice(0, 6),
    dormant: { total: dormant.length, athletes: dormant.filter((p) => p.role === 'deportista').length, orgs: dormant.filter((p) => p.role && p.role !== 'deportista').length, people: dormant.slice(0, 8).map(personOf) },
  }
}

export type AdminReport = Awaited<ReturnType<typeof getAdminReports>>[number]

/** Reported content still waiting for a decision, with what it says and who wrote it. */
export async function getAdminReports() {
  await requireAdmin()
  const open = await openReportTargets()
  const postIds = open.map((r) => /^post:(\d+)$/.exec(r.targetId)?.[1]).filter(Boolean).map(Number)
  const postRows = postIds.length ? await db.select().from(posts).where(inArray(posts.id, postIds)) : []
  const postById = new Map(postRows.map((p) => [`post:${p.id}`, p]))
  const authorIds = [...new Set(postRows.map((p) => p.userId))]
  const authors = authorIds.length
    ? await db.select({ id: user.id, name: user.name, role: profiles.role, data: profiles.data }).from(user).leftJoin(profiles, eq(profiles.userId, user.id)).where(inArray(user.id, authorIds))
    : []
  const authorById = new Map(authors.map((a) => [a.id, a]))
  return open.map((r) => {
    const post = postById.get(r.targetId)
    const author = post ? authorById.get(post.userId) : undefined
    const profile = (author?.data as AthleteProfile | OrgProfile | null) ?? null
    return {
      targetId: r.targetId,
      count: r.count,
      reasons: Object.entries(r.reasons).map(([reason, n]) => ({ reason, n })),
      lastAt: new Date(r.last).toISOString(),
      kind: post ? 'post' : r.targetId.startsWith('athlete:') ? 'perfil' : 'otro',
      body: post?.body ?? '',
      mediaUrl: post?.mediaUrl ?? null,
      postedAt: post?.createdAt.toISOString() ?? null,
      author: author ? { id: author.id, name: profileDisplayName(profile, author.name), role: (author.role as Role | null) ?? null, image: profileImage(profile) } : null,
    }
  })
}

/** Decides on reported content: delete it, keep it, or keep it and send its author a friendly warning. */
export async function adminResolveReport(targetId: string, action: 'borrar' | 'dejar' | 'avisar'): Promise<Result> {
  const admin = await requireAdmin()
  if (typeof targetId !== 'string' || !['borrar', 'dejar', 'avisar'].includes(action)) return { ok: false, error: 'Pedido inválido.' }
  const postId = /^post:(\d+)$/.exec(targetId)?.[1]
  if (action !== 'dejar') {
    if (!postId) return { ok: false, error: 'Esto solo se puede dejar o descartar.' }
    const [post] = await db.select({ userId: posts.userId, body: posts.body }).from(posts).where(eq(posts.id, Number(postId))).limit(1)
    if (!post) return { ok: false, error: 'La publicación ya no existe.' }
    const [author] = await db.select({ email: user.email, name: user.name }).from(user).where(eq(user.id, post.userId)).limit(1)
    if (action === 'borrar') {
      const res = await adminDeletePost(Number(postId))
      if (!res.ok) return res
    }
    if (author) {
      const quote = post.body.length > 160 ? `${post.body.slice(0, 160)}…` : post.body
      const message = adminNoticeMessage({
        name: author.name,
        subject: action === 'borrar' ? 'Sacamos una publicación tuya de BoostSport' : 'Un aviso sobre una publicación tuya',
        title: action === 'borrar' ? 'Sacamos una publicación tuya' : 'Un aviso sobre tu publicación',
        body:
          action === 'borrar'
            ? `Varias personas denunciaron esta publicación y, después de revisarla, la sacamos porque no va con las normas de la comunidad:\n“${quote}”\n\nTu cuenta sigue funcionando normal. Si creés que fue un error, respondé este mail y lo vemos.`
            : `Algunas personas marcaron esta publicación:\n“${quote}”\n\nLa dejamos publicada, pero te pedimos que cuides el tono y que lo que publiques vaya con las normas de la comunidad. ¡Gracias por sumar!`,
        button: { url: siteUrl(), label: 'Abrir BoostSport' },
      })
      await sendEmail({ to: author.email, ...message }).catch((error) => console.error('[admin] report notice failed', error))
    }
  }
  await db
    .insert(reportResolutions)
    .values({ targetId, action, resolvedBy: admin.id, resolvedAt: new Date() })
    .onConflictDoUpdate({ target: reportResolutions.targetId, set: { action, resolvedBy: admin.id, resolvedAt: new Date() } })
  return { ok: true }
}

export type AdminMetrics = Awaited<ReturnType<typeof getAdminMetrics>>

/** The athlete funnel and the marketplace numbers for the last `days` days (0 = since the start). */
export async function getAdminMetrics(days: number) {
  await requireAdmin()
  const s = await snapshot()
  const range = [7, 30, 0].includes(days) ? days : 30
  const from = range ? startOfArDay(Date.now()) - (range - 1) * DAY : 0
  const inRange = (d: Date) => d.getTime() >= from

  const athletes = s.people.filter((p) => p.role === 'deportista' && inRange(p.createdAt))
  const ids = new Set(athletes.map((a) => a.id))
  const posted = new Set(s.postRows.filter((p) => ids.has(p.userId)).map((p) => p.userId))
  const matched = new Set(s.matchRows.map((m) => userIdOf(m.athleteKey)).filter((id): id is string => !!id && ids.has(id)))
  const offered = new Set<string>()
  const accepted = new Set<string>()
  for (const o of s.offerRows) {
    const id = userIdOf(s.matchById.get(o.matchId)?.athleteKey ?? '')
    if (!id || !ids.has(id)) continue
    offered.add(id)
    if ((o.meta as OfferMeta | null)?.status === 'aceptada') accepted.add(id)
  }
  const funnel = [
    { label: 'Se registraron', n: athletes.length },
    { label: 'Completaron el perfil', n: athletes.filter((a) => a.completeness >= 80).length },
    { label: 'Verificaron su identidad', n: athletes.filter((a) => (a.profile as AthleteProfile | null)?.identityVerified).length },
    { label: 'Publicaron algo', n: posted.size },
    { label: 'Hicieron su primer match', n: matched.size },
    { label: 'Recibieron una propuesta', n: offered.size },
    { label: 'Cerraron un acuerdo', n: accepted.size },
  ]

  const offers = s.offerRows.filter((o) => inRange(o.createdAt))
  const parties = await describeParties([...new Set(offers.flatMap((o) => (s.matchById.get(o.matchId) ? [s.matchById.get(o.matchId)!.athleteKey, s.matchById.get(o.matchId)!.orgKey] : [])))])
  const deals = offers
    .filter((o) => (o.meta as OfferMeta | null)?.status === 'aceptada')
    .map((o) => {
      const m = s.matchById.get(o.matchId)
      const meta = o.meta as OfferMeta
      return { athlete: parties.get(m?.athleteKey ?? '')?.name ?? '—', org: parties.get(m?.orgKey ?? '')?.name ?? '—', type: meta.type, amount: meta.amount, at: o.createdAt.toISOString() }
    })

  const chartDays = range || 30
  const chartFrom = startOfArDay(Date.now()) - (chartDays - 1) * DAY
  const signups = Array.from({ length: chartDays }, (_, i) => {
    const day = chartFrom + i * DAY
    return { day: new Date(day - AR_OFFSET + 12 * 3_600_000).toISOString().slice(0, 10), count: s.people.filter((p) => p.createdAt.getTime() >= day && p.createdAt.getTime() < day + DAY).length }
  })

  const cohort = s.people.filter((p) => inRange(p.createdAt) && p.createdAt.getTime() < Date.now() - DAY)
  const returned = cohort.filter((p) => (s.lastSeen.get(p.id) ?? 0) > p.createdAt.getTime() + DAY).length

  return {
    range,
    funnel,
    market: {
      matches: s.matchRows.filter((m) => inRange(m.createdAt)).length,
      offers: offers.length,
      accepted: deals.length,
      rejected: offers.filter((o) => (o.meta as OfferMeta | null)?.status === 'rechazada').length,
      pending: offers.filter((o) => (o.meta as OfferMeta | null)?.status === 'pendiente').length,
      deals: deals.slice(-5).reverse(),
    },
    signups,
    returning: { cohort: cohort.length, returned },
  }
}

export type AdminSeals = Awaited<ReturnType<typeof getAdminSeals>>

export async function getAdminSeals() {
  await requireAdmin()
  const s = await snapshot()
  return {
    withSeal: s.people.filter((p) => p.profile?.kind === 'deportista' && p.profile.highPerformance).map((p) => ({ ...personOf(p), country: (p.profile as AthleteProfile).country })),
    candidates: candidates(s),
  }
}

export async function adminSetHighPerformance(id: string, on: boolean): Promise<Result> {
  await requireAdmin()
  const [row] = await db.select({ data: profiles.data }).from(profiles).where(eq(profiles.userId, id)).limit(1)
  const profile = row?.data as AthleteProfile | undefined
  if (profile?.kind !== 'deportista') return { ok: false, error: 'El sello es solo para deportistas.' }
  await db.update(profiles).set({ data: { ...profile, highPerformance: !!on }, updatedAt: new Date() }).where(eq(profiles.userId, id))
  return { ok: true }
}

/** Sends the profile reminder to everyone with a half-done profile older than 3 days. */
export async function adminRemindIncomplete(): Promise<Result<{ sent: number; failed: number }>> {
  await requireAdmin()
  const people = incompletePeople(await snapshot())
  let sent = 0
  for (const p of people) if ((await adminRemindProfile(p.id)).ok) sent++
  return { ok: true, sent, failed: people.length - sent }
}

type Recipient = { id: string; email: string; name: string }

async function mailEach(to: Recipient[], build: (t: Recipient) => ReturnType<typeof adminNoticeMessage>) {
  let sent = 0
  for (const t of to) {
    try {
      await sendEmail({ to: t.email, ...build(t) })
      sent++
    } catch (error) {
      console.error('[admin] mail failed', t.id, error)
    }
  }
  return { sent, failed: to.length - sent }
}

/** Reminds athletes that a brand's proposal has been waiting for their answer for over 5 days. */
export async function adminNudgeOffers(): Promise<Result<{ sent: number; failed: number }>> {
  await requireAdmin()
  const s = await snapshot()
  const byAthlete = new Map<string, string[]>()
  for (const o of staleOffers(s, 5)) byAthlete.set(o.athlete.id, [...(byAthlete.get(o.athlete.id) ?? []), o.org])
  const to = [...byAthlete.keys()].map((id) => s.byId.get(id)!).map((p) => ({ id: p.id, email: p.email, name: p.displayName }))
  const res = await mailEach(to, ({ id, name }) => {
    const orgs = byAthlete.get(id) ?? []
    return adminNoticeMessage({
      name,
      subject: 'Tenés una propuesta esperando en BoostSport',
      title: 'Tenés una propuesta esperando',
      body: `${orgs.length > 1 ? `${orgs.length} marcas te mandaron propuestas` : `${orgs[0] ?? 'Una marca'} te mandó una propuesta`} hace unos días y todavía no contestaste.\n\nAunque no te interese, responder ayuda: las marcas valoran a los deportistas que contestan rápido.`,
      button: { url: siteUrl(), label: 'Ver la propuesta' },
    })
  })
  return { ok: true, ...res }
}

/** A "we miss you" to people who haven't opened the app in 14 days. */
export async function adminWinBack(): Promise<Result<{ sent: number; failed: number }>> {
  await requireAdmin()
  const to = dormantPeople(await snapshot()).map((p) => ({ id: p.id, email: p.email, name: p.displayName }))
  const res = await mailEach(to, ({ name }) =>
    adminNoticeMessage({
      name,
      subject: 'Te extrañamos en BoostSport',
      title: '¡Hace rato que no te vemos!',
      body: 'En estas semanas se sumaron deportistas, marcas y eventos nuevos, y puede haber oportunidades esperándote.\n\nEntrá un minuto a ver qué hay de nuevo: tu perfil sigue ahí, tal como lo dejaste.',
      button: { url: siteUrl(), label: 'Volver a BoostSport' },
    }),
  )
  return { ok: true, ...res }
}

export type Segment = 'todos' | Role

/** How many people an announcement to `segment` would reach (confirmed email only). */
export async function getAnnounceAudience(segment: Segment) {
  await requireAdmin()
  const s = await snapshot()
  return s.people.filter((p) => p.emailVerified && p.role && (segment === 'todos' || p.role === segment)).length
}

/** Emails an announcement from the team to a whole segment of the community. */
export async function adminAnnounce(input: { segment: Segment; subject: string; body: string }): Promise<Result<{ sent: number; failed: number }>> {
  await requireAdmin()
  const subject = typeof input.subject === 'string' ? input.subject.trim().slice(0, 120) : ''
  const body = typeof input.body === 'string' ? input.body.trim().slice(0, 3000) : ''
  if (!['todos', 'deportista', 'empresa', 'evento'].includes(input.segment)) return { ok: false, error: 'Elegí a quién mandárselo.' }
  if (subject.length < 3) return { ok: false, error: 'Poné un asunto.' }
  if (body.length < 10) return { ok: false, error: 'Escribí el mensaje.' }
  const s = await snapshot()
  const to = s.people.filter((p) => p.emailVerified && p.role && (input.segment === 'todos' || p.role === input.segment)).map((p) => ({ id: p.id, email: p.email, name: p.displayName }))
  if (!to.length) return { ok: false, error: 'No hay nadie con el mail confirmado en ese grupo.' }
  const res = await mailEach(to, ({ name }) => adminNoticeMessage({ name, subject, title: subject, body, button: { url: siteUrl(), label: 'Abrir BoostSport' } }))
  return { ok: true, ...res }
}

/** Every user as CSV, for Excel. */
export async function adminExportCsv() {
  await requireAdmin()
  const s = await snapshot()
  const roleName = { deportista: 'Deportista', empresa: 'Sponsor', evento: 'Institución' } as const
  const cell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const header = ['Nombre', 'Email', 'Tipo', 'País', 'Deporte o rubro', 'Verificado', 'Alto rendimiento', 'Perfil completo (%)', 'Se registró', 'Última vez']
  const rows = s.people.map((p) => {
    const a = p.profile?.kind === 'deportista' ? p.profile : null
    const seen = s.lastSeen.get(p.id)
    return [
      p.displayName,
      p.email,
      p.role ? roleName[p.role] : 'Sin perfil',
      p.profile?.country ?? '',
      personOf(p).detail,
      a ? (a.identityVerified ? 'Sí' : 'No') : '',
      a ? (a.highPerformance ? 'Sí' : 'No') : '',
      p.completeness,
      p.createdAt.toISOString().slice(0, 10),
      seen ? new Date(seen).toISOString().slice(0, 10) : '',
    ].map(cell)
  })
  // The BOM makes Excel read the accents right.
  return '\uFEFF' + [header.map(cell), ...rows].map((r) => r.join(';')).join('\n')
}

