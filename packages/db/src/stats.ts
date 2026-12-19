import type { OwnerStats, TagSummary } from './types';

export function summarizeOwnerTags(tags: TagSummary[]): OwnerStats {
  return {
    tags: {
      public: tags.filter((tag) => tag.shared).length,
      nsfw: tags.filter((tag) => tag.nsfw).length,
      total: tags.length
    },
    uses: tags.reduce((sum, tag) => sum + tag.uses, 0)
  };
}
