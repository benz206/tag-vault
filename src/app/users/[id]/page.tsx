import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { findOwnerTags, summarizeOwnerTags } from '@tag-vault/db';
import Avatar from '@/components/Avatar';
import StatStrip from '@/components/StatStrip';
import Taglist from '@/components/Taglist';
import { getSession } from '@/lib/auth';
import { getOwner } from '@/lib/owners';

type Params = Promise<{ id: string }>;

const loadOwnerTags = cache(async (id: string) => {
  if (!/^\d+$/.test(id)) return null;
  const session = await getSession();
  const tags = await findOwnerTags(id, session?.user?.id);
  if (tags.length === 0) return null;
  const owner = await getOwner(id);
  return { owner, tags: tags.map((tag) => ({ ...tag, owner })) };
});

export async function generateMetadata({
  params
}: {
  params: Params;
}): Promise<Metadata> {
  const result = await loadOwnerTags((await params).id);
  if (!result) return { title: 'Page not found' };
  return {
    title: result.owner.name,
    alternates: { canonical: `/users/${result.owner.id}` }
  };
}

export default async function UserPage({ params }: { params: Params }) {
  const result = await loadOwnerTags((await params).id);
  if (!result) notFound();
  const { owner, tags } = result;
  const stats = summarizeOwnerTags(tags);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-16 pb-20 sm:px-6 lg:pt-20">
      <div className="flex items-center gap-4">
        <Avatar owner={owner} size={48} />
        <h1 className="min-w-0 text-4xl tracking-[-0.03em] break-words sm:text-5xl">
          {owner.name}
        </h1>
      </div>
      <div className="mt-8">
        <StatStrip
          stats={[
            { label: 'Tags', value: stats.tags.total.toLocaleString() },
            { label: 'Total uses', value: stats.uses.toLocaleString() }
          ]}
        />
      </div>
      <section className="mt-12">
        <Taglist tags={tags} defaultSortLabel="Newest" />
      </section>
    </div>
  );
}
