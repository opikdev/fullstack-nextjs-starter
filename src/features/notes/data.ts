import 'server-only';
import { and, desc, eq, lt } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db/client';
import { notes } from '@/db/schema';
import { requireUser } from '@/features/auth/user';
import type { NoteInput } from './schema';

const pageSize = 20;
const columns = { id: notes.id, title: notes.title, body: notes.body, updatedAt: notes.updatedAt };
const isId = (id: string) => z.uuid().safeParse(id).success;

export type Note = Pick<typeof notes.$inferSelect, keyof typeof columns>;

// Every function here finds the signed-in user itself, so no caller can reach another user's notes.
async function ownNote(id: string) {
  const user = await requireUser();
  return isId(id) ? and(eq(notes.id, id), eq(notes.userId, user.id)) : undefined;
}

export async function listNotes(before?: string): Promise<{ notes: Note[]; next?: string }> {
  const user = await requireUser();
  const older = before && isId(before) ? lt(notes.id, before) : undefined;
  const rows = await getDb()
    .select(columns)
    .from(notes)
    .where(and(eq(notes.userId, user.id), older))
    .orderBy(desc(notes.id))
    .limit(pageSize + 1);
  const page = rows.slice(0, pageSize);
  const last = page.at(-1);
  return rows.length > pageSize && last ? { notes: page, next: last.id } : { notes: page };
}

export async function getNote(id: string): Promise<Note | undefined> {
  const where = await ownNote(id);
  if (!where) return undefined;
  const [note] = await getDb().select(columns).from(notes).where(where);
  return note;
}

export async function createNote(input: NoteInput): Promise<void> {
  const user = await requireUser();
  await getDb()
    .insert(notes)
    .values({ ...input, userId: user.id });
}

export async function updateNote(id: string, input: NoteInput): Promise<boolean> {
  const where = await ownNote(id);
  if (!where) return false;
  const { rowCount } = await getDb().update(notes).set(input).where(where);
  return rowCount === 1;
}

export async function deleteNote(id: string): Promise<void> {
  const where = await ownNote(id);
  if (where) await getDb().delete(notes).where(where);
}
