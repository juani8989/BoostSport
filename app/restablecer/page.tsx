import type { Metadata } from 'next'
import { getResetInfo } from '@/app/actions/password-reset'
import { ResetPasswordForm } from '@/components/auth/password-reset'
import { BrandLine } from '@/components/brand-logo'

export const metadata: Metadata = { title: 'Recuperá tu cuenta · BoostSport', robots: { index: false } }

/** Where the reset mail's button lands (Better Auth adds ?token=, or ?error= if the link is no good). */
export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = '' } = await searchParams
  const info = token ? await getResetInfo(token) : ({ valid: false } as const)
  return (
    <main className="flex min-h-dvh justify-center bg-olympic-black px-5 py-12 text-olympic-white">
      <BrandLine className="fixed inset-x-0 top-0" />
      <div className="w-full max-w-md">
        <ResetPasswordForm token={token} info={info} />
      </div>
    </main>
  )
}
