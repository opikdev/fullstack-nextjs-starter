import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as actions from '@/features/notes/actions';
import * as data from '@/features/notes/data';
import { signIn, signUp } from '../helpers';

let cookie = '';
vi.mock('next/headers', () => ({ headers: async () => new Headers({ cookie }) }));
vi.mock('next/cache', () => ({ refresh: vi.fn() }));
vi.mock('@/lib/email', () => ({ sendEmailLater: vi.fn() }));

let ada = '';
let eve = '';

function form(fields: Record<string, string>) {
  const body = new FormData();
  for (const [name, value] of Object.entries(fields)) body.set(name, value);
  return body;
}

async function addNote(title: string) {
  expect(await actions.createNote({}, form({ title, body: 'Text' }))).toEqual({ saved: true });
  const [note] = (await data.listNotes()).notes;
  if (!note) throw new Error('No note was saved');
  return note;
}

beforeEach(async () => {
  ada = await signIn(await signUp());
  eve = await signIn(await signUp());
  cookie = ada;
});

describe('signed out', () => {
  it('sends every read and write to sign-in', async () => {
    const { id } = await addNote('Private');
    cookie = '';
    const input = form({ title: 'New', body: '' });
    const calls = [
      () => data.listNotes(),
      () => data.getNote(id),
      () => actions.createNote({}, input),
      () => actions.updateNote(id, {}, input),
      () => actions.deleteNote(id),
    ];
    for (const call of calls) await expect(call()).rejects.toThrow('NEXT_REDIRECT');
    cookie = ada;
    expect((await data.getNote(id))?.title).toBe('Private');
  });
});

describe('another user’s note', () => {
  it('cannot be read, changed, or deleted', async () => {
    const { id } = await addNote('Private');
    cookie = eve;
    expect((await data.listNotes()).notes).toEqual([]);
    expect(await data.getNote(id)).toBeUndefined();
    const result = await actions.updateNote(id, {}, form({ title: 'Taken', body: '' }));
    expect(result.message).toBe('This note no longer exists.');
    await expect(actions.deleteNote(id)).rejects.toThrow('NEXT_REDIRECT');
    cookie = ada;
    expect((await data.getNote(id))?.title).toBe('Private');
  });
});

describe('own notes', () => {
  it('can be changed and deleted', async () => {
    const { id } = await addNote('Draft');
    await actions.updateNote(id, {}, form({ title: '  Final  ', body: 'Done' }));
    expect(await data.getNote(id)).toMatchObject({ title: 'Final', body: 'Done' });
    await expect(actions.deleteNote(id)).rejects.toThrow('NEXT_REDIRECT');
    expect(await data.getNote(id)).toBeUndefined();
  });

  it('explains invalid input and keeps what was typed', async () => {
    const state = await actions.createNote({}, form({ title: ' ', body: 'Keep me' }));
    expect(state.errors).toEqual({ title: 'Give the note a title.' });
    expect(state.values?.body).toBe('Keep me');
    expect((await data.listNotes()).notes).toEqual([]);
  });

  it('come in pages, newest first, with none missing', async () => {
    for (let index = 0; index < 23; index += 1) {
      await data.createNote({ title: `Note ${index}`, body: '' });
    }
    const first = await data.listNotes();
    const second = await data.listNotes(first.next);
    expect([first.notes.length, second.notes.length, second.next]).toEqual([20, 3, undefined]);
    const titles = [...first.notes, ...second.notes].map((note) => note.title);
    expect(titles).toEqual(Array.from({ length: 23 }, (_, index) => `Note ${22 - index}`));
  });

  it('are not found by an ID that is not one', async () => {
    expect(await data.getNote("1' or true")).toBeUndefined();
    expect((await data.listNotes('nonsense')).notes).toEqual([]);
  });
});
