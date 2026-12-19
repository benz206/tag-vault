import { describe, expect, test } from 'bun:test';
import {
  changeSearch,
  parseSearchParams,
  searchUrl,
  type SearchState
} from './searchParams';

const defaults: SearchState = {
  query: '',
  sort: 'relevance',
  page: 1,
  sharedOnly: false,
  hasEmbed: false
};

const filtered: SearchState = {
  query: 'embed',
  sort: 'newest',
  page: 3,
  sharedOnly: true,
  hasEmbed: true
};

describe('parseSearchParams', () => {
  test('missing params fall back to the defaults', () => {
    expect(parseSearchParams({})).toEqual(defaults);
  });

  test('trims and shortens the query', () => {
    expect(parseSearchParams({ q: '  ticket ' }).query).toBe('ticket');
    expect(parseSearchParams({ q: 'a'.repeat(40) }).query).toHaveLength(30);
  });

  test('uses the first of repeated params', () => {
    expect(
      parseSearchParams({ q: ['embed', 'poll'], page: ['2', '9'] })
    ).toEqual({ ...defaults, query: 'embed', page: 2 });
  });

  test.each(['', '0', '-1', '1.5', '2abc', 'NaN', '1e9', '9'.repeat(30)])(
    'page %p becomes page 1',
    (page) => {
      expect(parseSearchParams({ page }).page).toBe(1);
    }
  );

  test.each(['', 'USES', 'toString', '$where'])(
    'unknown sort %p becomes relevance',
    (sort) => {
      expect(parseSearchParams({ sort }).sort).toBe('relevance');
    }
  );
});

describe('searchUrl', () => {
  test('leaves out defaults', () => {
    expect(searchUrl(defaults)).toBe('/search');
    expect(searchUrl({ ...defaults, query: 'embed' })).toBe('/search?q=embed');
  });

  test.each([
    filtered,
    { ...defaults, query: 'a&sort=name #50% {é}' },
    { ...defaults, sort: 'uses' as const, hasEmbed: true }
  ])('parses back to the same search: %j', (state) => {
    const params = new URL(searchUrl(state), 'https://tagvault.test')
      .searchParams;
    expect(parseSearchParams(Object.fromEntries(params))).toEqual(state);
  });
});

test('changing a search keeps the rest of it and returns to page 1', () => {
  expect(changeSearch(filtered, { query: 'poll' })).toEqual({
    ...filtered,
    query: 'poll',
    page: 1
  });
  expect(changeSearch(filtered, { sharedOnly: false })).toEqual({
    ...filtered,
    sharedOnly: false,
    page: 1
  });
});
