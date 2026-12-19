'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { TagListItem } from '@tag-vault/db';
import {
  TagCard,
  TagRow,
  rowTemplate,
  type TagColumn
} from '@/components/Tagbox';
import { CONTROL_CLASSES } from '@/components/buttons';
import { COLUMNS, useTaglistPrefs } from '@/components/useTaglistPrefs';

export default function TagListView({
  tags,
  summary,
  controls,
  emptyMessage
}: {
  tags: TagListItem[];
  summary?: ReactNode;
  controls: ReactNode;
  emptyMessage?: ReactNode;
}) {
  const [prefs, setPrefs] = useTaglistPrefs();
  const grid = prefs.view === 'grid';

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {summary && <div className="text-sm text-muted">{summary}</div>}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {controls}
          <ColumnsMenu
            columns={prefs.columns}
            onChange={(columns) => setPrefs({ columns })}
          />
          <div
            className="inline-flex rounded-md bg-chip p-0.5"
            role="group"
            aria-label="View"
          >
            <ViewButton
              label="List view"
              active={!grid}
              onClick={() => setPrefs({ view: 'list' })}
            >
              <path d="M2.5 4h11M2.5 8h11M2.5 12h11" />
            </ViewButton>
            <ViewButton
              label="Grid view"
              active={grid}
              onClick={() => setPrefs({ view: 'grid' })}
            >
              <rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1" />
              <rect x="9" y="2.5" width="4.5" height="4.5" rx="1" />
              <rect x="2.5" y="9" width="4.5" height="4.5" rx="1" />
              <rect x="9" y="9" width="4.5" height="4.5" rx="1" />
            </ViewButton>
          </div>
        </div>
      </div>
      {tags.length === 0 && emptyMessage ? (
        <div className="rounded-xl border border-dashed border-line-strong bg-surface px-4 py-12 text-center text-sm text-muted">
          {emptyMessage}
        </div>
      ) : grid ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tags.map((tag) => (
            <TagCard key={tag.id} tag={tag} columns={prefs.columns} />
          ))}
        </div>
      ) : (
        <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          <div
            style={{
              gridTemplateColumns: rowTemplate(prefs.columns)
            }}
            className="hidden gap-x-6 bg-subtle py-2.5 pr-5 pl-6 text-xs text-muted sm:grid"
          >
            <span>Name</span>
            {COLUMNS.filter((c) => prefs.columns.includes(c.key)).map((c) => (
              <span
                key={c.key}
                className={
                  c.key === 'uses' || c.key === 'created' ? 'text-right' : ''
                }
              >
                {c.label}
              </span>
            ))}
          </div>
          {tags.map((tag) => (
            <TagRow key={tag.id} tag={tag} columns={prefs.columns} />
          ))}
        </div>
      )}
    </>
  );
}

function ViewButton({
  label,
  active,
  onClick,
  children
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      className={`grid size-7 place-items-center rounded transition-colors ${
        active ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
      }`}
    >
      <svg
        className="size-4"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        aria-hidden="true"
      >
        {children}
      </svg>
    </button>
  );
}

function ColumnsMenu({
  columns,
  onChange
}: {
  columns: TagColumn[];
  onChange: (columns: TagColumn[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function close(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  function toggle(key: TagColumn) {
    onChange(
      columns.includes(key)
        ? columns.filter((c) => c !== key)
        : COLUMNS.map((c) => c.key).filter(
            (c) => c === key || columns.includes(c)
          )
    );
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`${CONTROL_CLASSES} px-3`}
      >
        Columns
      </button>
      {open && (
        <div className="absolute top-full right-0 z-10 mt-2 w-44 rounded-xl border border-line bg-surface p-1 shadow-lg shadow-black/5 motion-safe:animate-drop">
          {COLUMNS.map((column) => (
            <label
              key={column.key}
              className="flex cursor-pointer items-center gap-2.5 rounded-md px-3 py-2 text-sm hover:bg-chip"
            >
              <input
                type="checkbox"
                checked={columns.includes(column.key)}
                onChange={() => toggle(column.key)}
                className="size-3.5 accent-(--ctp-mauve)"
              />
              {column.label}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
