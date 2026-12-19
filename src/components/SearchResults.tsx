import type { ReactNode } from 'react';
import Link from 'next/link';
import type { TagListItem } from '@tag-vault/db';
import Pagination, { PAGE_SIZE } from '@/components/Pagination';
import SearchControls from '@/components/SearchControls';
import TagListView from '@/components/TagListView';
import { buttonClass } from '@/components/buttons';
import { changeSearch, searchUrl, type SearchState } from '@/lib/searchParams';

export default function SearchResults({
  search,
  tags,
  total
}: {
  search: SearchState;
  tags: TagListItem[];
  total: number;
}) {
  const { query, page } = search;
  const pageCount = Math.ceil(total / PAGE_SIZE);

  return (
    <>
      <TagListView
        tags={tags}
        summary={`${total.toLocaleString()} ${
          total === 1 ? 'result' : 'results'
        } for “${query}”`}
        controls={<SearchControls search={search} />}
        emptyMessage={
          total === 0 ? (
            <EmptyMessage
              text={`No tags match “${query}” with these filters.`}
              action="Clear filters"
              target={changeSearch(search, {
                sharedOnly: false,
                hasEmbed: false
              })}
            />
          ) : (
            <EmptyMessage
              text={`Page ${page.toLocaleString()} is past the end of these results.`}
              action="Go to the last page"
              target={{ ...search, page: pageCount }}
            />
          )
        }
      />
      {tags.length > 0 && pageCount > 1 && (
        <Pagination page={page} pageCount={pageCount}>
          <PageLink
            target={{ ...search, page: page - 1 }}
            disabled={page === 1}
          >
            Previous
          </PageLink>
          <PageLink
            target={{ ...search, page: page + 1 }}
            disabled={page === pageCount}
          >
            Next
          </PageLink>
        </Pagination>
      )}
    </>
  );
}

function EmptyMessage({
  text,
  action,
  target
}: {
  text: string;
  action: string;
  target: SearchState;
}) {
  return (
    <>
      <p className="mb-4">{text}</p>
      <PageLink target={target}>{action}</PageLink>
    </>
  );
}

function PageLink({
  target,
  disabled = false,
  children
}: {
  target: SearchState;
  disabled?: boolean;
  children: ReactNode;
}) {
  const className = buttonClass('secondary', 'sm');
  if (disabled) {
    return (
      <span aria-disabled="true" className={`${className} opacity-40`}>
        {children}
      </span>
    );
  }
  return (
    <Link href={searchUrl(target)} prefetch={false} className={className}>
      {children}
    </Link>
  );
}
