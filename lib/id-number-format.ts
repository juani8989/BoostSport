// Shared by the sign-up forms and the server, so it can't import the database.

/** "12.345.678" and "12345678" are the same document; letters count (RUT "K", passports). */
export function normalizeIdNumber(raw: unknown) {
  return typeof raw === 'string' ? raw.toUpperCase().replace(/[^0-9A-Z]/g, '') : ''
}

/** Empty means "not given"; anything else must look like a document number. */
export function idNumberError(raw: unknown): string | null {
  const n = normalizeIdNumber(raw)
  if (!n) return null
  if (n.length < 5 || n.length > 20 || !/\d/.test(n)) return 'Revisá el número de documento.'
  return null
}
