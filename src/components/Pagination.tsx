import type { ReactNode } from 'react';

export const PAGE_SIZE = 21;

export default function Pagination({
  page,
  pageCount,
  children
}: {
  page: number;
  pageCount: number;
  children: ReactNode;
}) {
  return (
    <nav
      className="mt-4 flex items-center justify-between text-sm text-muted"
      aria-label="Pagination"
    >
      <span className="tabular-nums">
        Page {page.toLocaleString()} of {pageCount.toLocaleString()}
      </span>
      <div className="flex gap-2">{children}</div>
    </nav>
  );
}
