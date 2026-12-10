import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'

/** Home-screen icon: the Olympic triangle, big, with a soft blue glow on black (option A). */
export async function appIcon(size: number) {
  const svg = await readFile(join(process.cwd(), 'public/brand/isotipo-oscuro.svg'))
  const mark = `data:image/svg+xml;base64,${svg.toString('base64')}`
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'radial-gradient(circle at 50% 44%, #1c2a3a 0%, #0a0a0a 70%)' }}>
        <div style={{ position: 'absolute', width: size * 0.62, height: size * 0.62, borderRadius: '50%', background: 'radial-gradient(circle, rgba(124,198,238,0.28) 0%, rgba(124,198,238,0) 70%)' }} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={mark} width={size * 0.78} height={size * 0.78} alt="" />
      </div>
    ),
    { width: size, height: size },
  )
}
