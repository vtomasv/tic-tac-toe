import { NextResponse } from 'next/server';
import { db } from '@/db';
import { agents, agentScores } from '@/db/schema';

/** GET /api/agents — List all agents with their scores */
export async function GET() {
  try {
    const instance = await db();
    const agentList = await instance.select().from(agents);
    const scores = await instance.select().from(agentScores);

    const result = agentList.map((a) => ({
      ...a,
      score: scores.find((s) => s.agentId === a.id) ?? {
        wins: 0,
        losses: 0,
        draws: 0,
      },
    }));

    return NextResponse.json(result);
  } catch (err) {
    console.error('GET /api/agents failed:', err);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}

/** POST /api/agents — Create a new agent */
export async function POST(request: Request) {
  try {
    const instance = await db();
    const body = await request.json();

    const id = `agent_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    await instance.insert(agents).values({
      id,
      name: body.name || 'Nuevo Agente',
      type: body.type ?? 'basic',
      model: body.model ?? 'gemma4:e4b',
      prompt: body.prompt ?? null,
      config: body.config ?? null,
    });

    await instance.insert(agentScores).values({
      id: `score_${id}`,
      agentId: id,
    });

    return NextResponse.json({ id }, { status: 201 });
  } catch (err) {
    console.error('POST /api/agents failed:', err);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
