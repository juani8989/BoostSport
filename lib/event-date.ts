const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

const monthIndex = (word: string) => MONTHS.findIndex((m) => m.startsWith(word.toLowerCase().slice(0, 3)))

/** "15 de marzo de 2027" (older profiles) or "2027-03-15" → "2027-03-15"; anything else as written. */
export function toIsoDate(value?: string) {
  const m = /^(\d{1,2}) de ([a-záéíóú]+) de (\d{4})$/i.exec((value ?? '').trim())
  const month = m ? monthIndex(m[2]) + 1 : 0
  return m && month ? `${m[3]}-${String(month).padStart(2, '0')}-${m[1].padStart(2, '0')}` : value
}

/** "2027-03-15" → "15 de marzo de 2027"; anything else as written. */
export function longDate(value: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(toIsoDate(value)?.trim() ?? '')
  return m ? `${Number(m[3])} de ${MONTHS[Number(m[2]) - 1]} de ${m[1]}` : value
}

/** Short form: "15 mar". Falls back to the text as written. */
export function shortDate(value: string) {
  const m = /^(\d{1,2}) de ([a-záéíóú]+)/i.exec(longDate(value))
  return m ? `${m[1]} ${m[2].slice(0, 3)}` : value
}

/** The year of an event date in either format, or undefined. */
export const yearOf = (value?: string) => /^(\d{4})-/.exec(toIsoDate(value) ?? '')?.[1]

/**
 * Whether an event is over: its last day ("15 nov 2026", "5 – 7 dic 2026",
 * "25 ene – 1 feb 2027", "2026-12-05", "15 de marzo de 2027") is before today.
 * Unreadable dates count as not over, so nothing disappears by mistake.
 */
export function eventEnded(value: string | undefined, today = new Date()) {
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(toIsoDate(value)?.trim() ?? '')
  let end: Date | null = iso ? new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])) : null
  if (!end) {
    const year = /(\d{4})\s*$/.exec(value ?? '')?.[1]
    const days = [...(value ?? '').matchAll(/(\d{1,2})\s+([a-záéíóú]{3,})/gi)]
    const last = days.at(-1)
    const month = last ? monthIndex(last[2]) : -1
    if (year && last && month >= 0) end = new Date(Number(year), month, Number(last[1]))
  }
  if (!end) return false
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  return end < startOfToday
}
