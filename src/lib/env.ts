import 'server-only';
import { z } from 'zod';

const isLocal = (url: string) => ['localhost', '127.0.0.1'].includes(new URL(url).hostname);
const postgresUrl = z.url({ protocol: /^postgres(ql)?$/ });

const schema = z
  .object({
    NODE_ENV: z.string().default('development'),
    APP_URL: z
      .url({ protocol: /^https?$/, abort: true })
      .refine((url) => url.startsWith('https:') || isLocal(url), 'Use https')
      .transform((url) => new URL(url).origin),
    AUTH_SECRET: z.string().min(32),
    DATABASE_URL: postgresUrl,
    DATABASE_POOL_MAX: z.coerce.number().int().min(1).default(10),
    DATABASE_STATEMENT_TIMEOUT_MS: z.coerce.number().int().min(1).default(5000),
    SMTP_URL: z.url({ protocol: /^smtps?$/ }).optional(),
    EMAIL_FROM: z.string().optional(),
    TRUSTED_PROXY_HOPS: z.coerce.number().int().min(1).default(1),
  })
  .superRefine((env, context) => {
    if (env.NODE_ENV !== 'production') return;
    for (const name of ['SMTP_URL', 'EMAIL_FROM'] as const) {
      if (env[name]) continue;
      context.addIssue({
        code: 'custom',
        path: [name],
        message: 'Required in production, because new accounts must confirm their email address',
      });
    }
  });

export type Env = z.infer<typeof schema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  const set = Object.fromEntries(Object.entries(source).filter(([, value]) => value !== ''));
  const result = schema.safeParse(set);
  if (!result.success) {
    const problems = result.error.issues.map(
      (issue) => `  ${issue.path.join('.')}: ${issue.message}`,
    );
    throw new Error(`Invalid settings. See .env.example.\n${problems.join('\n')}`);
  }
  return result.data;
}

let env: Env | undefined;

// Read on first use, because the build runs without settings.
export function getEnv(): Env {
  env ??= parseEnv(process.env);
  return env;
}
