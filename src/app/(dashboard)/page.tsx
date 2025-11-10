import { prisma } from "@/lib/prisma";
import { formatNumber, shortDate } from "@/lib/utils";
import { DateTime } from "luxon";

async function getDashboardData() {
  const todayStart = DateTime.utc().startOf("day").toJSDate();
  const todayEnd = DateTime.utc().endOf("day").toJSDate();

  const [campaigns, leads, accounts, sentToday, scheduledToday, recentLogs, upcomingTasks] =
    await Promise.all([
      prisma.campaign.count(),
      prisma.lead.count(),
      prisma.gmailAccount.count({ where: { enabled: true } }),
      prisma.emailLog.count({
        where: {
          status: "SENT",
          createdAt: {
            gte: todayStart,
          },
        },
      }),
      prisma.outreachTask.count({
        where: {
          status: "SCHEDULED",
          scheduledAt: {
            gte: todayStart,
            lte: todayEnd,
          },
        },
      }),
      prisma.emailLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
        include: {
          lead: true,
          campaign: true,
          gmailAccount: true,
        },
      }),
      prisma.outreachTask.findMany({
        where: {
          status: "SCHEDULED",
          scheduledAt: {
            gte: new Date(),
          },
        },
        orderBy: { scheduledAt: "asc" },
        take: 8,
        include: {
          lead: true,
          campaign: true,
        },
      }),
    ]);

  return {
    campaigns,
    leads,
    accounts,
    sentToday,
    scheduledToday,
    recentLogs,
    upcomingTasks,
  };
}

export default async function DashboardPage() {
  const data = await getDashboardData();

  return (
    <div className="space-y-10">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Active Campaigns"
          value={formatNumber(data.campaigns)}
          subtitle="Running outreach flows"
        />
        <StatCard
          title="Qualified Leads"
          value={formatNumber(data.leads)}
          subtitle="Unique prospects loaded"
        />
        <StatCard
          title="Sent Today"
          value={formatNumber(data.sentToday)}
          subtitle="Delivered across mailboxes"
        />
        <StatCard
          title="Scheduled Today"
          value={formatNumber(data.scheduledToday)}
          subtitle="Next touchpoints queued"
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 shadow-lg shadow-indigo-500/5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white">
                Upcoming Sends
              </h2>
              <p className="text-sm text-white/50">
                Next wave of outreach touchpoints.
              </p>
            </div>
            <span className="rounded-full bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-200">
              {formatNumber(data.upcomingTasks.length)} queued
            </span>
          </div>
          <div className="mt-6 space-y-4">
            {data.upcomingTasks.length === 0 ? (
              <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-white/40">
                No tasks scheduled. Import leads and launch a campaign to begin
                automated outreach.
              </p>
            ) : (
              data.upcomingTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.02] px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-medium text-white">
                      {task.lead.name ?? task.lead.email}
                    </p>
                    <p className="text-xs text-white/50">
                      {task.campaign.name} • Stage {task.stage}
                    </p>
                  </div>
                  <div className="text-right text-xs text-indigo-200">
                    {shortDate(task.scheduledAt)}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 shadow-lg shadow-indigo-500/5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white">
                Live Delivery Feed
              </h2>
              <p className="text-sm text-white/50">
                Streaming trail of outbound touchpoints.
              </p>
            </div>
            <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-200">
              Real-time
            </span>
          </div>
          <div className="mt-6 space-y-4">
            {data.recentLogs.length === 0 ? (
              <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-white/40">
                No activity logged yet. Once outreach begins you will see every
                email dispatched here.
              </p>
            ) : (
              data.recentLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.02] px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {log.lead.name ?? log.lead.email}
                    </p>
                    <p className="text-xs text-white/50">
                      {log.status} • {log.campaign.name}
                    </p>
                  </div>
                  <div className="text-right text-xs text-white/40">
                    {shortDate(log.createdAt)}
                    <br />
                    <span className="text-white/30">
                      {log.gmailAccount?.email ?? "—"}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-gradient-to-br from-indigo-500/10 via-slate-900 to-slate-950 p-[1px]">
        <div className="rounded-[18px] bg-slate-950/80 p-8">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <InsightPill
              title="Mailbox Coverage"
              value={`${formatNumber(data.accounts)} account${
                data.accounts === 1 ? "" : "s"
              } live`}
              description="Rotate across mailboxes to stay under per-account limits."
            />
            <InsightPill
              title="AI Personalization"
              value="LLM-driven copy"
              description="Every send is bespoke with live research prompts."
            />
            <InsightPill
              title="Safe-Scaling"
              value="Randomized cadences"
              description="30-120s jitter, daily pacing, timezone aware sending."
            />
            <InsightPill
              title="Follow-up Intelligence"
              value="Automated sequences"
              description="Configurable touches with dynamic timing and copy."
            />
          </div>
        </div>
      </section>
    </div>
  );
}

function StatCard({
  title,
  value,
  subtitle,
}: {
  title: string;
  value: string;
  subtitle: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 shadow-lg shadow-indigo-500/10">
      <p className="text-sm font-medium text-white/70">{title}</p>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-white">
        {value}
      </p>
      <p className="mt-2 text-xs text-white/40">{subtitle}</p>
    </div>
  );
}

function InsightPill({
  title,
  value,
  description,
}: {
  title: string;
  value: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-6">
      <p className="text-sm font-medium text-indigo-200">{title}</p>
      <p className="mt-3 text-lg font-semibold text-white">{value}</p>
      <p className="mt-2 text-sm text-white/50">{description}</p>
    </div>
  );
}
