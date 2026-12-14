// Website fields start filled with this, so people only type the rest of the address.
export const WEBSITE_PREFIX = 'https://www.'

/** "miweb.com", "www.miweb.com" or a pasted full URL all become "https://…"; the bare prefix means empty. */
export function normalizeWebsite(raw: string) {
  const v = raw.trim()
  if (!v || v === WEBSITE_PREFIX || v === 'https://') return ''
  return /^https?:\/\//i.test(v) ? v : `https://${v.replace(/^\/+/, '')}`
}

/** Input props for a website field: shows the prefix on focus, and a pasted address replaces it. */
export function websiteInputProps(value: string, setValue: (v: string) => void) {
  return {
    value,
    inputMode: 'url' as const,
    autoCapitalize: 'none',
    autoCorrect: 'off',
    placeholder: WEBSITE_PREFIX,
    onFocus: () => {
      if (!value) setValue(WEBSITE_PREFIX)
    },
    onBlur: () => setValue(normalizeWebsite(value)),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setValue(e.target.value),
    onPaste: (e: React.ClipboardEvent<HTMLInputElement>) => {
      const pasted = e.clipboardData.getData('text').trim()
      const input = e.currentTarget
      // Pasting over the bare prefix (or a full selection) replaces the whole value with the pasted address.
      const replacesAll = value === WEBSITE_PREFIX || (input.selectionStart === 0 && input.selectionEnd === value.length)
      if (!pasted || !replacesAll) return
      e.preventDefault()
      setValue(normalizeWebsite(pasted))
    },
  }
}
