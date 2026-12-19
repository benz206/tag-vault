import type { Document, Filter } from 'mongodb';
import { unstable_cache } from 'next/cache';
import { getDb } from './client';
import { toIso, toTagData, toTagSummary } from './mappers';
import {
  getHiddenTagIds,
  getRemovedTagIds,
  isTagHidden,
  isTagRemoved,
  removeTag
} from './moderation';
import type {
  SearchOptions,
  SearchResults,
  SearchSort,
  Statistics,
  TagData,
  TagSummary
} from './types';
import {
  PLACEHOLDER_CONTENT,
  visibleTagFilter,
  type ExcludedTagIds
} from './visibility';

export const TAG_SUMMARY_PROJECTION = {
  _id: 0,
  id: 1,
  created_at: 1,
  tag_name: 1,
  nsfw: 1,
  owner_id: 1,
  uses: 1,
  description: 1,
  restricted: 1,
  shared: 1,
  deleted: 1,
  safe: 1
} as const;

export const EXCLUDED_TAGS_CACHE_TAG = 'excluded-tag-ids';

const excludedTagIds = unstable_cache(
  async (): Promise<ExcludedTagIds> => {
    const [removed, hidden] = await Promise.all([
      getRemovedTagIds(),
      getHiddenTagIds()
    ]);
    return { removed, hidden };
  },
  [EXCLUDED_TAGS_CACHE_TAG],
  { tags: [EXCLUDED_TAGS_CACHE_TAG], revalidate: 3600 }
);

async function publicFilter(): Promise<Filter<Document>> {
  return visibleTagFilter(await excludedTagIds());
}

async function tags() {
  return (await getDb()).collection('Tags');
}

export async function findTag(id: number): Promise<TagData | 'removed' | null> {
  const collection = await tags();
  const [removed, doc, hidden] = await Promise.all([
    isTagRemoved(id),
    collection.findOne({ id }),
    isTagHidden(id)
  ]);
  if (removed) return 'removed';
  if (!doc) return null;
  if (doc.content === PLACEHOLDER_CONTENT) {
    await removeTag(Number(doc.id), String(doc.owner_id ?? ''), 'not_found');
    return 'removed';
  }
  return { ...toTagData(doc), hidden };
}

export async function findTagSummaries(
  ids: number[],
  viewerId?: string
): Promise<TagSummary[]> {
  const docs = await (
    await tags()
  )
    .find(
      {
        $and: [
          { id: { $in: ids } },
          visibleTagFilter(await excludedTagIds(), viewerId)
        ]
      },
      { projection: TAG_SUMMARY_PROJECTION }
    )
    .toArray();
  const byId = new Map(docs.map((doc) => [Number(doc.id), toTagSummary(doc)]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}

const SEARCH_SORTS: Record<SearchSort, Record<string, 1 | -1>> = {
  relevance: { score: -1, id: 1 },
  uses: { uses: -1, id: 1 },
  newest: { created_at: -1, id: 1 },
  oldest: { created_at: 1, id: 1 },
  name: { name_key: 1, id: 1 }
};

const SHARED_FILTER: Filter<Document> = { shared: true };
const HAS_EMBED_FILTER: Filter<Document> = {
  embed: { $nin: [null, '', '{}', {}] }
};

function searchStage(query: string): Document {
  return {
    $search: {
      index: 'default',
      text: { query, path: ['tag_name', 'description', 'content'] }
    }
  };
}

export async function suggestTags(
  query: string,
  limit: number
): Promise<TagSummary[]> {
  const docs = await (
    await tags()
  )
    .aggregate([
      searchStage(query),
      { $match: await publicFilter() },
      { $limit: limit },
      { $project: TAG_SUMMARY_PROJECTION }
    ])
    .toArray();
  return docs.map(toTagSummary);
}

export async function searchTags({
  query,
  sort,
  page,
  pageSize,
  sharedOnly,
  hasEmbed
}: SearchOptions): Promise<SearchResults> {
  const filters = [await publicFilter()];
  if (sharedOnly) filters.push(SHARED_FILTER);
  if (hasEmbed) filters.push(HAS_EMBED_FILTER);

  const [result] = await (
    await tags()
  )
    .aggregate<{ page: Document[]; count: { total: number }[] }>([
      searchStage(query),
      { $match: { $and: filters } },
      {
        $project: {
          ...TAG_SUMMARY_PROJECTION,
          score: { $meta: 'searchScore' },
          name_key: { $toLower: '$tag_name' }
        }
      },
      {
        $facet: {
          page: [
            { $sort: SEARCH_SORTS[sort] },
            { $skip: (page - 1) * pageSize },
            { $limit: pageSize }
          ],
          count: [{ $count: 'total' }]
        }
      }
    ])
    .toArray();
  return {
    tags: result.page.map(toTagSummary),
    total: result.count[0]?.total ?? 0
  };
}

export const findDiscoverTags = unstable_cache(
  async (limit = 12) => {
    const [collection, filter] = await Promise.all([tags(), publicFilter()]);
    const find = (sort: Record<string, 1 | -1>) =>
      collection
        .find(filter, { projection: TAG_SUMMARY_PROJECTION })
        .sort(sort)
        .limit(limit)
        .toArray();
    const [popular, newest] = await Promise.all([
      find({ uses: -1 }),
      find({ created_at: -1 })
    ]);
    return {
      popular: popular.map(toTagSummary),
      newest: newest.map(toTagSummary)
    };
  },
  ['discover-tags'],
  { tags: [EXCLUDED_TAGS_CACHE_TAG], revalidate: 300 }
);

export async function findPublicTagIds(): Promise<
  { id: number; last_fetched: string }[]
> {
  const docs = await (
    await tags()
  )
    .find(await publicFilter(), {
      projection: { _id: 0, id: 1, last_fetched: 1 }
    })
    .toArray();
  return docs.map((doc) => ({
    id: Number(doc.id),
    last_fetched: toIso(doc.last_fetched)
  }));
}

export async function findRandomTagId(): Promise<number | null> {
  const [tag] = await (
    await tags()
  )
    .aggregate([
      { $match: await publicFilter() },
      { $sample: { size: 1 } },
      { $project: { _id: 0, id: 1 } }
    ])
    .toArray();
  return tag ? Number(tag.id) : null;
}

export async function findOwnerTags(
  ownerId: string,
  viewerId: string | undefined
): Promise<TagSummary[]> {
  const excluded = await excludedTagIds();
  const hidden = new Set(excluded.hidden);
  const docs = await (
    await tags()
  )
    .find(
      { owner_id: ownerId, ...visibleTagFilter(excluded, viewerId) },
      { projection: TAG_SUMMARY_PROJECTION }
    )
    .sort({ created_at: -1 })
    .toArray();
  return docs.map((doc) => ({
    ...toTagSummary(doc),
    hidden: hidden.has(Number(doc.id))
  }));
}

export async function getStatistics(): Promise<Statistics> {
  const collection = await tags();
  const [allTagCount, publicTagCount, latest] = await Promise.all([
    collection.estimatedDocumentCount(),
    collection.countDocuments({ shared: true }),
    collection.findOne(
      {},
      { sort: { last_fetched: -1 }, projection: { _id: 0, last_fetched: 1 } }
    )
  ]);
  const lastFetched = latest?.last_fetched as Date | undefined;
  return {
    all_tag_count: allTagCount,
    public_tag_count: publicTagCount,
    latest_last_fetched: lastFetched?.toISOString() ?? null
  };
}
