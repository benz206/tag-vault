'use client';

import { useOptimistic, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import SortSelect from '@/components/SortSelect';
import { CONTROL_CLASSES } from '@/components/buttons';
import {
  SEARCH_SORTS,
  changeSearch,
  searchUrl,
  type SearchState
} from '@/lib/searchParams';

const FILTERS = [
  { key: 'sharedOnly', label: 'Shared only' },
  { key: 'hasEmbed', label: 'Has embed' }
] as const;

export default function SearchControls({ search }: { search: SearchState }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [shown, setShown] = useOptimistic(search);

  function update(change: Parameters<typeof changeSearch>[1]) {
    const next = changeSearch(shown, change);
    startTransition(() => {
      setShown(next);
      router.push(searchUrl(next), { scroll: false });
    });
  }

  return (
    <>
      {FILTERS.map(({ key, label }) => (
        <label key={key} className={`${CONTROL_CLASSES} cursor-pointer px-3`}>
          <input
            type="checkbox"
            checked={shown[key]}
            onChange={(e) => update({ [key]: e.target.checked })}
            className="size-3.5 accent-(--ctp-mauve)"
          />
          {label}
        </label>
      ))}
      <SortSelect
        sorts={SEARCH_SORTS}
        value={shown.sort}
        onChange={(sort) => update({ sort })}
      />
    </>
  );
}
