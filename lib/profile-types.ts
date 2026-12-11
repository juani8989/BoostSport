import type { SoarStory } from '@/lib/soar'
export type Role = 'deportista' | 'empresa' | 'evento'

export const ROLES: Role[] = ['deportista', 'empresa', 'evento']

export type TimelineEntry = { year: string; text: string }

export type GalleryPhoto = { src: string; caption: string; credit?: string; sourceUrl?: string }

export type PressKind = 'noticia' | 'entrevista' | 'video' | 'podcast' | 'link'

/** A news article, interview or link where the athlete appears. */
export type PressLink = { url: string; title: string; source: string; kind: PressKind; date?: string; image?: string; addedAt?: string }

/** A logro the athlete shows in the Vitrina: a medal won or a personal best. */
export type VitrinaItem =
  | { id: string; type: 'medalla'; title: string; event: string; medal: 'Oro' | 'Plata' | 'Bronce'; image?: string; createdAt: string }
  | { id: string; type: 'marca'; metric: string; value: string; previous?: string; event?: string; image?: string; createdAt: string }

export type AthleteProfile = {
  kind: 'deportista'
  firstName: string
  lastName: string
  country: string
  discipline: string
  famous: boolean
  identityVerified: boolean
  /** "Alto rendimiento": found on official Olympic or federation databases and confirmed by an admin. */
  highPerformance?: boolean
  photo?: string
  selfie?: string
  wikiUrl?: string
  summary?: string
  /** How people know them (nicknames, short names); used to find them in the news. */
  nicknames?: string[]
  /** Club, team or academy. */
  club?: string
  /** "Cómo soy": ids from lib/traits. */
  traits?: string[]
  /** "Historias de superación" (SOAR), newest first. */
  soar?: SoarStory[]
  age: string
  goals: string
  achievements: string
  studies: string
  recognitions: string
  timeline: TimelineEntry[]
  gallery?: GalleryPhoto[]
  press?: PressLink[]
  /** News found automatically that the athlete chose to hide. */
  pressHidden?: string[]
  socials: { instagram: string; tiktok: string; x: string; youtube: string }
  needs: string[]
  needsDetail: string
  /** Medals and personal bests shown in the Vitrina, newest first. */
  vitrina?: VitrinaItem[]
}

export type OrgProfile = {
  kind: 'empresa' | 'evento'
  orgName: string
  category: string
  country: string
  city: string
  website: string
  lookingFor: string
  eventDate?: string
  description?: string
  logo?: string
  sponsored?: SponsoredAthlete[]
  merch?: MerchItem[]
  /** Challenges a sponsor proposes; athletes apply to them from Inicio. */
  challenges?: OrgChallenge[]
  eventInfo?: { distance: string; place: string; requirements: string; signup: string; reach: string }
}

export type SponsoredAthlete = { key: string; name: string; discipline: string; image?: string; since: string }
export type MerchItem = { name: string; price: string; image?: string }
/** Same shape as the sample brands' challenges, so both use the same apply sheet. */
export type OrgChallenge = { id: string; title: string; detail: string; reward: string; deadline: string }

export type Account = {
  id: string
  role: Role
  email: string
  name: string
  createdAt: string
  profile: AthleteProfile | OrgProfile
}
