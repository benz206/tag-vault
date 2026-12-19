'use client';

import { useRef, useState, type ReactNode } from 'react';
import type { TagListItem } from '@tag-vault/db';
import Pagination, { PAGE_SIZE } from '@/components/Pagination';
import SortSelect from '@/components/SortSelect';
import TagListView from '@/components/TagListView';
import { buttonClass } from '@/components/buttons';
import { useTaglistPrefs, type SortKey } from '@/components/useTaglistPrefs';
import { TAG_SORTS } from '@/utils';

function sortTags(tags: TagListItem[], sort: SortKey): TagListItem[] {
  const time = (tag: TagListItem) => new Date(tag.created_at).getTime();
  switch (sort) {
    case 'uses':
      return [...tags].sort((a, b) => b.uses - a.uses);
    case 'newest':
      return [...tags].sort((a, b) => time(b) - time(a));
    case 'oldest':
      return [...tags].sort((a, b) => time(a) - time(b));
    case 'name':
      return [...tags].sort((a, b) => a.tag_name.localeCompare(b.tag_name));
    default:
      return tags;
  }
}

type TaglistProps = {
  tags: TagListItem[];
  summary?: ReactNode;
  defaultSortLabel: string;
  emptyMessage?: string;
};

export default function Taglist({
  tags,
  summary,
  defaultSortLabel,
  emptyMessage
}: TaglistProps) {
  const [prefs, setPrefs] = useTaglistPrefs();
  const [page, setPage] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const sorted = sortTags(tags, prefs.sort);
  const pageCount = Math.ceil(sorted.length / PAGE_SIZE);
  const pageTags = sorted.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  function goToPage(next: number) {
    setPage(next);
    listRef.current?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <div ref={listRef} className="scroll-mt-24">
      <TagListView
        tags={pageTags}
        summary={summary}
        controls={
          <SortSelect
            sorts={[{ key: 'default', label: defaultSortLabel }, ...TAG_SORTS]}
            value={prefs.sort}
            onChange={(sort) => {
              setPrefs({ sort });
              setPage(0);
            }}
          />
        }
        emptyMessage={emptyMessage}
      />
      {pageCount > 1 && (
        <Pagination page={page + 1} pageCount={pageCount}>
          <button
            type="button"
            onClick={() => goToPage(page - 1)}
            disabled={page === 0}
            className={buttonClass('secondary', 'sm')}
          >
            Previous
          </button>
          <button
            type="button"
            onClick={() => goToPage(page + 1)}
            disabled={page >= pageCount - 1}
            className={buttonClass('secondary', 'sm')}
          >
            Next
          </button>
        </Pagination>
      )}
    </div>
  );
}
