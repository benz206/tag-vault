import type { SearchOptions, SearchSort } from '@tag-vault/db';
import { MAX_QUERY_LENGTH } from '@/lib/search';
import { TAG_SORTS } from '@/utils';

const PAGE_PATTERN = /^[1-9]\d{0,5}$/;

export type RawSearchParams = Record<string, string | string[] | undefined>;

export type SearchState = Omit<SearchOptions, 'pageSize'>;

export type SearchChange = Partial<Omit<SearchState, 'page'>>;

export const SEARCH_SORTS: { key: SearchSort; label: string }[] = [
  { key: 'relevance', label: 'Relevance' },
  ...TAG_SORTS
];

export function parseSearchParams(raw: RawSearchParams): SearchState {
  const read = (name: string) => [raw[name]].flat()[0] ?? '';
  const sort = SEARCH_SORTS.find(({ key }) => key === read('sort'));
  const page = read('page');
  return {
    query: read('q').trim().slice(0, MAX_QUERY_LENGTH),
    sort: sort?.key ?? 'relevance',
    page: PAGE_PATTERN.test(page) ? Number(page) : 1,
    sharedOnly: read('shared') === '1',
    hasEmbed: read('embed') === '1'
  };
}

export function changeSearch(
  state: SearchState,
  change: SearchChange
): SearchState {
  return { ...state, ...change, page: 1 };
}

export function searchUrl(state: SearchState): string {
  const params = new URLSearchParams();
  if (state.query) params.set('q', state.query);
  if (state.sort !== 'relevance') params.set('sort', state.sort);
  if (state.sharedOnly) params.set('shared', '1');
  if (state.hasEmbed) params.set('embed', '1');
  if (state.page > 1) params.set('page', String(state.page));
  return params.size > 0 ? `/search?${params}` : '/search';
}
