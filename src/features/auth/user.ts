import 'server-only';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { getAuth } from './server';

export interface User {
  id: string;
  name: string;
  email: string;
}

// Checks the session in the database once per request. Returns only what pages may show.
export const getUser = cache(async (): Promise<User | null> => {
  // First, because it stops the build from running the rest without settings.
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({
    headers: requestHeaders,
    // KeepSignedIn renews it instead. A page would move the date in the database but not the cookie.
    query: { disableRefresh: true },
  });
  if (!session) return null;
  const { id, name, email } = session.user;
  return { id, name, email };
});

export async function requireUser(): Promise<User> {
  return (await getUser()) ?? redirect('/sign-in');
}
