import { emailButton, emailLayout, escapeHtml, firstName } from '@/lib/emails/layout'

export function resetPasswordMessage({ name, url }: { name: string; url: string }) {
  const first = firstName(name, '')
  const hello = first ? `Hola ${first}` : 'Hola'
  const href = escapeHtml(url)

  const html = emailLayout({
    title: 'Recuperá tu cuenta',
    rows: `<tr><td style="padding:16px 32px 0;">
          <h1 style="margin:0 0 12px;font-size:24px;line-height:1.25;color:#ffffff;">${hello}, elegí una contraseña nueva</h1>
          <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#a3a3a3;">
            Nos pediste recuperar tu cuenta de BoostSport. Tocá el botón para crear una contraseña nueva. Si registraste tu número de documento, te lo vamos a pedir para confirmar que sos vos.
          </p>
        </td></tr>
        <tr><td style="padding:0 32px;">${emailButton(url, 'Crear contraseña nueva')}</td></tr>
        <tr><td style="padding:24px 32px 0;">
          <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#737373;">El botón vence en 1 hora. Si no funciona, copiá este link en el navegador:</p>
          <p style="margin:0;font-size:12px;line-height:1.5;word-break:break-all;"><a href="${href}" style="color:#7cc6ee;">${href}</a></p>
        </td></tr>
        <tr><td style="padding:24px 32px 32px;">
          <p style="margin:0;font-size:12px;line-height:1.6;color:#525252;">Si no lo pediste vos, ignorá este mail: tu contraseña sigue igual y nadie puede cambiarla sin este link.</p>
        </td></tr>`,
  })

  const text = `${hello}, nos pediste recuperar tu cuenta de BoostSport.

Para crear una contraseña nueva, abrí este link (vence en 1 hora):
${url}

Si registraste tu número de documento, te lo vamos a pedir para confirmar que sos vos.
Si no lo pediste vos, ignorá este mail: tu contraseña sigue igual.`

  return { subject: 'Recuperá tu cuenta de BoostSport', html, text }
}
