import type { AthleteProfile, OrgProfile } from '@/lib/profile-types'

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')

// Words too common in profiles to say anything about the sport or the need.
const COMMON = new Set(['buscamos', 'busca', 'buscan', 'deportistas', 'deportista', 'atletas', 'atleta', 'marca', 'marcas', 'sponsor', 'sponsors', 'sobre', 'nuestra', 'nuestro', 'todos', 'todas', 'puede', 'desde', 'hasta', 'entre', 'tienen', 'quiere', 'para', 'como', 'todo', 'toda', 'tanto', 'cada', 'quieran', 'marca', 'niveles', 'nivel', 'categorias', 'representar', 'compitan'])

/** The words of a profile that describe what it is about (sport, category, what it looks for). */
export function profileWords(profile?: AthleteProfile | OrgProfile | null) {
  if (!profile) return new Set<string>()
  const text = profile.kind === 'deportista' ? `${profile.discipline}` : `${profile.category} ${profile.lookingFor} ${profile.description ?? ''}`
  return new Set(normalize(text).split(/[^a-z0-9ñ]+/).filter((w) => w.length >= 4 && !COMMON.has(w)))
}

/** How many of those words show up in a candidate's text: more means a closer fit. */
export function affinity(words: Set<string>, text: string) {
  if (!words.size) return 0
  const target = normalize(text)
  let score = 0
  for (const w of words) if (target.includes(w)) score++
  return score
}
