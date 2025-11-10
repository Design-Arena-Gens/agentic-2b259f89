import { prisma } from "@/lib/prisma";
import { shortDate } from "@/lib/utils";

async function getActivity() {
  const [logs, failures] = await Promise.all([
    prisma.emailLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        lead: true,
        campaign: true,
        gmailAccount: true,
      },
    }),
    prisma.outreachTask.findMany({
      where: { status: "FAILED" },
      orderBy: { updatedAt: "desc" },
      take: 20,
      include: { lead: true, campaign: true },
    }),
  ]);

  return { logs, failures };
}

export default async function ActivityPage() {
  const { logs, failures } = await getActivity();

  return (
    <div className="space-y-10">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold text-white">Engagement Feed</h1>
        <p className="text-sm text-white/60">
          Monitor every outbound touchpoint, deliverability events, and sequence failures.
        </p>
      </header>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
          <h2 className="text-lg font-semibold text-white">Delivery Stream</h2>
          <p className="text-xs text-white/50">Last 50 events across all campaigns.</p>
          <div className="mt-5 space-y-3">
            {logs.length === 0 ? (
              <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-white/40">
                No activity recorded yet.
              </p>
            ) : (
              logs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-start justify-between rounded-xl border border-white/10 bg-white/[0.02] p-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {log.lead.name ?? log.lead.email}
                    </p>
                    <p className="text-xs text-white/50">
                      {log.status} • {log.campaign.name} • {log.gmailAccount?.email ?? "—"}
                    </p>
                    {log.error ? (
                      <p className="mt-2 text-xs text-rose-200">{log.error}</p>
                    ) : null}
                  </div>
                  <span className="text-xs text-white/40">{shortDate(log.createdAt)}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
          <h2 className="text-lg font-semibold text-white">Failure Diagnostics</h2>
          <p className="text-xs text-white/50">Retry queue automatically handles transient issues.</p>
          <div className="mt-5 space-y-3">
            {failures.length === 0 ? (
              <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-white/40">
                No failures detected. Inbox rotation and deliverability look healthy.
              </p>
            ) : (
              failures.map((task) => (
                <div
                  key={task.id}
                  className="rounded-xl border border-rose-400/20 bg-rose-500/5 p-4 text-sm text-rose-100"
                >
                  <div className="flex items-center justify-between text-xs uppercase tracking-wide">
                    <span>Stage {task.stage}</span>
                    <span>{shortDate(task.updatedAt)}</span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-white">
                    {task.lead.name ?? task.lead.email}
                  </p>
                  <p className="text-xs text-white/50">{task.campaign.name}</p>
                  {task.error ? (
                    <p className="mt-2 text-xs text-rose-200">{task.error}</p>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
