import { expect, test } from 'vitest';
import { fixtureLogSearch } from '../scripts/fixture-log-search.ts';

test('plain fixture search treats punctuation literally', () => {
  expect(fixtureLogSearch(new URLSearchParams())('anything')).toBe(true);
  const matches = fixtureLogSearch(new URLSearchParams({ q: 'A|B' }));
  expect(matches('a|b')).toBe(true);
  expect(matches('a')).toBe(false);
});

test('fixture regex mode supports literal alternatives and rejects other syntax', () => {
  const search = (q: string) => fixtureLogSearch(new URLSearchParams({ q, regex: 'true' }));
  const matches = search('timed|selected');
  expect(matches('Timed out')).toBe(true);
  expect(matches('Item SELECTED')).toBe(true);
  expect(matches('unrelated')).toBe(false);
  for (const q of ['[', '.*', 'timed|']) expect(search(q)('timed')).toBe(false);
});
