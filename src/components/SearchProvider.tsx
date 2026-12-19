'use client';

import {
  createContext,
  useContext,
  useOptimistic,
  useTransition,
  type ReactNode
} from 'react';
import { useRouter } from 'next/navigation';
import {
  changeSearch,
  searchUrl,
  type SearchChange,
  type SearchState
} from '@/lib/searchParams';

type SearchNavigation = {
  search: SearchState;
  isPending: boolean;
  navigate: (change: SearchChange, history: 'push' | 'replace') => void;
};

const SearchContext = createContext<SearchNavigation | null>(null);

export function useSearch(): SearchNavigation {
  const value = useContext(SearchContext);
  if (!value) throw new Error('useSearch needs a SearchProvider');
  return value;
}

export default function SearchProvider({
  search: committed,
  children
}: {
  search: SearchState;
  children: ReactNode;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useOptimistic(committed);

  function navigate(change: SearchChange, history: 'push' | 'replace') {
    const next = changeSearch(search, change);
    startTransition(() => {
      setSearch(next);
      router[history](searchUrl(next), { scroll: false });
    });
  }

  return (
    <SearchContext value={{ search, isPending, navigate }}>
      {children}
    </SearchContext>
  );
}
