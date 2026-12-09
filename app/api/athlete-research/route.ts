import { researchAthlete } from '@/lib/athlete-research'
import { withinLimit } from '@/lib/rate-limit'

// Each search calls the paid AI. A real person tries a few spellings; a bot would try thousands.
const PER_PERSON_PER_HOUR = 15
const ALL_PER_DAY = 500

export type { ResearchResult } from '@/lib/athlete-research'

/** Looks the athlete up on the web while they sign up (no account needed yet). */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const name = (searchParams.get('name') ?? '').trim().replace(/\s+/g, ' ').slice(0, 80)
  const discipline = (searchParams.get('discipline') ?? '').trim().slice(0, 40)
  const country = (searchParams.get('country') ?? '').trim().slice(0, 40)
  if (name.split(' ').length < 2 || !discipline) return Response.json({ error: 'Faltan nombre, apellido y disciplina.' }, { status: 400 })

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown'
  const allowed = (await withinLimit(`research:ip:${ip}`, PER_PERSON_PER_HOUR, 3600)) && (await withinLimit('research:all', ALL_PER_DAY, 86400))
  if (!allowed) return Response.json({ error: 'Hiciste muchas búsquedas seguidas. Probá más tarde.' }, { status: 429 })

  try {
    return Response.json(await researchAthlete({ name, discipline, country }))
  } catch (error) {
    console.error('[athlete-research] failed', error)
    return Response.json({ error: 'No pudimos buscarte en la web ahora.' }, { status: 502 })
  }
}
