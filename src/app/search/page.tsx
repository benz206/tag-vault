import type { Metadata } from 'next';
import { findDiscoverTags, searchTags } from '@tag-vault/db';
import TagTabs from '@/components/TagTabs';
import SearchBox from '@/components/SearchBox';
import SearchProvider from '@/components/SearchProvider';
import SearchResults from '@/components/SearchResults';
import { PAGE_SIZE } from '@/components/Pagination';
import { withOwners } from '@/lib/owners';
import { allowSearch } from '@/lib/rateLimit';
import { parseSearchParams, type RawSearchParams } from '@/lib/searchParams';

type SearchParams = Promise<RawSearchParams>;

export async function generateMetadata({
  searchParams
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const { query } = parseSearchParams(await searchParams);
  return { title: query ? `${query} · Search` : 'Search' };
}

export default async function SearchPage({
  searchParams
}: {
  searchParams: SearchParams;
}) {
  const search = parseSearchParams(await searchParams);
  const { query } = search;
  const filtered = search.sharedOnly || search.hasEmbed;
  const limited = query ? !(await allowSearch()) : false;
  const [results, discover] = await Promise.all([
    query && !limited
      ? searchTags({ ...search, pageSize: PAGE_SIZE }).then(
          async ({ tags, total }) => ({ tags: await withOwners(tags), total })
        )
      : null,
    query
      ? null
      : findDiscoverTags().then(async ({ popular, newest }) => {
          const listed = await withOwners([...popular, ...newest]);
          return {
            popular: listed.slice(0, popular.length),
            newest: listed.slice(popular.length)
          };
        })
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-16 pb-20 sm:px-6 lg:pt-20">
      <h1 className="text-4xl tracking-[-0.03em] sm:text-5xl">Search tags</h1>
      <p className="mt-3 text-xl text-muted">
        Matches tag names, descriptions, and content.
      </p>
      <SearchProvider search={search}>
        <SearchBox />
        <div className="mt-12">
          {limited ? (
            <div className="rounded-xl border border-dashed border-line-strong bg-surface px-4 py-12 text-center text-sm text-muted">
              You&apos;re searching too quickly. Wait a minute and try again.
            </div>
          ) : discover ? (
            <TagTabs
              tabs={[
                { key: 'popular', label: 'Most used', tags: discover.popular },
                { key: 'newest', label: 'Newest', tags: discover.newest }
              ]}
            />
          ) : results && (results.total > 0 || filtered) ? (
            <SearchResults search={search} {...results} />
          ) : (
            <div className="rounded-xl border border-dashed border-line-strong bg-surface px-4 py-12 text-center text-sm text-muted">
              No tags match “{query}”. Try a shorter or more general keyword, or
              one of the suggestions above.
            </div>
          )}
        </div>
      </SearchProvider>
    </div>
  );
}
