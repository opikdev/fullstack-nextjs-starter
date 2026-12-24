import 'server-only';
import { eq, lt, sql } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { signInAttempts } from '@/db/schema';

const maxAttempts = 10;
const windowMinutes = 15;

// Counts before the password is checked, so parallel guesses can't slip past the limit.
export async function countSignInAttempt(email: string): Promise<boolean> {
  const db = getDb();
  const windowStart = sql`now() - make_interval(mins => ${windowMinutes})`;
  await db.delete(signInAttempts).where(lt(signInAttempts.startedAt, windowStart));
  const [row] = await db
    .insert(signInAttempts)
    .values({ email, count: 1 })
    .onConflictDoUpdate({
      target: signInAttempts.email,
      set: { count: sql`${signInAttempts.count} + 1` },
    })
    .returning({ count: signInAttempts.count });
  return row !== undefined && row.count <= maxAttempts;
}

export async function clearSignInAttempts(email: string): Promise<void> {
  await getDb().delete(signInAttempts).where(eq(signInAttempts.email, email));
}
