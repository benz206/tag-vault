import type { ReactNode } from 'react';
import EmbedImage from '@/components/EmbedImage';
import { formatDate } from '@/utils';
import { parseEmbed } from '@/utils/functions/parseEmbed';

export default function EmbedPreview({ json }: { json: string }) {
  const embed = parseEmbed(json);
  if (!embed) return null;
  const { author, title, description, fields, footer, timestamp } = embed;

  return (
    <section className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="flex h-12 items-center border-b border-line px-5">
        <h2 className="text-[15px]">Embed preview</h2>
      </div>
      <div className="bg-subtle px-5 py-4">
        <div
          className="max-w-[32.5rem] space-y-3 rounded-md border border-l-4 border-line border-l-line-strong bg-surface p-4 text-sm wrap-anywhere whitespace-pre-wrap text-ink-2"
          style={{ borderLeftColor: embed.color ?? undefined }}
        >
          <div className="flex gap-4">
            <div className="min-w-0 flex-1 space-y-2">
              {author && (
                <div className="flex items-center gap-2 font-medium text-ink">
                  {author.icon && (
                    <EmbedImage source={author.icon} variant="icon" />
                  )}
                  <span className="min-w-0">
                    <EmbedText url={author.url}>{author.name}</EmbedText>
                  </span>
                </div>
              )}
              {title && (
                <p className="text-base font-semibold text-ink">
                  <EmbedText url={embed.url}>{title}</EmbedText>
                </p>
              )}
              {description && <p>{description}</p>}
              {fields.length > 0 && (
                <dl className="flex flex-wrap gap-x-4 gap-y-2">
                  {fields.map((field, index) => (
                    <div
                      key={index}
                      className={`min-w-0 grow ${field.inline ? 'basis-[30%]' : 'basis-full'}`}
                    >
                      <dt className="font-semibold text-ink">{field.name}</dt>
                      <dd>{field.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
            {embed.thumbnail && (
              <EmbedImage source={embed.thumbnail} variant="thumbnail" />
            )}
          </div>
          {embed.image && <EmbedImage source={embed.image} variant="image" />}
          {(footer || timestamp) && (
            <div className="flex items-center gap-2 text-xs text-muted">
              {footer?.icon && (
                <EmbedImage source={footer.icon} variant="icon" />
              )}
              <span className="min-w-0">
                {footer?.text}
                {footer && timestamp && ' • '}
                {timestamp && (
                  <time dateTime={timestamp.toISOString()}>
                    {formatDate(timestamp)}
                  </time>
                )}
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function EmbedText({
  url,
  children
}: {
  url: string | null;
  children: ReactNode;
}) {
  if (!url) return children;
  return (
    <a
      href={url}
      rel="noopener noreferrer nofollow ugc"
      className="text-ctp-blue hover:underline"
    >
      {children}
    </a>
  );
}
