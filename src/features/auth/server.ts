import 'server-only';
import { randomUUID } from 'node:crypto';
import { drizzleAdapter } from '@better-auth/drizzle-adapter';
import { betterAuth } from 'better-auth';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { getDb } from '@/db/client';
import * as schema from '@/db/schema';
import { appName } from '@/lib/app';
import { sendEmailLater } from '@/lib/email';
import { getEnv } from '@/lib/env';
import { clearSignInAttempts, countSignInAttempt } from './sign-in-limit';

export const clientIpHeader = 'x-client-ip';

const day = 60 * 60 * 24;

function createAuth() {
  const env = getEnv();
  return betterAuth({
    appName,
    baseURL: env.APP_URL,
    secret: env.AUTH_SECRET,
    database: drizzleAdapter(getDb(), { provider: 'pg', usePlural: true, schema }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      requireEmailVerification: true,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) =>
        sendEmailLater({
          to: user.email,
          subject: 'Reset your password',
          text: 'Use this link within one hour to choose a new password. If you did not ask for it, ignore this email.',
          action: { label: 'Reset password', url },
        }),
      onPasswordReset: async ({ user }) => clearSignInAttempts(user.email),
      onExistingUserSignUp: async ({ user }) =>
        sendEmailLater({
          to: user.email,
          subject: 'You already have an account',
          text: `Someone tried to create a ${appName} account with your email address. If it was you, sign in instead. If not, ignore this email.`,
          action: { label: 'Sign in', url: `${env.APP_URL}/sign-in` },
        }),
    },
    emailVerification: {
      sendOnSignIn: true,
      // Off, so someone who confirms an address they didn't register isn't signed in to that account.
      autoSignInAfterVerification: false,
      sendVerificationEmail: async ({ user, url }) =>
        sendEmailLater({
          to: user.email,
          subject: 'Confirm your email address',
          text: `Use this link within one hour to finish creating your ${appName} account. If you did not create one, ignore this email.`,
          action: { label: 'Confirm email address', url },
        }),
    },
    session: { expiresIn: 7 * day, updateAge: day },
    rateLimit: { enabled: true, storage: 'database' },
    advanced: {
      // Better Auth skips this check in tests unless it's set.
      disableOriginCheck: false,
      // Sign-up answers with a made-up ID when the email is taken. Real IDs must look the same.
      database: { generateId: () => randomUUID() },
      ipAddress: { ipAddressHeaders: [clientIpHeader] },
    },
    hooks: {
      before: createAuthMiddleware(async (context) => {
        const email = context.path === '/sign-in/email' && context.body?.email;
        if (typeof email !== 'string') return;
        if (!(await countSignInAttempt(email.toLowerCase()))) {
          throw new APIError('TOO_MANY_REQUESTS', {
            code: 'TOO_MANY_ATTEMPTS',
            message: 'Too many attempts. Wait 15 minutes, or reset your password.',
          });
        }
      }),
      after: createAuthMiddleware(async (context) => {
        const user = context.path === '/sign-in/email' && context.context.newSession?.user;
        if (user) await clearSignInAttempts(user.email);
      }),
    },
  });
}

let auth: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  auth ??= createAuth();
  return auth;
}
