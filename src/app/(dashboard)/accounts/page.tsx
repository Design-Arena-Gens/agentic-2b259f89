import { prisma } from "@/lib/prisma";
import { ConnectGmailButton } from "@/components/connect-gmail-button";
import { DisconnectAccountButton } from "@/components/account-actions";
import { DateTime } from "luxon";
import { formatNumber } from "@/lib/utils";

async function getAccounts() {
  const accounts = await prisma.gmailAccount.findMany({
    orderBy: { createdAt: "desc" },
  });

  const usage = await prisma.emailLog.groupBy({
    by: ["gmailAccountId"],
    where: {
      status: "SENT",
      createdAt: {
        gte: DateTime.utc().startOf("day").toJSDate(),
      },
    },
    _count: { _all: true },
  });

  const usageMap = new Map(
    usage
      .filter((item) => item.gmailAccountId)
      .map((item) => [item.gmailAccountId as string, item._count._all])
  );

  return accounts.map((account) => ({
    ...account,
    sentToday: usageMap.get(account.id) ?? 0,
  }));
}

export default async function AccountsPage() {
  const accounts = await getAccounts();
  const totalCapacity = accounts.reduce(
    (acc, item) => acc + item.dailySendLimit,
    0
  );

  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-center justify-between gap-6">
        <div>
          <h1 className="text-2xl font-semibold text-white">
            Gmail Mailbox Control
          </h1>
          <p className="text-sm text-white/60">
            Connect multiple inboxes, rotate safely, and stay compliant with
            Gmail sending limits.
          </p>
        </div>
        <ConnectGmailButton />
      </header>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
          <p className="text-sm font-medium text-indigo-200">
            Mailboxes Connected
          </p>
          <p className="mt-3 text-3xl font-semibold text-white">
            {formatNumber(accounts.length)}
          </p>
          <p className="mt-2 text-xs text-white/40">
            Each account can safely deliver up to 500 emails per 24 hours.
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
          <p className="text-sm font-medium text-indigo-200">
            Daily Send Capacity
          </p>
          <p className="mt-3 text-3xl font-semibold text-white">
            {formatNumber(totalCapacity)}
          </p>
          <p className="mt-2 text-xs text-white/40">
            Spread outreach evenly to keep individual sender reputation high.
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
          <p className="text-sm font-medium text-indigo-200">
            Rotation Strategy
          </p>
          <p className="mt-3 text-xl font-semibold text-white">
            Randomized 30-120s jitter
          </p>
          <p className="mt-2 text-xs text-white/40">
            System staggers sends automatically to mimic human outreach.
          </p>
        </div>
      </section>

      <section className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {accounts.length === 0 ? (
          <div className="col-span-full rounded-2xl border border-dashed border-white/20 bg-white/[0.02] p-10 text-center text-sm text-white/40">
            No mailboxes connected yet. Use the connect button to authorize Gmail
            accounts via OAuth 2.0 with offline refresh tokens.
          </div>
        ) : (
          accounts.map((account) => (
            <article
              key={account.id}
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-6"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-white">
                    {account.email}
                  </p>
                  <p className="text-xs text-white/50">
                    {account.label ?? "Unnamed inbox"}
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    account.enabled
                      ? "bg-emerald-500/10 text-emerald-200"
                      : "bg-white/10 text-white/50"
                  }`}
                >
                  {account.enabled ? "Active" : "Paused"}
                </span>
              </div>
              <dl className="mt-6 space-y-3 text-xs text-white/60">
                <div className="flex justify-between">
                  <dt>Sent today</dt>
                  <dd>
                    {formatNumber(account.sentToday)} /{" "}
                    {formatNumber(account.dailySendLimit)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt>Daily target</dt>
                  <dd>{formatNumber(account.dailySendTarget)} per day</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Delay window</dt>
                  <dd>
                    {account.sendDelayMinSeconds}s –{" "}
                    {account.sendDelayMaxSeconds}s
                  </dd>
                </div>
              </dl>
              <div className="mt-6 flex items-center justify-between">
                <p className="text-xs text-white/40">
                  Last sync:{" "}
                  {account.lastSyncedAt
                    ? new Date(account.lastSyncedAt).toLocaleString()
                    : "Never"}
                </p>
                <DisconnectAccountButton id={account.id} />
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
