import { NextRequest, NextResponse } from 'next/server';
import { scheduleInitialTasksForCampaign } from '@/lib/scheduler';

export async function POST(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: 'Missing campaign id' }, { status: 400 });
  }

  try {
    const result = await scheduleInitialTasksForCampaign(id);
    return NextResponse.json({ scheduled: result.created });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to create outreach tasks';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
