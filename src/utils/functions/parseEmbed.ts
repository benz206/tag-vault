const LOADABLE_IMAGE_HOSTS = [
  'cdn.discordapp.com',
  'media.discordapp.net',
  'i.imgur.com'
];

export type EmbedImageSource =
  | { kind: 'loadable'; url: string }
  | { kind: 'external'; host: string }
  | { kind: 'template'; text: string };

export type EmbedField = {
  name: string | null;
  value: string | null;
  inline: boolean;
};

export type Embed = {
  color: string | null;
  author: {
    name: string;
    url: string | null;
    icon: EmbedImageSource | null;
  } | null;
  title: string | null;
  url: string | null;
  description: string | null;
  fields: EmbedField[];
  thumbnail: EmbedImageSource | null;
  image: EmbedImageSource | null;
  footer: { text: string; icon: EmbedImageSource | null } | null;
  timestamp: Date | null;
};

export function parseEmbed(json: string): Embed | null {
  const data = toRecord(parseJson(json));
  const embed: Embed = {
    color: toColor(data.color),
    author: toAuthor(data.author),
    title: toText(data.title),
    url: toLink(data.url),
    description: toText(data.description),
    fields: toFields(data.fields),
    thumbnail: toImage(toRecord(data.thumbnail).url),
    image: toImage(toRecord(data.image).url),
    footer: toFooter(data.footer),
    timestamp: toTimestamp(data.timestamp)
  };
  const isDisplayable =
    embed.author ||
    embed.title ||
    embed.description ||
    embed.fields.length > 0 ||
    embed.thumbnail ||
    embed.image ||
    embed.footer ||
    embed.timestamp;
  return isDisplayable ? embed : null;
}

function parseJson(json: string): unknown {
  try {
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function toRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? { ...value } : {};
}

function toText(value: unknown): string | null {
  return typeof value === 'string' ? value.trim() || null : null;
}

function toHttpUrl(text: string): URL | null {
  if (text.includes('{') || !URL.canParse(text)) return null;
  const url = new URL(text);
  return url.protocol === 'https:' || url.protocol === 'http:' ? url : null;
}

function toLink(value: unknown): string | null {
  const text = toText(value);
  if (!text) return null;
  return toHttpUrl(text)?.href ?? null;
}

function toImage(value: unknown): EmbedImageSource | null {
  const text = toText(value);
  if (!text) return null;
  const url = toHttpUrl(text);
  if (!url) return { kind: 'template', text };
  if (url.protocol === 'https:' && LOADABLE_IMAGE_HOSTS.includes(url.host)) {
    return { kind: 'loadable', url: url.href };
  }
  return { kind: 'external', host: url.host };
}

function toColor(value: unknown): string | null {
  if (typeof value !== 'number' || !Number.isInteger(value)) return null;
  if (value < 0 || value > 0xffffff) return null;
  return `#${value.toString(16).padStart(6, '0')}`;
}

function toTimestamp(value: unknown): Date | null {
  const text = toText(value);
  if (!text || !/^\d{4}-\d{2}-\d{2}/.test(text)) return null;
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? null : date;
}

function toAuthor(value: unknown): Embed['author'] {
  const author = toRecord(value);
  const name = toText(author.name);
  if (!name) return null;
  return { name, url: toLink(author.url), icon: toImage(author.icon_url) };
}

function toFooter(value: unknown): Embed['footer'] {
  const footer = toRecord(value);
  const text = toText(footer.text);
  if (!text) return null;
  return { text, icon: toImage(footer.icon_url) };
}

function toFields(value: unknown): EmbedField[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item: unknown) => {
      const field = toRecord(item);
      return {
        name: toText(field.name),
        value: toText(field.value),
        inline: field.inline === true
      };
    })
    .filter((field) => field.name || field.value);
}
