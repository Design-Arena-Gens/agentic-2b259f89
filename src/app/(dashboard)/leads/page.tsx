import { prisma } from "@/lib/prisma";
import { LeadImportForm } from "@/components/lead-import-form";
import { formatNumber } from "@/lib/utils";
import { LeadStatus, Prisma } from "@prisma/client";

async function getLeadData() {
  const [leads, campaigns, statusGroups] = await Promise.all([
    prisma.lead.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { campaign: true },
    }),
    prisma.campaign.findMany({
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true },
    }),
    prisma.lead.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
  ]);

  const statusMap = new Map<LeadStatus, number>(
    statusGroups.map((group) => [group.status, group._count._all])
  );

  return { leads, campaigns, statusMap };
}

export default async function LeadsPage() {
  const { leads, campaigns, statusMap } = await getLeadData();

  return (
    <div className="space-y-10">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold text-white">Lead Intelligence</h1>
        <p className="text-sm text-white/60">
          Centralize prospects across niches, auto-clean duplicates, and prep sequences for Launch Control.
        </p>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[LeadStatus.PENDING, LeadStatus.CONTACTED, LeadStatus.RESPONDED, LeadStatus.UNSUBSCRIBED].map((status) => (
          <div key={status} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <p className="text-xs font-medium text-white/50">{status}</p>
            <p className="mt-2 text-2xl font-semibold text-white">
              {formatNumber(statusMap.get(status) ?? 0)}
            </p>
          </div>
        ))}
      </section>

      <LeadImportForm campaigns={campaigns} />

      <section className="rounded-2xl border border-white/10 bg-white/[0.02]">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-white/10 text-left text-sm text-white/70">
            <thead className="text-xs uppercase text-white/40">
              <tr>
                <th className="px-4 py-3 font-medium">Lead</th>
                <th className="px-4 py-3 font-medium">Company</th>
                <th className="px-4 py-3 font-medium">Niche</th>
                <th className="px-4 py-3 font-medium">Campaign</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Tags</th>
                <th className="px-4 py-3 font-medium">Last Contact</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {leads.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-center text-sm text-white/40" colSpan={7}>
                    No leads captured yet. Import a CSV or sync from Google Sheets.
                  </td>
                </tr>
              ) : (
                leads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-white/[0.03]">
                    <td className="px-4 py-4">
                      <div className="font-medium text-white">{lead.name ?? lead.email}</div>
                      <div className="text-xs text-white/40">{lead.email}</div>
                    </td>
                    <td className="px-4 py-4">{lead.company ?? "—"}</td>
                    <td className="px-4 py-4">{lead.niche ?? "—"}</td>
                    <td className="px-4 py-4">{lead.campaign?.name ?? "Unassigned"}</td>
                    <td className="px-4 py-4">
                      <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/70">
                        {lead.status}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <TagList tags={lead.tags} />
                    </td>
                    <td className="px-4 py-4 text-xs text-white/40">
                      {lead.lastContact ? new Date(lead.lastContact).toLocaleString() : "Never"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function TagList({ tags }: { tags: Prisma.JsonValue | null }) {
  if (!tags) return <span className="text-white/30">—</span>;
  const parsed = Array.isArray(tags)
    ? tags.filter((tag): tag is string => typeof tag === "string")
    : [];
  if (!parsed.length) return <span className="text-white/30">—</span>;
  return (
    <div className="flex flex-wrap gap-1 text-xs">
      {parsed.map((tag: string) => (
        <span key={tag} className="rounded-full bg-indigo-500/10 px-2 py-1 text-indigo-100">
          {tag}
        </span>
      ))}
    </div>
  );
}
