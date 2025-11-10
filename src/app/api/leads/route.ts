import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { LeadStatus, Prisma } from '@prisma/client';

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const campaignId = url.searchParams.get('campaignId') ?? undefined;
  const status = url.searchParams.get('status') ?? undefined;

  const where: Prisma.LeadWhereInput = {};
  if (campaignId) where.campaignId = campaignId;
  if (status && Object.values(LeadStatus).includes(status as LeadStatus)) {
    where.status = status as LeadStatus;
  }

  try {
    const leads = await prisma.lead.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ leads });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch leads';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
