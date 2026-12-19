// Fills a local MongoDB with made-up tags so TagVault runs without the real
// database. Safe to re-run: seeded documents are replaced, others are kept.
// Usage: bun run db:seed
import { connectToMongo, ensureIndexes, getDb } from '@tag-vault/db';

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];
const SEARCH_INDEX = 'default';
const SEARCH_INDEX_TIMEOUT_MS = 60_000;
const DAY_MS = 24 * 60 * 60 * 1000;
const VARIANTS = 10;

const OWNERS = [
  { id: '100000000000000001', username: 'ada', global_name: 'Ada' },
  { id: '100000000000000002', username: 'grace', global_name: 'Grace' },
  { id: '100000000000000003', username: 'linus', global_name: null }
];

const FEATURED_IDS = [1157946, 1111722, 1217391, 825576, 962280, 865606];

const TEMPLATES = [
  {
    name: 'buildembed',
    description: 'Build an embed from a title and a description',
    content:
      '{=(COMMENT):User Settings}\n{=(prefix):!}\n{=(tagName):buildembed|be}\n{=(defaultColor):2f3136}\n{=(example):{prefix}{tagName} title:My title|desc:My description}',
    embed: {
      color: 16033767,
      title: 'Embed builder',
      description: 'Created by {user(name)}\nUse **title** and **desc**.',
      footer: { text: 'buildembed' }
    }
  },
  {
    name: 'welcome',
    description: 'Greets a new member with an embed',
    content: '{=(name):{user(name)}}\nWelcome {name} to {server(name)}!',
    embed: {
      color: 10937249,
      author: { name: '{server(name)}', icon_url: '{server(icon)}' },
      description: 'Say hello to {user(mention)}',
      thumbnail: { url: '{user(avatar)}' },
      fields: [
        { name: 'Members', value: '{server(members)}', inline: true },
        { name: 'Joined', value: '{user(joined_at)}', inline: true }
      ]
    }
  },
  {
    name: '8ball',
    description: 'Answers a yes or no question',
    content: '{if({args}==):Ask a question|{random:Yes~No~Maybe~Ask again}}'
  },
  {
    name: 'ticket',
    description: null,
    content: '{require(Support):Only support can do this}\n{dm}\nTicket opened.'
  },
  {
    name: 'giveaway',
    description: 'Picks a random online member as the winner',
    content: 'The winner is {server(randomonline)}! {react(🎉)}',
    embed: {
      title: 'Giveaway',
      url: 'https://example.com/giveaway',
      image: { url: 'https://example.com/prize.png' },
      timestamp: '2024-01-05T23:30:00.000Z'
    }
  },
  {
    name: 'poll',
    description: 'Starts a poll with two reactions',
    content: '{delete}{react(👍 👎)}\n**Poll:** {args}'
  },
  {
    name: 'calc',
    description: 'Works out a sum',
    content: '{args} = {math:{args}}'
  },
  {
    name: 'afk',
    description: 'Marks you as away with an embed',
    content: '{override}{user(name)} is away: {if({args}==):no reason|{args}}'
  }
];

function buildTags() {
  return TEMPLATES.flatMap((template, t) =>
    Array.from({ length: VARIANTS }, (_, variant) => {
      const n = t * VARIANTS + variant;
      const embed = template.embed ?? {};
      return {
        id: FEATURED_IDS[n] ?? 2_000_000 + n,
        tag_name: variant === 0 ? template.name : `${template.name}${variant}`,
        description: template.description,
        content: template.content,
        embed: variant === 1 ? embed : JSON.stringify(embed),
        owner_id: OWNERS[n % OWNERS.length].id,
        guild_id: '200000000000000001',
        sharer: '',
        uses: ((n * 7919) % 5000) + 1,
        created_at: new Date(Date.UTC(2020, 0, 1) + n * 17 * DAY_MS),
        last_fetched: new Date(),
        restricted: variant === 3,
        nsfw: variant === 7,
        deleted: variant === 8,
        safe: variant === 9 ? 'not_safe' : 'unrated',
        ...(variant === 2 ? {} : { shared: variant % 3 === 0 })
      };
    })
  );
}

async function ensureSearchIndex() {
  const tags = (await getDb()).collection('Tags');
  const [existing] = await tags.listSearchIndexes(SEARCH_INDEX).toArray();
  if (!existing) {
    await tags.createSearchIndex({
      name: SEARCH_INDEX,
      definition: { mappings: { dynamic: true } }
    });
  }
  const deadline = Date.now() + SEARCH_INDEX_TIMEOUT_MS;
  while (Date.now() < deadline) {
    const [index] = await tags
      .aggregate<{ queryable: boolean }>([
        { $listSearchIndexes: { name: SEARCH_INDEX } }
      ])
      .toArray();
    if (index?.queryable) return;
    await Bun.sleep(500);
  }
  throw new Error('The search index did not become ready in time');
}

const { hostname } = new URL(process.env.MONGODB_URI ?? '');
if (!LOCAL_HOSTS.includes(hostname)) {
  throw new Error(`Refusing to seed ${hostname}: only local databases`);
}

const db = await getDb();
const tags = buildTags();
await db.collection('Tags').bulkWrite(
  tags.map((tag) => ({
    replaceOne: { filter: { id: tag.id }, replacement: tag, upsert: true }
  }))
);
await db.collection('Users').bulkWrite(
  OWNERS.map((owner) => ({
    replaceOne: {
      filter: { id: owner.id },
      replacement: { ...owner, avatar: null, lastFetched: new Date() },
      upsert: true
    }
  }))
);
await ensureIndexes();
await ensureSearchIndex();
console.log(`Seeded ${tags.length} tags and ${OWNERS.length} owners`);
await (await connectToMongo()).close();
