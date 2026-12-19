import { describe, expect, test } from 'bun:test';
import { parseEmbed } from './parseEmbed';

const parse = (embed: unknown) => parseEmbed(JSON.stringify(embed));

test('parses a full embed', () => {
  expect(
    parse({
      color: 0x5865f2,
      author: {
        name: '{user(name)}',
        url: 'https://example.com/author',
        icon_url: '{user(avatar)}'
      },
      title: 'Title',
      url: 'https://example.com/title',
      description: 'Line one\nLine two',
      fields: [{ name: 'Name', value: 'Value', inline: true }],
      thumbnail: { url: 'https://i.imgur.com/a.png' },
      image: { url: 'https://example.com/b.png' },
      footer: { text: 'Footer', icon_url: 'https://i.imgur.com/c.png' },
      timestamp: '2024-01-05T23:30:00.000Z'
    })
  ).toEqual({
    color: '#5865f2',
    author: {
      name: '{user(name)}',
      url: 'https://example.com/author',
      icon: { kind: 'template', text: '{user(avatar)}' }
    },
    title: 'Title',
    url: 'https://example.com/title',
    description: 'Line one\nLine two',
    fields: [{ name: 'Name', value: 'Value', inline: true }],
    thumbnail: { kind: 'loadable', url: 'https://i.imgur.com/a.png' },
    image: { kind: 'external', host: 'example.com' },
    footer: {
      text: 'Footer',
      icon: { kind: 'loadable', url: 'https://i.imgur.com/c.png' }
    },
    timestamp: new Date('2024-01-05T23:30:00.000Z')
  });
});

test.each([
  '',
  '{"title":',
  'null',
  '"title"',
  '[]',
  '{}',
  '{"color":1}',
  '{"title":" ","fields":[{}],"image":{"url":""}}'
])('%p has nothing to preview', (json) => {
  expect(parseEmbed(json)).toBeNull();
});

test('drops wrong-typed values and keeps the rest', () => {
  expect(
    parse({
      color: '5865f2',
      author: 'author',
      title: 5,
      url: {},
      description: 'Kept',
      fields: [
        null,
        'field',
        { name: 1, value: 'Kept', inline: 'true' },
        { name: {}, value: [] }
      ],
      thumbnail: 'https://i.imgur.com/a.png',
      image: { url: 5 },
      footer: { text: null, icon_url: 'https://i.imgur.com/a.png' },
      timestamp: 1704497400
    })
  ).toEqual({
    color: null,
    author: null,
    title: null,
    url: null,
    description: 'Kept',
    fields: [{ name: null, value: 'Kept', inline: false }],
    thumbnail: null,
    image: null,
    footer: null,
    timestamp: null
  });
});

describe('links', () => {
  test.each([
    ['https://example.com/a', 'https://example.com/a'],
    ['http://example.com/a', 'http://example.com/a'],
    ['javascript:alert(1)', null],
    [' JavaScript:alert(1)', null],
    ['java\nscript:alert(1)', null],
    ['data:text/html,<script>alert(1)</script>', null],
    ['//example.com', null],
    ['https://example.com/{user(id)}', null],
    ['{args}', null]
  ])('%p becomes %p', (url, expected) => {
    const embed = parse({ title: 'Title', url, author: { name: 'Name', url } });
    expect(embed?.url).toBe(expected);
    expect(embed?.author?.url).toBe(expected);
  });
});

describe('images', () => {
  test.each([
    'https://cdn.discordapp.com/attachments/1/2/a.png?ex=1&is=2',
    'https://media.discordapp.net/attachments/1/2/a.png',
    'https://i.imgur.com/a.png'
  ])('loads %p', (url) => {
    expect(parse({ image: { url } })?.image).toEqual({ kind: 'loadable', url });
  });

  test.each([
    ['https://example.com/a.png', 'example.com'],
    [
      'https://cdn.discordapp.com.evil.com/a.png',
      'cdn.discordapp.com.evil.com'
    ],
    ['https://cdn.discordapp.com@evil.com/a.png', 'evil.com'],
    ['https://evil.com/cdn.discordapp.com/a.png', 'evil.com'],
    ['https://evilcdn.discordapp.com/a.png', 'evilcdn.discordapp.com'],
    ['https://cdn.discordapp.com:8443/a.png', 'cdn.discordapp.com:8443'],
    ['http://i.imgur.com/a.png', 'i.imgur.com']
  ])('does not load %p', (url, host) => {
    expect(parse({ image: { url } })?.image).toEqual({
      kind: 'external',
      host
    });
  });

  test.each([
    '{user(avatar)}',
    'https://cdn.discordapp.com/avatars/{user(id)}/a.png',
    'https://{args}/a.png',
    'javascript:alert(1)',
    'not a url'
  ])('treats %p as a template', (text) => {
    expect(parse({ image: { url: text } })?.image).toEqual({
      kind: 'template',
      text
    });
  });
});

test.each([
  [0, '#000000'],
  [255, '#0000ff'],
  [0xffffff, '#ffffff'],
  [0x1000000, null],
  [-1, null],
  [1.5, null]
])('color %p becomes %p', (color, expected) => {
  expect(parse({ title: 'Title', color })?.color).toBe(expected);
});

test.each(['{unix} 5', 'now', '2024-13-45'])(
  'drops the invalid timestamp %p',
  (timestamp) => {
    expect(parse({ title: 'Title', timestamp })?.timestamp).toBeNull();
  }
);
