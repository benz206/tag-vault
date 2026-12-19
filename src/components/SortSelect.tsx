'use client';

import { CONTROL_CLASSES } from '@/components/buttons';

export default function SortSelect<Key extends string>({
  sorts,
  value,
  onChange
}: {
  sorts: { key: Key; label: string }[];
  value: Key;
  onChange: (key: Key) => void;
}) {
  return (
    <label className="relative">
      <span className="sr-only">Sort by</span>
      <select
        value={value}
        onChange={(e) => {
          const sort = sorts.find(({ key }) => key === e.target.value);
          if (sort) onChange(sort.key);
        }}
        className={`${CONTROL_CLASSES} cursor-pointer appearance-none pr-8 pl-3`}
      >
        {sorts.map(({ key, label }) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </select>
      <svg
        className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-muted"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        aria-hidden="true"
      >
        <path d="m4 6 4 4 4-4" />
      </svg>
    </label>
  );
}
