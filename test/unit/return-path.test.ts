import { expect, it } from 'vitest';
import { safeReturnPath } from '@/features/auth/return-path';

it.each([
  ['/notes/1?before=2', '/notes/1?before=2'],
  ['/settings', '/settings'],
  ['https://evil.example', '/notes'],
  ['//evil.example', '/notes'],
  ['/\\evil.example', '/notes'],
  ['/.//evil.example', '/notes'],
  ['/a/..//evil.example', '/notes'],
  ['/%2e//evil.example', '/notes'],
  ['/.\\\\evil.example', '/notes'],
  ['/\t/evil.example', '/notes'],
  ['javascript:alert(1)', '/notes'],
  ['', '/notes'],
  [undefined, '/notes'],
])('%s goes to %s', (path, expected) => {
  expect(safeReturnPath(path)).toBe(expected);
});
