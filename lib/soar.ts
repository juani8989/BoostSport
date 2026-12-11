/** "Historias de superación" told with SOAR: Situación, Obstáculo, Acciones, Resultado. */
export type SoarStory = { id: string; situation: string; obstacle: string; actions: string; result: string; createdAt: string }
export type SoarKey = 'situation' | 'obstacle' | 'actions' | 'result'

export const SOAR_MAX_STORIES = 10
export const SOAR_MAX_CHARS = 200

export const soarSteps: { key: SoarKey; letter: string; label: string; question: string; example: string; color: string }[] = [
  { key: 'situation', letter: 'S', label: 'Situación', question: '¿Qué estaba pasando?', example: 'Ej: Me clasifiqué para el Mundial.', color: 'var(--color-olympic-blue)' },
  { key: 'obstacle', letter: 'O', label: 'Obstáculo', question: '¿Qué se complicó?', example: 'Ej: No tenía plata para viajar.', color: 'var(--color-olympic-red)' },
  { key: 'actions', letter: 'A', label: 'Acciones', question: '¿Qué hiciste?', example: 'Ej: Organicé una cena con familia y amigos para juntar fondos.', color: 'var(--color-olympic-yellow)' },
  { key: 'result', letter: 'R', label: 'Resultado', question: '¿Cómo terminó?', example: 'Ej: Junté lo necesario, viajé y competí.', color: 'var(--color-olympic-green)' },
]

const text = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, SOAR_MAX_CHARS) : '')

/** Keeps only complete stories (all four parts), trimmed and capped. */
export function cleanSoar(input: unknown): SoarStory[] {
  if (!Array.isArray(input)) return []
  const out: SoarStory[] = []
  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue
    const r = raw as Record<string, unknown>
    const story = { situation: text(r.situation), obstacle: text(r.obstacle), actions: text(r.actions), result: text(r.result) }
    if (!story.situation || !story.obstacle || !story.actions || !story.result) continue
    const id = typeof r.id === 'string' && /^[\w-]{1,40}$/.test(r.id) ? r.id : crypto.randomUUID()
    const createdAt = typeof r.createdAt === 'string' && !Number.isNaN(Date.parse(r.createdAt)) ? r.createdAt : new Date().toISOString()
    if (!out.some((s) => s.id === id)) out.push({ id, ...story, createdAt })
  }
  return out.slice(0, SOAR_MAX_STORIES)
}
