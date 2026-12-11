import { emailButton, emailLayout, escapeHtml, firstName } from '@/lib/emails/layout'

/** Tells an athlete, kindly, that we couldn't confirm their identity, why (the admin's note) and what to do next. */
export function identityRejectedMessage({ name, note, appUrl }: { name: string; note: string; appUrl: string }) {
  const first = firstName(name, 'Hola')

  const html = emailLayout({
    title: 'No pudimos verificar tu identidad',
    rows: `<tr><td style="padding:16px 32px 0;">
          <h1 style="margin:0 0 12px;font-size:24px;line-height:1.25;color:#ffffff;">${first}, gracias por sumarte a BoostSport</h1>
          <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#a3a3a3;">
            Revisamos tu registro con mucha atención, pero esta vez no pudimos comprobar tu identidad. No es nada grave: pasa seguido y se arregla fácil.
          </p>
        </td></tr>
        <tr><td style="padding:0 32px 16px;">
          <p style="margin:0 0 8px;font-size:13px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#737373;">Por qué</p>
          <p style="margin:0;padding:12px 14px;border-left:3px solid #fcb131;background:#0a0a0a;font-size:14px;line-height:1.6;color:#d4d4d4;">${escapeHtml(note)}</p>
        </td></tr>
        <tr><td style="padding:0 32px 8px;">
          <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#a3a3a3;">
            Para que tu perfil quede verificado, entrá a BoostSport y andá a Configuración → Verificación: ahí te sacás otra selfie, teniendo en cuenta lo de arriba, y la revisamos de nuevo. No perdés nada de lo que ya cargaste. Una selfie con buena luz y la cara bien de frente ayuda un montón.
          </p>
        </td></tr>
        <tr><td style="padding:0 32px 0;">${emailButton(appUrl, 'Sacarme otra selfie')}</td></tr>
        <tr><td style="padding:16px 32px 32px;">
          <p style="margin:0;font-size:12px;line-height:1.6;color:#525252;">¿Dudas? Respondé este mail y te damos una mano. ¡Te esperamos!</p>
        </td></tr>`,
  })

  const text = `${first}, gracias por sumarte a BoostSport.

Revisamos tu registro con mucha atención, pero esta vez no pudimos comprobar tu identidad. No es nada grave: pasa seguido y se arregla fácil.

Por qué:
${note}

Para que tu perfil quede verificado, entrá a BoostSport y andá a Configuración → Verificación: ahí te sacás otra selfie, teniendo en cuenta lo de arriba, y la revisamos de nuevo. No perdés nada de lo que ya cargaste. Una selfie con buena luz y la cara bien de frente ayuda un montón.

Entrá en ${appUrl}

¿Dudas? Respondé este mail y te damos una mano. ¡Te esperamos!`

  return { subject: 'Tu verificación en BoostSport: falta una selfie nueva', html, text }
}
