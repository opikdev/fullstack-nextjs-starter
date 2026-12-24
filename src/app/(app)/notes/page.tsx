import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeading } from '@/components/page-heading';
import { createNote } from '@/features/notes/actions';
import { NoteForm } from '@/features/notes/components/note-form';
import { NoteList } from '@/features/notes/components/note-list';
import { firstValue } from '@/lib/search-params';

export const metadata: Metadata = { title: 'Your notes' };

async function Notes({ searchParams }: Pick<PageProps<'/notes'>, 'searchParams'>) {
  return <NoteList before={firstValue((await searchParams).before)} />;
}

export default function NotesPage({ searchParams }: PageProps<'/notes'>) {
  return (
    <>
      <PageHeading>Your notes</PageHeading>
      <NoteForm action={createNote} submitLabel="Add note" savedMessage="Note added." />
      <Suspense fallback={<p role="status">Loading your notes…</p>}>
        <Notes searchParams={searchParams} />
      </Suspense>
    </>
  );
}
