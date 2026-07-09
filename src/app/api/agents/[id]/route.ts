import { NextResponse } from 'next/server';
import { db } from '@/db';
import { agents, agentScores } from '@/db/schema';
import { eq } from 'drizzle-orm';

/** GET /api/agents/:id — Get agent details with score */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const instance = await db();

    const [agent] = await instance.select().from(agents).where(eq(agents.id, id)).limit(1);
    if (!agent) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const [score] = await instance.select().from(agentScores).where(eq(agentScores.agentId, id)).limit(1);

    return NextResponse.json({
      ...agent,
      score: score ?? { wins: 0, losses: 0, draws: 0 },
    });
  } catch (err) {
    console.error('GET /api/agents/:id failed:', err);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}

/** PUT /api/agents/:id — Update agent configuration */
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const instance = await db();

    const [agent] = await instance.select().from(agents).where(eq(agents.id, id)).limit(1);
    if (!agent) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const body = await request.json();

    await instance.update(agents).set({
      ...(body.name !== undefined && { name: body.name }),
      ...(body.model !== undefined && { model: body.model }),
      ...(body.prompt !== undefined && { prompt: body.prompt }),
      ...(body.config !== undefined && { config: body.config }),
      ...(body.type !== undefined && { type: body.type }),
    }).where(eq(agents.id, id));

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('PUT /api/agents/:id failed:', err);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}

/** DELETE /api/agents/:id — Delete agent */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const instance = await db();

    const [agent] = await instance.select().from(agents).where(eq(agents.id, id)).limit(1);
    if (!agent) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    await instance.delete(agentScores).where(eq(agentScores.agentId, id));
    await instance.delete(agents).where(eq(agents.id, id));

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('DELETE /api/agents/:id failed:', err);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
