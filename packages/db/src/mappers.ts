import type { Document } from 'mongodb';
import type { TagData, TagSummary } from './types';

export function toIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  return value ? String(value) : '';
}

export function toTagSummary(doc: Document): TagSummary {
  return {
    id: Number(doc.id),
    created_at: toIso(doc.created_at),
    tag_name: String(doc.tag_name ?? ''),
    nsfw: Boolean(doc.nsfw),
    owner_id: String(doc.owner_id ?? ''),
    uses: Number(doc.uses ?? 0),
    description: doc.description ?? null,
    restricted: Boolean(doc.restricted),
    shared: Boolean(doc.shared),
    deleted: Boolean(doc.deleted),
    safe: String(doc.safe ?? ''),
    hidden: false
  };
}

export function toTagData(doc: Document): TagData {
  const embed: unknown = doc.embed ?? '';
  return {
    ...toTagSummary(doc),
    guild_id: String(doc.guild_id ?? ''),
    sharer: String(doc.sharer ?? ''),
    content: String(doc.content ?? ''),
    embed: typeof embed === 'object' ? JSON.stringify(embed) : String(embed),
    last_fetched: toIso(doc.last_fetched)
  };
}
