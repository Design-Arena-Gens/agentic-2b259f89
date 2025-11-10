import { NextRequest, NextResponse } from 'next/server';
import { processOutreachQueue } from '@/lib/queue';

export async function POST(request: NextRequest) {
  const url = new URL(request.url);
  const limitParam = url.searchParams.get('limit');
  const limit = limitParam ? Number.parseInt(limitParam, 10) || undefined : undefined;

  try {
    const result = await processOutreachQueue(limit);
    return NextResponse.json({ ok: true, result });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to process queue';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
