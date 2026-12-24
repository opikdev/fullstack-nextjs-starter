import { describe, expect, it } from 'vitest';
import { parseEnv } from '@/lib/env';

const valid = {
  NODE_ENV: 'production',
  APP_URL: 'https://notes.example/',
  AUTH_SECRET: 'x'.repeat(32),
  DATABASE_URL: 'postgres://user:secret@db:5432/app',
  SMTP_URL: 'smtps://user:secret@mail.example',
  EMAIL_FROM: 'Notes <notes@notes.example>',
};

describe('settings', () => {
  it('reads valid ones and fills in defaults', () => {
    expect(parseEnv({ ...valid, DATABASE_POOL_MAX: '' })).toMatchObject({
      APP_URL: 'https://notes.example',
      DATABASE_POOL_MAX: 10,
      TRUSTED_PROXY_HOPS: 1,
    });
  });

  it.each([
    ['APP_URL', 'http://notes.example', 'Use https'],
    ['APP_URL', 'notes', 'APP_URL'],
    ['AUTH_SECRET', 'short', 'AUTH_SECRET'],
    ['DATABASE_URL', 'mysql://db/app', 'DATABASE_URL'],
    ['SMTP_URL', '', 'Required in production'],
    ['EMAIL_FROM', '', 'Required in production'],
  ])('rejects %s=%s without printing secrets', (name, value, message) => {
    const parse = () => parseEnv({ ...valid, [name]: value });
    expect(parse).toThrow(message);
    expect(parse).not.toThrow('secret');
  });

  it('allows http on this machine, and no email server in development', () => {
    const { SMTP_URL: _, ...rest } = valid;
    const env = { ...rest, NODE_ENV: 'development', APP_URL: 'http://localhost:3000' };
    expect(parseEnv(env).SMTP_URL).toBeUndefined();
  });
});
