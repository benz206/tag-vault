'use client';

import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useTransition,
  type FormEvent
} from 'react';
import { useRouter } from 'next/navigation';
import RandomTagButton from '@/components/RandomTagButton';
import { buttonClass } from '@/components/buttons';
import { MAX_QUERY_LENGTH } from '@/lib/search';
import { changeSearch, searchUrl, type SearchState } from '@/lib/searchParams';

const SUGGESTIONS = [
  'embed',
  'welcome',
  'ticket',
  'giveaway',
  'poll',
  '8ball',
  'afk',
  'verify'
];

export default function SearchBox({ search }: { search: SearchState }) {
  const initialQuery = search.query;
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState(initialQuery);
  const [scheduled, setScheduled] = useState<string | null>(null);
  const [shownQuery, setShownQuery] = useState(initialQuery);
  const [requested, setRequested] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();

  if (shownQuery !== initialQuery) {
    setShownQuery(initialQuery);
    const landed = requested.indexOf(initialQuery);
    if (landed === -1) {
      setDraft(initialQuery);
      setScheduled(null);
      setRequested([]);
    } else {
      setRequested(requested.slice(landed + 1));
    }
  }

  function runSearch(value: string) {
    const trimmed = value.trim();
    setScheduled(null);
    setRequested((queries) => [...queries, trimmed]);
    startTransition(() => {
      router.replace(searchUrl(changeSearch(search, { query: trimmed })), {
        scroll: false
      });
    });
  }

  const runScheduled = useEffectEvent((value: string) => {
    if (value === initialQuery && requested.length === 0) setScheduled(null);
    else runSearch(value);
  });

  useEffect(() => {
    if (scheduled === null) return;
    const timer = setTimeout(() => runScheduled(scheduled), 300);
    return () => clearTimeout(timer);
  }, [scheduled]);

  useEffect(() => {
    function focusOnSlash(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      if (
        event.key === '/' &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
      ) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    }
    document.addEventListener('keydown', focusOnSlash);
    return () => document.removeEventListener('keydown', focusOnSlash);
  }, []);

  function handleChange(value: string) {
    const trimmed = value.trim();
    setDraft(value);
    setScheduled(trimmed.length === 1 ? null : trimmed);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    runSearch(draft);
  }

  function pickSuggestion(suggestion: string) {
    setDraft(suggestion);
    runSearch(suggestion);
  }

  return (
    <>
      <form
        className="mt-8 flex max-w-2xl gap-2 rounded-xl border border-line bg-surface p-1.5 shadow-sm focus-within:border-faint"
        onSubmit={handleSubmit}
        role="search"
      >
        <label htmlFor="tag-search" className="sr-only">
          Search tags
        </label>
        <div className="relative flex-1">
          <svg
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-faint"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="9" cy="9" r="6" />
            <path d="m17 17-3.5-3.5" />
          </svg>
          <input
            ref={inputRef}
            id="tag-search"
            className="h-10 w-full bg-transparent pr-10 pl-9 text-base placeholder:text-faint focus-visible:outline-none"
            type="search"
            placeholder="Try “embed” or “ticket”"
            value={draft}
            onChange={(e) => handleChange(e.currentTarget.value)}
            maxLength={MAX_QUERY_LENGTH}
          />
          <kbd className="absolute top-1/2 right-2 hidden -translate-y-1/2 rounded border border-line px-1.5 font-mono text-xs text-faint sm:block">
            /
          </kbd>
        </div>
        <button
          className={buttonClass('primary')}
          type="submit"
          disabled={isPending || !draft.trim()}
        >
          {isPending ? 'Searching…' : 'Search'}
        </button>
      </form>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-sm text-muted">Try</span>
        {SUGGESTIONS.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            onClick={() => pickSuggestion(suggestion)}
            aria-pressed={initialQuery === suggestion}
            className={`h-7 rounded-md border px-2.5 text-sm transition-colors ${
              initialQuery === suggestion
                ? 'border-ink bg-ink text-canvas'
                : 'border-line bg-surface text-ink-3 hover:border-line-strong hover:text-ink'
            }`}
          >
            {suggestion}
          </button>
        ))}
        <span className="mx-1 text-line-strong" aria-hidden="true">
          |
        </span>
        <RandomTagButton size="xs" />
      </div>
    </>
  );
}
