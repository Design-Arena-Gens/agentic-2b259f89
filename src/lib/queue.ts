import { EmailStatus, LeadStatus, TaskStatus } from '@prisma/client';
import { prisma } from './prisma';
import { DateTime } from 'luxon';
import { shuffleArray } from './utils';
import { generatePersonalizedEmail } from './personalization';
import { sendGmailMessage } from './gmail';
import { rescheduleTask } from './scheduler';

const PROCESS_BATCH_SIZE = 20;

type ProcessResult = {
  attempted: number;
  sent: number;
  failed: number;
  skipped: number;
  rescheduled: number;
  noAccount: number;
};

async function getDailyUsageCounts() {
  const startOfDay = DateTime.utc().startOf('day').toJSDate();
  const usage = await prisma.emailLog.groupBy({
    by: ['gmailAccountId'],
    where: {
      createdAt: {
        gte: startOfDay,
      },
      status: EmailStatus.SENT,
    },
    _count: {
      _all: true,
    },
  });
  const usageMap = new Map<string, number>();
  for (const item of usage) {
    if (!item.gmailAccountId) continue;
    usageMap.set(item.gmailAccountId, item._count._all);
  }
  return usageMap;
}

async function selectAccount() {
  const accounts = await prisma.gmailAccount.findMany({ where: { enabled: true } });
  if (accounts.length === 0) return null;

  const usage = await getDailyUsageCounts();
  const shuffled = shuffleArray(accounts);
  const available = shuffled.find((account) => {
    const used = usage.get(account.id) ?? 0;
    return used < account.dailySendLimit;
  });
  return available ?? null;
}

export async function processOutreachQueue(limit = PROCESS_BATCH_SIZE) {
  const result: ProcessResult = {
    attempted: 0,
    sent: 0,
    failed: 0,
    skipped: 0,
    rescheduled: 0,
    noAccount: 0,
  };

  const dueTasks = await prisma.outreachTask.findMany({
    where: {
      status: TaskStatus.SCHEDULED,
      scheduledAt: {
        lte: new Date(),
      },
    },
    orderBy: { scheduledAt: 'asc' },
    take: limit,
    include: {
      lead: true,
      campaign: true,
    },
  });

  if (dueTasks.length === 0) {
    return result;
  }

  for (const task of dueTasks) {
    const locked = await prisma.outreachTask.updateMany({
      where: { id: task.id, status: TaskStatus.SCHEDULED },
      data: { status: TaskStatus.SENDING },
    });
    if (locked.count === 0) {
      result.skipped += 1;
      continue;
    }

    result.attempted += 1;

    const account = await selectAccount();
    if (!account) {
      await rescheduleTask(task.id, 900);
      await prisma.outreachTask.update({
        where: { id: task.id },
        data: { status: TaskStatus.SCHEDULED },
      });
      result.noAccount += 1;
      continue;
    }

    try {
      const generated = await generatePersonalizedEmail({ lead: task.lead, campaign: task.campaign, stage: task.stage });

      const response = await sendGmailMessage(account, {
        to: task.lead.email,
        subject: generated.subject,
        body: generated.body,
      });

      await prisma.$transaction([
        prisma.outreachTask.update({
          where: { id: task.id },
          data: {
            status: TaskStatus.SENT,
            sentAt: new Date(),
            subject: generated.subject,
            body: generated.body,
            gmailAccountId: account.id,
          },
        }),
        prisma.lead.update({
          where: { id: task.leadId },
          data: {
            status: task.stage === 1 ? LeadStatus.CONTACTED : task.lead.status,
            lastContact: new Date(),
          },
        }),
        prisma.emailLog.create({
          data: {
            taskId: task.id,
            leadId: task.leadId,
            campaignId: task.campaignId,
            gmailAccountId: account.id,
            status: EmailStatus.SENT,
            subject: generated.subject,
            body: generated.body,
            messageId: response.id ?? undefined,
            threadId: response.threadId ?? undefined,
          },
        }),
      ]);

      result.sent += 1;

      if (task.stage < task.campaign.maxFollowUps) {
        const nextSchedule = DateTime.utc()
          .plus({ days: task.campaign.followUpDelayDays })
          .plus({ minutes: Math.floor(Math.random() * 45) + 5 });
        const adjusted = nextSchedule.setZone(task.campaign.timezone ?? 'UTC');

        await prisma.outreachTask.create({
          data: {
            leadId: task.leadId,
            campaignId: task.campaignId,
            stage: task.stage + 1,
            status: TaskStatus.SCHEDULED,
            scheduledAt: adjusted.toUTC().toJSDate(),
          },
        });
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      await prisma.$transaction([
        prisma.outreachTask.update({
          where: { id: task.id },
          data: {
            status: TaskStatus.FAILED,
            error: message,
          },
        }),
        prisma.emailLog.create({
          data: {
            taskId: task.id,
            leadId: task.leadId,
            campaignId: task.campaignId,
            gmailAccountId: account.id,
            status: EmailStatus.FAILED,
            error: message,
          },
        }),
      ]);
      await rescheduleTask(task.id, 1800);
      result.failed += 1;
    }
  }

  return result;
}
