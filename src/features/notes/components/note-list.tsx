import Link from 'next/link';
import { listNotes } from '../data';

const dateFormat = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' });

export async function NoteList({ before }: { before?: string | undefined }) {
  const { notes, next } = await listNotes(before);
  if (notes.length === 0) {
    return (
      <p className="border-y border-border py-10">
        {before
          ? 'There are no older notes.'
          : 'You have no notes yet. Write your first one above.'}
      </p>
    );
  }
  return (
    <div className="space-y-6">
      <ul className="divide-y divide-border border-y border-border">
        {notes.map((note) => (
          <li key={note.id} className="py-4">
            <Link
              href={`/notes/${note.id}`}
              className="font-medium break-words text-primary underline-offset-4 hover:underline"
            >
              {note.title}
            </Link>
            <p className="text-sm text-muted-foreground">
              Updated{' '}
              <time dateTime={note.updatedAt.toISOString()}>
                {dateFormat.format(note.updatedAt)}
              </time>
            </p>
            {note.body && <p className="mt-1 line-clamp-2 break-words">{note.body}</p>}
          </li>
        ))}
      </ul>
      {next && (
        <Link href={`/notes?before=${next}`} className="underline underline-offset-4">
          Older notes
        </Link>
      )}
    </div>
  );
}
