import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const CampaignSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional(),
  timezone: z.string().default('UTC'),
  dailySendGoal: z.number().int().min(10).max(2000).default(200),
  personalizePrompt: z.string().optional(),
  followUpStrategy: z.string().optional(),
  sendWindowStartHour: z.number().int().min(0).max(23).default(9),
  sendWindowEndHour: z.number().int().min(1).max(24).default(17),
  maxFollowUps: z.number().int().min(0).max(5).default(2),
  followUpDelayDays: z.number().int().min(1).max(14).default(3),
});

export async function GET() {
  try {
    const campaigns = await prisma.campaign.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ campaigns });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch campaigns';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const payload = CampaignSchema.parse(body);
    const campaign = await prisma.campaign.create({ data: payload });
    return NextResponse.json({ campaign });
  } catch (error: unknown) {
    const status = error instanceof z.ZodError ? 422 : 500;
    const message = error instanceof Error ? error.message : 'Failed to create campaign';
    return NextResponse.json({ error: message }, { status });
  }
}
