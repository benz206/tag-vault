'use client';

import { useState } from 'react';
import {
  buttonClass,
  type ButtonSize,
  type ButtonVariant
} from '@/components/buttons';

export default function CopyButton({
  text,
  label = 'Copy',
  variant = 'secondary',
  size = 'md',
  className = ''
}: {
  text: string;
  label?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}) {
  const [result, setResult] = useState<'Copied' | 'Copy failed' | null>(null);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setResult('Copied');
    } catch {
      setResult('Copy failed');
    }
    setTimeout(() => setResult(null), 1500);
  }

  return (
    <>
      <button
        type="button"
        onClick={handleCopy}
        className={`${buttonClass(variant, size)} ${className}`}
      >
        <svg
          className="size-3.5"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          {result === 'Copied' ? (
            <path d="m3.5 8.5 3 3 6-7" />
          ) : (
            <>
              <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
              <path d="M10.5 5.5v-2a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2" />
            </>
          )}
        </svg>
        {result ?? label}
      </button>
      <span role="status" className="sr-only">
        {result}
      </span>
    </>
  );
}
