import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const updateSchema = z.object({
  id: z.string().cuid(),
  label: z.string().optional(),
  enabled: z.boolean().optional(),
  dailySendLimit: z.number().int().min(10).max(2000).optional(),
  dailySendTarget: z.number().int().min(10).max(2000).optional(),
  sendDelayMinSeconds: z.number().int().min(5).max(600).optional(),
  sendDelayMaxSeconds: z.number().int().min(10).max(900).optional(),
});

export async function GET() {
  try {
    const accounts = await prisma.gmailAccount.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ accounts });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch accounts';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const payload = updateSchema.parse(body);
    const account = await prisma.gmailAccount.update({
      where: { id: payload.id },
      data: {
        label: payload.label,
        enabled: payload.enabled,
        dailySendLimit: payload.dailySendLimit,
        dailySendTarget: payload.dailySendTarget,
        sendDelayMinSeconds: payload.sendDelayMinSeconds,
        sendDelayMaxSeconds: payload.sendDelayMaxSeconds,
      },
    });
    return NextResponse.json({ account });
  } catch (error: unknown) {
    const status = error instanceof z.ZodError ? 422 : 500;
    const message = error instanceof Error ? error.message : 'Failed to update account';
    return NextResponse.json({ error: message }, { status });
  }
}
