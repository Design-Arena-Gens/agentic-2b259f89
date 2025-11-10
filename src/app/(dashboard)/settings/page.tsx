import { ProcessQueueButton } from "@/components/process-queue-button";

const REQUIRED_ENV = [
  { key: "OPENAI_API_KEY", description: "Required for AI personalization" },
  { key: "GMAIL_CLIENT_ID", description: "Google Cloud OAuth client ID" },
  { key: "GMAIL_CLIENT_SECRET", description: "Google Cloud OAuth secret" },
  {
    key: "GMAIL_REDIRECT_URI",
    description: "Redirect URI configured in Google Cloud console",
  },
];

export default function SettingsPage() {
  const envStatus = REQUIRED_ENV.map((item) => ({
    ...item,
    present: Boolean(process.env[item.key]),
  }));

  return (
    <div className="space-y-10">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold text-white">Automation Settings</h1>
        <p className="text-sm text-white/60">
          Configure environment variables, Gmail OAuth credentials, and cron automation.
        </p>
      </header>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
          <h2 className="text-lg font-semibold text-white">Environment Health</h2>
          <p className="text-xs text-white/50">
            These secrets are loaded at build time. Update via Vercel project settings or .env file locally.
          </p>
          <ul className="mt-5 space-y-3 text-sm">
            {envStatus.map((item) => (
              <li
                key={item.key}
                className={`flex items-center justify-between rounded-xl border px-4 py-3 ${
                  item.present
                    ? "border-emerald-400/20 bg-emerald-500/10 text-emerald-100"
                    : "border-rose-400/30 bg-rose-500/10 text-rose-100"
                }`}
              >
                <div>
                  <p className="font-semibold">{item.key}</p>
                  <p className="text-xs opacity-80">{item.description}</p>
                </div>
                <span className="text-xs uppercase tracking-wide">
                  {item.present ? "Configured" : "Missing"}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
          <h2 className="text-lg font-semibold text-white">Manual Queue Trigger</h2>
          <p className="text-xs text-white/50">
            The outreach queue runs automatically via cron, but you can force a manual run below.
          </p>
          <div className="mt-4">
            <ProcessQueueButton />
          </div>
          <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.02] p-4 text-xs text-white/50">
            <p className="font-semibold text-white">Suggested Vercel Cron</p>
            <p className="mt-2 font-mono text-[11px] text-indigo-200">
              vercel cron add &quot;*/5 * * * *&quot; https://agentic-2b259f89.vercel.app/api/cron/process
            </p>
            <p className="mt-3">
              This keeps the queue draining every 5 minutes with random jitter applied to each send.
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 text-sm text-white/60">
        <h2 className="text-lg font-semibold text-white">Gmail OAuth Setup</h2>
        <ol className="mt-4 space-y-3 list-decimal pl-5">
          <li>
            In Google Cloud Console, create an OAuth 2.0 Client ID (Web) with redirect URL{" "}
            <span className="font-mono text-xs text-indigo-200">
              https://agentic-2b259f89.vercel.app/api/oauth/google/callback
            </span>
          </li>
          <li>Add the scopes: gmail.send, gmail.labels, gmail.metadata, userinfo.email, userinfo.profile.</li>
          <li>Expose the credentials as environment variables in Vercel and redeploy.</li>
          <li>
            Connect each Gmail inbox above. Tokens are stored encrypted in the database for rotation.
          </li>
        </ol>
      </section>
    </div>
  );
}
