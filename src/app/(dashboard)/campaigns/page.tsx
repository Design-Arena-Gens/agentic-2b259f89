import { prisma } from "@/lib/prisma";
import { CampaignForm } from "@/components/campaign-form";
import { ScheduleCampaignButton } from "@/components/schedule-campaign-button";
import { DateTime } from "luxon";

async function getCampaigns() {
  const campaigns = await prisma.campaign.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: { leads: true, tasks: true },
      },
    },
  });

  const sentCounts = await prisma.emailLog.groupBy({
    by: ["campaignId"],
    where: {
      status: "SENT",
      createdAt: {
        gte: DateTime.utc().startOf("day").toJSDate(),
      },
    },
    _count: { _all: true },
  });

  const sentMap = new Map(sentCounts.map((item) => [item.campaignId, item._count._all]));

  return campaigns.map((campaign) => ({
    ...campaign,
    sentToday: sentMap.get(campaign.id) ?? 0,
  }));
}

export default async function CampaignsPage() {
  const campaigns = await getCampaigns();

  return (
    <div className="space-y-10">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold text-white">Campaign Command</h1>
        <p className="text-sm text-white/60">
          Configure AI-assisted cadences, daily pacing, and safe warm-up envelopes for each market segment.
        </p>
      </header>

      <CampaignForm />

      <section className="grid gap-6">
        {campaigns.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/20 bg-white/[0.02] p-10 text-center text-sm text-white/40">
            No campaigns in flight yet. Create one above to begin orchestrating outbound sequences.
          </div>
        ) : (
          campaigns.map((campaign) => (
            <article
              key={campaign.id}
              className="rounded-2xl border border-white/10 bg-white/[0.025] p-6 shadow-lg shadow-indigo-500/10"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-semibold text-white">{campaign.name}</h2>
                  {campaign.description ? (
                    <p className="mt-1 text-sm text-white/60">{campaign.description}</p>
                  ) : null}
                </div>
                <ScheduleCampaignButton campaignId={campaign.id} />
              </div>
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Metric label="Leads Linked" value={campaign._count.leads} />
                <Metric label="Tasks Planned" value={campaign._count.tasks} />
                <Metric label="Sent Today" value={campaign.sentToday} />
                <Metric
                  label="Send Window"
                  value={`${campaign.sendWindowStartHour}:00 – ${campaign.sendWindowEndHour}:00 ${campaign.timezone}`}
                />
              </div>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <InfoBlock title="AI Prompt" value={campaign.personalizePrompt ?? "—"} />
                <InfoBlock title="Follow-up Strategy" value={campaign.followUpStrategy ?? "—"} />
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.035] p-4">
      <p className="text-xs uppercase tracking-wide text-white/40">{label}</p>
      <p className="mt-2 text-lg font-semibold text-white">{value}</p>
    </div>
  );
}

function InfoBlock({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm text-white/70">
      <p className="text-xs uppercase tracking-wide text-white/40">{title}</p>
      <p className="mt-2 whitespace-pre-wrap text-white/80">{value}</p>
    </div>
  );
}
