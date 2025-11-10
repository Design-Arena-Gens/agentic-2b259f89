import { DateTime } from 'luxon';
import { prisma } from './prisma';
import { LeadStatus, TaskStatus } from '@prisma/client';

const DEFAULT_DELAY_MIN = 30;
const DEFAULT_DELAY_MAX = 120;

const DEFAULT_BATCH_SIZE = 100;

function getRandomDelaySeconds(minSeconds: number, maxSeconds: number) {
  const min = Math.max(minSeconds, 5);
  const max = Math.max(maxSeconds, min + 1);
  return Math.floor(Math.random() * (max - min + 1) + min);
}

function withinWindow(date: DateTime, startHour: number, endHour: number) {
  return date.hour >= startHour && date.hour < endHour;
}

function moveToNextWindow(date: DateTime, startHour: number, endHour: number) {
  if (withinWindow(date, startHour, endHour)) {
    return date;
  }

  if (date.hour >= endHour) {
    return date.plus({ days: 1 }).set({ hour: startHour, minute: 0, second: 0, millisecond: 0 });
  }

  return date.set({ hour: startHour, minute: 0, second: 0, millisecond: 0 });
}

export async function scheduleInitialTasksForCampaign(campaignId: string, options?: { limit?: number }) {
  const campaign = await prisma.campaign.findUnique({ where: { id: campaignId } });
  if (!campaign) {
    throw new Error('Campaign not found.');
  }

  const accounts = await prisma.gmailAccount.findMany({ where: { enabled: true } });
  if (accounts.length === 0) {
    throw new Error('No Gmail accounts connected.');
  }

  const leads = await prisma.lead.findMany({
    where: {
      campaignId,
      status: LeadStatus.PENDING,
      tasks: {
        none: {
          stage: 1,
        },
      },
    },
    take: options?.limit ?? DEFAULT_BATCH_SIZE,
  });

  if (leads.length === 0) {
    return { created: 0 };
  }

  const timezone = campaign.timezone ?? 'UTC';
  let cursor = moveToNextWindow(DateTime.utc().setZone(timezone), campaign.sendWindowStartHour, campaign.sendWindowEndHour);

  const tasksToCreate = leads.map((lead) => {
    const delaySeconds = getRandomDelaySeconds(DEFAULT_DELAY_MIN, DEFAULT_DELAY_MAX);
    cursor = cursor.plus({ seconds: delaySeconds });
    cursor = moveToNextWindow(cursor, campaign.sendWindowStartHour, campaign.sendWindowEndHour);
    return {
      leadId: lead.id,
      campaignId,
      status: TaskStatus.SCHEDULED,
      scheduledAt: cursor.toUTC().toJSDate(),
      stage: 1,
    };
  });

  await prisma.outreachTask.createMany({ data: tasksToCreate });

  return { created: tasksToCreate.length };
}

export async function rescheduleTask(taskId: string, delaySeconds?: number) {
  const task = await prisma.outreachTask.findUnique({
    where: { id: taskId },
    include: { campaign: true },
  });
  if (!task || !task.campaign) return null;

  const timezone = task.campaign.timezone ?? 'UTC';
  const delay = delaySeconds ?? getRandomDelaySeconds(DEFAULT_DELAY_MIN, DEFAULT_DELAY_MAX);
  const newDate = moveToNextWindow(
    DateTime.utc().setZone(timezone).plus({ seconds: delay }),
    task.campaign.sendWindowStartHour,
    task.campaign.sendWindowEndHour,
  );

  return prisma.outreachTask.update({
    where: { id: task.id },
    data: {
      status: TaskStatus.SCHEDULED,
      scheduledAt: newDate.toUTC().toJSDate(),
      error: null,
    },
  });
}
