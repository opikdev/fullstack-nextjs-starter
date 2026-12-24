import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { PageHeading } from '@/components/page-heading';
import { updateNote } from '@/features/notes/actions';
import { DeleteNote } from '@/features/notes/components/delete-note';
import { NoteForm } from '@/features/notes/components/note-form';
import { getNote } from '@/features/notes/data';

export const metadata: Metadata = { title: 'Edit note' };

async function EditNote({ params }: Pick<PageProps<'/notes/[id]'>, 'params'>) {
  const note = await getNote((await params).id);
  if (!note) notFound();
  return (
    <>
      <NoteForm
        action={updateNote.bind(null, note.id)}
        submitLabel="Save changes"
        savedMessage="Changes saved."
        note={{ title: note.title, body: note.body }}
      />
      <DeleteNote id={note.id} title={note.title} />
    </>
  );
}

export default function NotePage({ params }: PageProps<'/notes/[id]'>) {
  return (
    <>
      <PageHeading>Edit note</PageHeading>
      <Suspense fallback={<p role="status">Loading your note…</p>}>
        <EditNote params={params} />
      </Suspense>
    </>
  );
}
