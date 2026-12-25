import 'server-only';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { users } from '@/db/schema';
import { checkPassword, requireUser } from '@/features/auth/user';

// Every table with a user's data points to `users` and cascades, so this removes all of it.
export async function deleteAccount(
  password: string,
): Promise<'deleted' | 'wrong-password' | 'too-many'> {
  const user = await requireUser();
  const check = await checkPassword(user.email, password);
  if (check !== 'correct') return check;
  await getDb().delete(users).where(eq(users.id, user.id));
  return 'deleted';
}
