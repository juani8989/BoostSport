import { betterAuth } from 'better-auth'
import { APIError, createAuthMiddleware } from 'better-auth/api'
import { pool } from '@/lib/db'
import { sendEmail } from '@/lib/email'
import { verifyEmailMessage } from '@/lib/emails/verify-email'
import { resetPasswordMessage } from '@/lib/emails/reset-password'

export const auth = betterAuth({
  database: pool,
  baseURL:
    process.env.BETTER_AUTH_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : process.env.V0_RUNTIME_URL),
  emailAndPassword: {
    enabled: true,
    // New accounts can't sign in until they confirm their email.
    requireEmailVerification: true,
    resetPasswordTokenExpiresIn: 60 * 60,
    // Whoever had the old password loses every open session.
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      const message = resetPasswordMessage({ name: user.name, url })
      await sendEmail({ to: user.email, ...message }, url).catch((error) => console.error('[auth] reset mail failed', error))
    },
  },
  hooks: {
    // Resetting goes through resetPasswordWithIdNumber (app/actions/password-reset.ts), which
    // asks for the ID number first; the public endpoint would skip that check.
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === '/reset-password' && ctx.request) throw new APIError('FORBIDDEN', { message: 'Usá el link del mail para cambiar la contraseña.' })
    }),
  },
  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    expiresIn: 60 * 60 * 24,
    sendVerificationEmail: async ({ user, url }) => {
      // Land on the app with the "account confirmed" notice. Set here rather than as the
      // sign-in callbackURL, which would also redirect every regular sign-in to it.
      const link = new URL(url)
      if ((link.searchParams.get('callbackURL') ?? '/') === '/') link.searchParams.set('callbackURL', '/?verificado=1')
      const message = verifyEmailMessage({ name: user.name, url: link.toString() })
      await sendEmail({ to: user.email, ...message }, link.toString())
    },
  },
  trustedOrigins: [
    ...(process.env.NODE_ENV === 'development'
      ? [
          'http://localhost:3000',
          ...(process.env.V0_RUNTIME_URL ? [process.env.V0_RUNTIME_URL] : []),
          ...(process.env.V0_DEV_APP_URL ? [process.env.V0_DEV_APP_URL] : []),
          ...(process.env.V0_BUILD_URL ? [process.env.V0_BUILD_URL] : []),
          ...(process.env.V0_SANDBOX_URL ? [process.env.V0_SANDBOX_URL] : []),
        ]
      : []),
    ...(process.env.NODE_ENV === 'production'
      ? [
          ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
          ...(process.env.VERCEL_PROJECT_PRODUCTION_URL
            ? [`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`]
            : []),
        ]
      : []),
  ],
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
    // Reads the session from a signed cookie instead of the database on most requests.
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  ...(process.env.NODE_ENV === 'development'
    ? {
        advanced: {
          // Required by the cross-site v0 preview iframe. Without these
          // attributes, login succeeds but the next request appears signed out.
          defaultCookieAttributes: {
            sameSite: 'none' as const,
            secure: true,
          },
        },
      }
    : {}),
})
