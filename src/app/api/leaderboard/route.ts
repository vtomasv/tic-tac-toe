import { NextResponse } from 'next/server';
import { db } from '@/db';
import { agents, agentScores } from '@/db/schema';

/** GET /api/leaderboard — Agents ranked by win rate */
export async function GET() {
  try {
    const instance = await db();
    const scoreList = await instance.select().from(agentScores);
    const agentList = await instance.select().from(agents);

    const result = scoreList
      .filter((s) => s.wins + s.losses > 0)
      .map((score) => {
        const agent = agentList.find((a) => a.id === score.agentId);
        if (!agent) return null;

        const total = score.wins + score.losses;
        const winRate = total > 0 ? score.wins / total : 0;

        return {
          agentId: score.agentId,
          name: agent.name,
          type: agent.type,
          wins: score.wins,
          losses: score.losses,
          draws: score.draws,
          winRate,
          totalGames: total + score.draws,
        };
      })
      .filter((item): item is NonNullable<typeof item[0]> => item !== null)
      .sort((a, b) => b.winRate - a.winRate);

    return NextResponse.json(result);
  } catch (err) {
    console.error('GET /api/leaderboard failed:', err);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
