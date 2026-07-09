import { NextResponse } from 'next/server';
import { db } from '@/db';
import { games, moves, agents } from '@/db/schema';
import { eq } from 'drizzle-orm';

/** GET /api/games/:id — Get game details with moves and agent info */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const instance = await db();

    const [game] = await instance.select().from(games).where(eq(games.id, id)).limit(1);
    if (!game) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const gameMoves = await instance.select().from(moves).where(eq(moves.gameId, id)).orderBy(moves.turnNumber);

    const [agent] = await instance.select().from(agents).where(eq(agents.id, game.agentId)).limit(1);

    return NextResponse.json({
      game,
      moves: gameMoves,
      agent,
    });
  } catch (err) {
    console.error('GET /api/games/:id failed:', err);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
