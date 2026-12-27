import { expect, it } from 'vitest';
import { en } from './en';
import { es } from './es';
import { LICENSES, PORTRAITS } from './portraits';
import { SOURCES } from './sources';

it('has one entry per person in both languages', () => {
  expect(PORTRAITS).toHaveLength(es.people.list.length);
  expect(PORTRAITS).toHaveLength(en.people.list.length);
});
it('credits the author of every picture that is not in the public domain', () => {
  for (const p of PORTRAITS) if (p && LICENSES[p.license]) expect(p.author).toBeTruthy();
});
it('backs every chapter that states real facts', () => {
  expect([...new Set(SOURCES.map((s) => s.chapter))]).toEqual(['history', 'journey', 'funds', 'crashes', 'people']);
});
