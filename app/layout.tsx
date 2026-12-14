import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'
import './globals.css'

export const metadata: Metadata = {
  title: 'BoostSport · Mostrá quién sos, obtené lo que merecés',
  description:
    'BoostSport conecta a atletas que buscan apoyo con sponsors e instituciones que buscan caras para su marca y sus eventos.',
  generator: 'v0.app',
  // The name under the icon when someone adds the web to their phone's home screen.
  appleWebApp: { title: 'BoostSport', capable: true, statusBarStyle: 'black' },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#0a0a0a',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es" className={`dark bg-background ${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="antialiased">
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
