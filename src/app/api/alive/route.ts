import { pingMongo } from '@tag-vault/db';

const PING_TIMEOUT_MS = 2000;

export async function GET() {
  try {
    await pingMongo(PING_TIMEOUT_MS);
    return Response.json({ alive: true });
  } catch (error) {
    console.error('alive check failed:', error);
    return Response.json({ alive: false }, { status: 503 });
  }
}
