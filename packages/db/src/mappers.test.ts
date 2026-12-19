import { expect, test } from 'bun:test';
import { toTagData } from './mappers';

test('toTagData serializes object embeds as JSON', () => {
  const embed = { title: 'Hi', fields: [{ name: 'a', value: 'b' }] };
  expect(JSON.parse(toTagData({ id: 1, embed }).embed)).toEqual(embed);
});

test.each([
  ['{"title":"Hi"}', '{"title":"Hi"}'],
  [null, ''],
  [undefined, '']
])('toTagData maps embed %p to %p', (embed, expected) => {
  expect(toTagData({ id: 1, embed }).embed).toBe(expected);
});
