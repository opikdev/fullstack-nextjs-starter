import { eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getDb } from '@/db/client';
import { accounts, notes, sessions, users } from '@/db/schema';
import { deleteAccount } from '@/features/account/actions';
import { getUser } from '@/features/auth/user';
import { createNote } from '@/features/notes/actions';
import { sendEmailLater } from '@/lib/email';
import { callAuth, choosePassword, emailTo, password, signIn, signUp } from '../helpers';

let cookie = '';
vi.mock('next/headers', () => ({ headers: async () => new Headers({ cookie }) }));
vi.mock('next/cache', () => ({ refresh: vi.fn() }));
vi.mock('@/lib/email', () => ({ sendEmailLater: vi.fn() }));

function form(fields: Record<string, string>) {
  const body = new FormData();
  for (const [name, value] of Object.entries(fields)) body.set(name, value);
  return body;
}

let email = '';

beforeEach(async () => {
  email = await signUp();
  cookie = await signIn(email);
});

describe('deleting an account', () => {
  it('removes the user, their data, and every session', async () => {
    const elsewhere = await signIn(email);
    const id = (await getUser())?.id ?? '';
    await createNote({}, form({ title: 'Mine', body: '' }));

    expect(await deleteAccount({}, form({ password }))).toEqual({ deleted: true });

    for (const table of [notes, sessions, accounts]) {
      expect(await getDb().select().from(table).where(eq(table.userId, id))).toEqual([]);
    }
    expect(await getDb().select().from(users).where(eq(users.id, id))).toEqual([]);
    expect(await getUser()).toBeNull();
    cookie = elsewhere;
    expect(await getUser()).toBeNull();
    expect((await callAuth('/sign-in/email', { email, password })).status).toBe(401);
  });

  it('leaves other people alone, and frees the email address', async () => {
    const mine = cookie;
    const other = await signIn(await signUp());
    expect(await deleteAccount({}, form({ password }))).toEqual({ deleted: true });
    cookie = other;
    expect(await getUser()).not.toBeNull();

    // So the helper finds the new email, not the link of the deleted account.
    vi.mocked(sendEmailLater).mockClear();
    await signUp(email);
    cookie = await signIn(email);
    expect((await getUser())?.email).toBe(email);
    cookie = mine;
    expect(await getUser()).toBeNull();
  });

  it('turns off a reset link that was already sent', async () => {
    await callAuth('/request-password-reset', { email, redirectTo: '/reset-password' });
    const link = await emailTo(email, 'Reset your password');
    expect(await deleteAccount({}, form({ password }))).toEqual({ deleted: true });
    expect((await choosePassword(link, 'a-brand-new-password')).status).toBe(400);
  });

  it('needs the right password', async () => {
    const attempts = [
      [form({}), 'Enter your password.'],
      [form({ password: '' }), 'Enter your password.'],
      [form({ password: 'x'.repeat(129) }), 'Enter your password.'],
      [form({ password: 'wrong-password' }), 'That password is wrong.'],
    ] as const;
    for (const [input, message] of attempts) {
      expect(await deleteAccount({}, input)).toEqual({ message });
    }
    expect((await getUser())?.email).toBe(email);
  });

  it('needs a session', async () => {
    const mine = cookie;
    cookie = '';
    await expect(deleteAccount({}, form({ password }))).rejects.toThrow('NEXT_REDIRECT');
    cookie = mine;
    expect((await getUser())?.email).toBe(email);
  });

  it('shares its guesses with sign-in', async () => {
    const guess = () => deleteAccount({}, form({ password: 'wrong-password' }));
    const guesses = await Promise.all(Array.from({ length: 11 }, guess));
    const blocked = { message: 'Too many attempts. Wait 15 minutes, then try again.' };
    expect(guesses.filter(({ message }) => message === blocked.message)).toHaveLength(1);
    expect(await deleteAccount({}, form({ password }))).toEqual(blocked);
    expect((await callAuth('/sign-in/email', { email, password })).status).toBe(429);
  });

  it('is never blocked by a table that points to users', async () => {
    // 'a' and 'r' mean NO ACTION and RESTRICT, which make Postgres refuse to delete the user.
    const { rows } = await getDb().execute(
      sql`select conname from pg_constraint where contype = 'f' and confrelid = 'public.users'::regclass and confdeltype in ('a', 'r')`,
    );
    expect(rows).toEqual([]);
  });
});
