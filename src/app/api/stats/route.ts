import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { DateTime } from 'luxon';
import { EmailStatus, TaskStatus } from '@prisma/client';

export async function GET() {
  try {
    const [campaigns, leads, accounts, tasksDueToday, sentToday] = await Promise.all([
      prisma.campaign.count(),
      prisma.lead.count(),
      prisma.gmailAccount.count({ where: { enabled: true } }),
      prisma.outreachTask.count({
        where: {
          status: TaskStatus.SCHEDULED,
          scheduledAt: {
            gte: DateTime.utc().startOf('day').toJSDate(),
            lte: DateTime.utc().endOf('day').toJSDate(),
          },
        },
      }),
      prisma.emailLog.count({
        where: {
          status: EmailStatus.SENT,
          createdAt: {
            gte: DateTime.utc().startOf('day').toJSDate(),
          },
        },
      }),
    ]);

    return NextResponse.json({
      campaigns,
      leads,
      activeAccounts: accounts,
      tasksDueToday,
      sentToday,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch stats';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
