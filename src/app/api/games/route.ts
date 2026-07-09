import { NextResponse } from 'next/server';
import { db } from '@/db';
import { games } from '@/db/schema';

/** GET /api/games — List all games */
export async function GET() {
  try {
    const instance = await db();
    const gameList = await instance.select().from(games);
    return NextResponse.json(gameList);
  } catch (err) {
    console.error('GET /api/games failed:', err);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
