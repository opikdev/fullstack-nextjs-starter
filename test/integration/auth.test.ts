import { describe, expect, it, vi } from 'vitest';
import {
  callAuth,
  cookieFrom,
  emailTo,
  followLink,
  newEmail,
  password,
  signIn,
  signUp,
} from '../helpers';

vi.mock('@/lib/email', { spy: true });

const session = async (cookie: string) =>
  (await callAuth('/get-session', undefined, { cookie })).json();

describe('sign-up', () => {
  it('needs a confirmed email address before sign-in works', async () => {
    const email = newEmail();
    await callAuth('/sign-up/email', { name: 'Ada', email, password });
    const early = await callAuth('/sign-in/email', { email, password });
    expect(early.status).toBe(403);
    expect(cookieFrom(early)).toBe('');

    const confirmed = await followLink(await emailTo(email, 'Confirm your email address'));
    expect(cookieFrom(confirmed)).toBe('');
    expect((await session(await signIn(email))).user.email).toBe(email);
  });

  it('answers the same way when the email address is taken, and tells its owner', async () => {
    const taken = await signUp();
    const body = { name: 'Eve', password: 'another-long-password' };
    const attempt = async (email: string) => {
      const response = await callAuth('/sign-up/email', { ...body, email });
      const { token, user } = await response.json();
      return [response.status, token, Object.keys(user), user.id[14]];
    };
    expect(await attempt(taken)).toEqual(await attempt(newEmail()));
    await emailTo(taken, 'You already have an account');
    await signIn(taken);
  });

  it('rejects short passwords', async () => {
    const response = await callAuth('/sign-up/email', {
      name: 'Ada',
      email: newEmail(),
      password: 'elevenchars',
    });
    expect(response.status).toBe(400);
  });
});

describe('sign-in', () => {
  it('sets a cookie that scripts cannot read', async () => {
    const email = await signUp();
    const response = await callAuth('/sign-in/email', { email, password });
    const [cookie] = response.headers.getSetCookie();
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
  });

  it('rejects requests from other sites', async () => {
    const email = await signUp();
    const headers = { origin: 'https://evil.example' };
    expect((await callAuth('/sign-in/email', { email, password }, { headers })).status).toBe(403);
  });

  it('limits guesses at one account, even from many addresses at once', async () => {
    const email = await signUp();
    const guesses = await Promise.all(
      Array.from({ length: 15 }, () =>
        callAuth('/sign-in/email', { email: email.toUpperCase(), password: 'wrong-password' }),
      ),
    );
    expect(guesses.filter((guess) => guess.status === 401)).toHaveLength(10);
    expect(guesses.filter((guess) => guess.status === 429)).toHaveLength(5);
    expect((await callAuth('/sign-in/email', { email, password })).status).toBe(429);
  });

  it('forgets wrong guesses after a successful sign-in', async () => {
    const email = await signUp();
    for (let round = 0; round < 2; round += 1) {
      for (let guess = 0; guess < 9; guess += 1) {
        await callAuth('/sign-in/email', { email, password: 'wrong-password' });
      }
      await signIn(email);
    }
  });

  it('limits one address, whatever client address header it sends', async () => {
    const statuses: number[] = [];
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await callAuth(
        '/sign-in/email',
        { email: newEmail(), password },
        {
          ip: `198.51.100.${attempt}, 203.0.113.7`,
          headers: { 'x-client-ip': `198.51.100.${attempt}` },
        },
      );
      statuses.push(response.status);
    }
    expect(statuses).toEqual([401, 401, 401, 429, 429]);
  });
});

describe('password reset', () => {
  it('sets the new password, ends every session, and lifts the guess limit', async () => {
    const email = await signUp();
    const cookie = await signIn(email);
    for (let guess = 0; guess < 11; guess += 1) {
      await callAuth('/sign-in/email', { email, password: 'wrong-password' });
    }
    await callAuth('/request-password-reset', { email, redirectTo: '/reset-password' });
    const landing = await followLink(await emailTo(email, 'Reset your password'));
    const token = new URL(landing.headers.get('location') ?? '', 'http://x').searchParams.get(
      'token',
    );
    const newPassword = 'a-brand-new-password';
    expect((await callAuth('/reset-password', { token, newPassword })).status).toBe(200);
    expect(await session(cookie)).toBeNull();
    await signIn(email, newPassword);
    expect((await callAuth('/reset-password', { token, newPassword })).status).toBe(400);
  });

  it('answers the same way for an unknown address, and sends nothing', async () => {
    const { sendEmailLater } = await import('@/lib/email');
    const known = await signUp();
    const answers = [];
    for (const email of [known, newEmail()]) {
      const response = await callAuth('/request-password-reset', { email });
      answers.push([response.status, await response.json()]);
      if (email !== known) {
        const sent = vi.mocked(sendEmailLater).mock.calls.filter(([{ to }]) => to === email);
        expect(sent).toEqual([]);
      }
    }
    expect(answers[0]).toEqual(answers[1]);
  });

  it('refuses to send people to another site', async () => {
    const response = await callAuth('/request-password-reset', {
      email: await signUp(),
      redirectTo: 'https://evil.example/reset',
    });
    expect(response.status).toBe(403);
  });
});

describe('sessions', () => {
  it('ends the other sessions when the password changes', async () => {
    const email = await signUp();
    const [here, elsewhere] = [await signIn(email), await signIn(email)];
    const changed = await callAuth(
      '/change-password',
      {
        currentPassword: password,
        newPassword: 'a-brand-new-password',
        revokeOtherSessions: true,
      },
      { cookie: here },
    );
    expect(changed.status).toBe(200);
    expect(await session(elsewhere)).toBeNull();
    expect((await session(cookieFrom(changed))).user.email).toBe(email);
  });

  it('ends the session on the server at sign-out', async () => {
    const cookie = await signIn(await signUp());
    await callAuth('/sign-out', {}, { cookie });
    expect(await session(cookie)).toBeNull();
  });
});
