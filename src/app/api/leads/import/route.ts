import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import { LeadStatus } from '@prisma/client';

const LeadPayload = z.object({
  email: z.string().email(),
  name: z.string().optional(),
  company: z.string().optional(),
  niche: z.string().optional(),
  website: z.string().url().optional(),
  tags: z.array(z.string()).optional(),
  notes: z.string().optional(),
});

const ImportPayload = z.object({
  leads: z.array(LeadPayload).min(1),
  campaignId: z.string().cuid().optional(),
  status: z.nativeEnum(LeadStatus).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const payload = ImportPayload.parse(body);

    const createdLeads: string[] = [];
    for (const lead of payload.leads) {
      const existing = await prisma.lead.findFirst({
        where: {
          email: lead.email,
          campaignId: payload.campaignId ?? null,
        },
      });

      if (existing) {
        await prisma.lead.update({
          where: { id: existing.id },
          data: {
            name: lead.name ?? undefined,
            company: lead.company ?? undefined,
            niche: lead.niche ?? undefined,
            website: lead.website ?? undefined,
            notes: lead.notes ?? undefined,
            status: payload.status ?? LeadStatus.PENDING,
            tags: lead.tags ?? undefined,
          },
        });
      } else {
        await prisma.lead.create({
          data: {
            email: lead.email,
            name: lead.name,
            company: lead.company,
            niche: lead.niche,
            website: lead.website,
            notes: lead.notes,
            campaignId: payload.campaignId,
            status: payload.status ?? LeadStatus.PENDING,
            tags: lead.tags ?? undefined,
          },
        });
        createdLeads.push(lead.email);
      }
    }

    return NextResponse.json({ imported: createdLeads.length });
  } catch (error: unknown) {
    const status = error instanceof z.ZodError ? 422 : 500;
    const message = error instanceof Error ? error.message : 'Failed to import leads';
    return NextResponse.json({ error: message }, { status });
  }
}
