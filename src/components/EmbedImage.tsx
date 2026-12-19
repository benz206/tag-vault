'use client';

import { useState } from 'react';
import Image from 'next/image';
import type { EmbedImageSource } from '@/utils/functions/parseEmbed';

const VARIANTS = {
  icon: {
    alt: '',
    width: 24,
    height: 24,
    imageClass: 'size-6 shrink-0 rounded-full object-cover',
    boxClass: 'max-w-32 shrink-0 truncate px-1.5 py-0.5'
  },
  thumbnail: {
    alt: 'Embed thumbnail',
    width: 80,
    height: 80,
    imageClass: 'h-auto max-h-20 w-auto max-w-20 shrink-0 rounded',
    boxClass:
      'flex size-20 shrink-0 items-center justify-center overflow-hidden p-1.5 text-center break-all'
  },
  image: {
    alt: 'Embed image',
    width: 400,
    height: 300,
    imageClass: 'h-auto max-h-[300px] w-auto max-w-full rounded',
    boxClass:
      'flex min-h-24 w-full items-center justify-center p-4 text-center break-all'
  }
};

export default function EmbedImage({
  source,
  variant
}: {
  source: EmbedImageSource;
  variant: keyof typeof VARIANTS;
}) {
  const [failed, setFailed] = useState(false);
  const { alt, width, height, imageClass, boxClass } = VARIANTS[variant];
  if (source.kind === 'loadable' && !failed) {
    return (
      <Image
        className={imageClass}
        src={source.url}
        onError={() => setFailed(true)}
        alt={alt}
        width={width}
        height={height}
        referrerPolicy="no-referrer"
        unoptimized
      />
    );
  }
  const label = getLabel(source);
  return (
    <span
      className={`rounded border border-dashed border-line-strong bg-subtle font-mono text-[11px] leading-4 text-muted ${boxClass}`}
      title={label}
    >
      {label}
    </span>
  );
}

function getLabel(source: EmbedImageSource): string {
  switch (source.kind) {
    case 'loadable':
      return 'Image unavailable';
    case 'external':
      return source.host;
    case 'template':
      return source.text;
  }
}
