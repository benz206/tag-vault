'use client';

import { useSearch } from '@/components/SearchProvider';
import SortSelect from '@/components/SortSelect';
import { CONTROL_CLASSES } from '@/components/buttons';
import { SEARCH_SORTS } from '@/lib/searchParams';

const FILTERS = [
  { key: 'sharedOnly', label: 'Shared only' },
  { key: 'hasEmbed', label: 'Has embed' }
] as const;

export default function SearchControls() {
  const { search, navigate } = useSearch();

  return (
    <>
      {FILTERS.map(({ key, label }) => (
        <label key={key} className={`${CONTROL_CLASSES} cursor-pointer px-3`}>
          <input
            type="checkbox"
            checked={search[key]}
            onChange={(e) => navigate({ [key]: e.target.checked }, 'push')}
            className="size-3.5 accent-(--ctp-mauve)"
          />
          {label}
        </label>
      ))}
      <SortSelect
        sorts={SEARCH_SORTS}
        value={search.sort}
        onChange={(sort) => navigate({ sort }, 'push')}
      />
    </>
  );
}
