import { expect, it } from 'vitest';
import { path } from './path';

it('keeps addresses at the root of a domain', () => {
  expect(path('/', '/')).toBe('/');
  expect(path('/en/', '/')).toBe('/en/');
});
it('adds the subfolder with or without its last slash', () => {
  expect(path('/en/', '/bolsadevalores')).toBe('/bolsadevalores/en/');
  expect(path('favicon.svg', '/bolsadevalores/')).toBe('/bolsadevalores/favicon.svg');
});
