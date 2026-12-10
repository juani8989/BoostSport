'use server'

import { and, count, eq, inArray, isNotNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { follows, matches, messages, posts, profiles, reactions } from '@/lib/db/schema'
import { describeParties, requireViewer } from '@/lib/viewer'
import { seedAthleteFromKey, seedDaily } from '@/lib/catalog'
import { vitrinaPosts } from '@/lib/data'
import { postImageSrc } from '@/lib/media'
import { getSettingsMap, idFromKey } from '@/lib/user-settings'
import { cleanTraits } from '@/lib/traits'
import type { AthleteProfile } from '@/lib/profile-types'
import type { OfferMeta } from '@/app/actions/match'
import { searchPeople, type Candidate } from '@/app/actions/org'

/** What an institution wants to know about an athlete before inviting them to its event. */
export type EventAthlete = Candidate & {
  traits: string[]
  quote: string
  verified: boolean
  highPerformance: boolean
  age: string
  medals: number
  press: number
  /** null when the athlete hides it. */
  followers: number | null
  sponsors: string[]
  highlight: { image: string; body: string; likes: number } | null
}

// The sample athletes get a personality too, so the feed reads like the real thing.
const seedTraits: Record<string, string[]> = {
  valentina: ['camara', 'enfocado', 'competidor', 'redes'],
  mateo: ['onda', 'ensena', 'equipo', 'humilde'],
  camila: ['intenso', 'resiliente', 'motivador', 'chicos'],
  tomas: ['constante', 'sacrificado', 'reservado', 'naturaleza'],
  lucas: ['camara', 'onda', 'lider', 'contenido'],
  sofia: ['lider', 'companero', 'comunicativo'],
  martina: ['enfocado', 'presion', 'idiomas'],
  joaquin: ['estratega', 'lider', 'divertido'],
  agustina: ['equipo', 'optimista', 'redes'],
  delfina: ['perfeccionista', 'disciplinado', 'fotogenico'],
  pilar: ['companero', 'competidor', 'solidario'],
  bruno: ['tranqui', 'naturaleza', 'viajar'],
  nicolas: ['disciplinado', 'juegolimpio', 'ensena'],
  abril: ['onda', 'camara', 'planeta'],
}

const firstSentence = (s: string) => (s.split(/(?<=[.!?])\s/)[0] ?? '').trim().slice(0, 140)

export async function getEventAthletes(query: string): Promise<EventAthlete[]> {
  const viewer = await requireViewer()
  if (viewer.role !== 'evento') return []
  const list = await searchPeople(query, 'deportista')
  const realIds = list.map((c) => idFromKey(c.party.key)).filter((id): id is string => !!id)
  const keys = list.map((c) => c.party.key)

  // Everything for every athlete at once: a few queries, not a few per athlete.
  const [rows, postRows, followerRows, offerRows, settingsBy] = await Promise.all([
    realIds.length ? db.select({ userId: profiles.userId, data: profiles.data }).from(profiles).where(inArray(profiles.userId, realIds)) : [],
    realIds.length
      ? db
          .select({ id: posts.id, userId: posts.userId, body: posts.body, mediaUrl: posts.mediaUrl })
          .from(posts)
          .where(and(inArray(posts.userId, realIds), isNotNull(posts.mediaUrl)))
      : [],
    keys.length ? db.select({ t: follows.targetId, n: count() }).from(follows).where(inArray(follows.targetId, keys)).groupBy(follows.targetId) : [],
    keys.length
      ? db
          .select({ athleteKey: matches.athleteKey, orgKey: matches.orgKey, meta: messages.meta })
          .from(messages)
          .innerJoin(matches, eq(matches.id, messages.matchId))
          .where(and(inArray(matches.athleteKey, keys), eq(messages.kind, 'offer')))
      : [],
    getSettingsMap(realIds),
  ])
  const postIds = postRows.map((p) => `post:${p.id}`)
  const likeRows = postIds.length
    ? await db
        .select({ t: reactions.targetId, n: count() })
        .from(reactions)
        .where(and(inArray(reactions.targetId, postIds), eq(reactions.kind, 'like')))
        .groupBy(reactions.targetId)
    : []
  const accepted = offerRows.filter((o) => (o.meta as OfferMeta | null)?.status === 'aceptada')
  const brands = await describeParties([...new Set(accepted.map((o) => o.orgKey))])

  const profileBy = new Map(rows.map((r) => [r.userId, r.data as AthleteProfile]))
  const likesBy = new Map(likeRows.map((r) => [r.t, Number(r.n)]))
  const followersBy = new Map(followerRows.map((r) => [r.t, Number(r.n)]))
  const sponsorsOf = (key: string) => [...new Set(accepted.filter((o) => o.athleteKey === key).map((o) => brands.get(o.orgKey)?.name).filter((n): n is string => !!n))]

  return list.map((c): EventAthlete => {
    const key = c.party.key
    const seed = seedAthleteFromKey(key)
    if (seed) {
      const top = seedDaily.filter((d) => d.athleteId === seed.id && d.image).sort((a, b) => b.baseLikes - a.baseLikes)[0]
      return {
        ...c,
        traits: seedTraits[seed.id] ?? [],
        quote: top ? firstSentence(top.body) : '',
        verified: true,
        highPerformance: false,
        age: '',
        medals: vitrinaPosts.filter((v) => v.type === 'achievement' && v.athleteId === seed.id).length,
        press: 0,
        followers: Math.round(parseFloat(seed.followers.replace(',', '.')) * 1000) + (followersBy.get(key) ?? 0),
        sponsors: [...new Set([...(seed.sponsoredBy ? [seed.sponsoredBy] : []), ...sponsorsOf(key)])],
        highlight: top?.image ? { image: top.image, body: top.body, likes: top.baseLikes } : null,
      }
    }
    const id = idFromKey(key) ?? ''
    const p = profileBy.get(id)
    const st = settingsBy.get(id)
    const archived = new Set(st?.archived ?? [])
    // Private accounts keep their posts to their followers.
    const best = st?.privacy.privateAccount
      ? undefined
      : postRows
          .filter((r) => r.userId === id && !archived.has(`post:${r.id}`))
          .map((r) => ({ r, likes: likesBy.get(`post:${r.id}`) ?? 0 }))
          .sort((a, b) => b.likes - a.likes || b.r.id - a.r.id)[0]
    return {
      ...c,
      traits: cleanTraits(p?.traits),
      quote: firstSentence(p?.summary ?? ''),
      verified: !!p?.identityVerified,
      highPerformance: !!p?.highPerformance,
      age: st?.privacy.showAge === false ? '' : p?.age ?? '',
      medals: (p?.vitrina ?? []).filter((v) => v.type === 'medalla').length,
      press: p?.press?.length ?? 0,
      followers: st?.privacy.showFollowersCount === false ? null : followersBy.get(key) ?? 0,
      sponsors: st?.privacy.showSponsors === false ? [] : sponsorsOf(key),
      highlight: best ? { image: postImageSrc(best.r.id, best.r.mediaUrl) ?? '', body: best.r.body, likes: best.likes } : p?.photo ? { image: p.photo, body: '', likes: 0 } : null,
    }
  })
}
