# Agentic Outreach Automation

Agentic Outreach Automation is a full-stack Next.js platform that orchestrates AI-personalised cold email campaigns across rotating Gmail inboxes. Leads flow in from CSV (or Google Sheets), copy is generated on the fly via OpenAI, and tasks are scheduled with randomised delays to stay within Gmail’s safety limits.

## ✨ Capabilities

- **Gmail OAuth 2.0 integration** – connect multiple inboxes and rotate intelligently
- **Lead ingestion pipeline** – import CSVs (name, email, company, niche, website, tags) with duplicate prevention
- **Campaign brain** – configure daily send goals, send windows, and follow-up strategy per campaign
- **AI personalisation** – prompt-engineered outreach powered by OpenAI Responses API
- **Task scheduler** – timezone-aware queue with 30–120s random jitter between sends
- **Automatic follow-ups** – multi-stage sequences with configurable delay
- **Activity intelligence** – live delivery feed, failure diagnostics, and manual queue trigger

## 🧱 Tech Stack

- Next.js 16 (App Router) + Tailwind CSS 4
- Prisma ORM + SQLite (local) / Postgres (production recommended)
- Google APIs (gmail.send & profile scopes)
- OpenAI Responses API (gpt-4.1-mini)

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Generate Prisma client
npx prisma generate

# Launch database (SQLite local) and apply schema
npx prisma migrate dev --name init

# Start dev server
npm run dev
```

Visit `http://localhost:3000`.

## 🔐 Environment Variables

Update `.env` (local) or Vercel project settings (production).

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | SQLite URI locally (`file:./prisma/dev.db`). Use Postgres in production. |
| `OPENAI_API_KEY` | OpenAI key with Responses API access for personalisation. |
| `GMAIL_CLIENT_ID` | OAuth 2.0 Client ID from Google Cloud. |
| `GMAIL_CLIENT_SECRET` | OAuth 2.0 Client Secret. |
| `GMAIL_REDIRECT_URI` | Redirect URL (e.g. `http://localhost:3000/api/oauth/google/callback` in local, `https://agentic-2b259f89.vercel.app/api/oauth/google/callback` in prod). |
| `GOOGLE_SHEETS_API_KEY` | Optional – use if you extend the lead importer to pull Google Sheets directly. |

Restart the dev server after changing env vars.

## 📬 Gmail OAuth Setup

1. In Google Cloud Console create an **OAuth client (Web)** under *APIs & Services → Credentials*.
2. Add the redirect URI(s) listed above.
3. Enable the scopes:
   ```
   https://www.googleapis.com/auth/gmail.send
   https://www.googleapis.com/auth/gmail.labels
   https://www.googleapis.com/auth/gmail.metadata
   https://www.googleapis.com/auth/userinfo.email
   https://www.googleapis.com/auth/userinfo.profile
   ```
4. Store the client ID and secret in environment variables.
5. In the app, head to **Gmail Mailbox Control → Connect Gmail Account** and authorise each inbox (offline access is requested automatically).

## 🤖 AI Personalisation

The project uses the OpenAI Responses API (`gpt-4.1-mini`) from `src/lib/personalization.ts`. Every task passes `{name, company, niche, website, tags}` plus the campaign prompt + stage to craft bespoke subject lines and HTML bodies. Ensure `OPENAI_API_KEY` is set before queue processing.

## 🕒 Queue & Scheduling

- Initial tasks are created via **Campaigns → Schedule Sends** (or automatically after importing leads if you extend the workflow).
- Random delay per task: 30–120 seconds, respecting campaign send windows and timezone.
- Follow-ups are scheduled automatically (default every 3 days) until `maxFollowUps`.
- Manual trigger available under **Settings → Run Queue Now** (POST `/api/cron/process`).

### Suggested Vercel Cron

```bash
vercel cron add "*/5 * * * *" https://agentic-2b259f89.vercel.app/api/cron/process
```

This keeps the queue draining every ~5 minutes.

## 📊 Data Model Overview

Defined in `prisma/schema.prisma`:

- `GmailAccount` – OAuth tokens and pacing controls
- `Lead` – imported prospects (unique per campaign)
- `Campaign` – send window, prompts, follow-up strategy
- `OutreachTask` – queue of pending/sent/follow-up actions
- `EmailLog` – immutable audit trail
- `Setting` – reserved for misc config

## ✅ Testing Before Deploy

```bash
npm run lint
npm run build
```

Run the queue manually (`POST /api/cron/process`) only after connecting at least one Gmail inbox and importing leads.

## 📦 Deployment

1. Ensure Prisma is pointing at a production-grade Postgres (e.g. Vercel Postgres) and run `prisma migrate deploy`.
2. Configure env vars on Vercel (`OPENAI_API_KEY`, Gmail creds, `DATABASE_URL`, etc.).
3. Deploy:
   ```bash
   vercel deploy --prod --yes --token $VERCEL_TOKEN --name agentic-2b259f89
   ```
4. After deploy propagates run:
   ```bash
   curl https://agentic-2b259f89.vercel.app
   ```

## 🗺️ Roadmap Ideas

- Google Sheets direct sync with service account
- Deliverability analytics (opens/replies)
- Warm-up mailbox monitoring
- Role-based access with Supabase Auth

Enjoy fully autonomous, AI-personalised outbound at scale! 🚀
