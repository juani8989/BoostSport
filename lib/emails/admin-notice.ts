import { emailButton, emailLayout, escapeHtml, firstName } from '@/lib/emails/layout'

/** A plain message from the BoostSport team: greeting, a few paragraphs and an optional button. */
export function adminNoticeMessage({ name, subject, title, body, button }: { name: string; subject: string; title: string; body: string; button?: { url: string; label: string } }) {
  const first = firstName(name, '')
  const hello = first ? `Hola ${first}` : 'Hola'
  const paragraphs = body
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
  const html = emailLayout({
    title: subject,
    rows: `<tr><td style="padding:16px 32px 0;">
          <h1 style="margin:0 0 12px;font-size:24px;line-height:1.25;color:#ffffff;">${escapeHtml(title.replace('{nombre}', first || ''))}</h1>
          <p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:#d4d4d4;">${hello},</p>
          ${paragraphs.map((p) => `<p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:#a3a3a3;">${escapeHtml(p).replace(/\n/g, '<br>')}</p>`).join('')}
        </td></tr>
        ${button ? `<tr><td style="padding:12px 32px 0;">${emailButton(button.url, button.label)}</td></tr>` : ''}
        <tr><td style="padding:24px 32px 32px;">
          <p style="margin:0;font-size:12px;line-height:1.6;color:#525252;">El equipo de BoostSport</p>
        </td></tr>`,
  })
  const text = `${hello},\n\n${paragraphs.join('\n\n')}${button ? `\n\n${button.label}: ${button.url}` : ''}\n\nEl equipo de BoostSport`
  return { subject, html, text }
}
