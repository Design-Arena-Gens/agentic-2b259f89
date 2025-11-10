"use client";

import { useState } from "react";

export function CampaignForm() {
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [timezone, setTimezone] = useState("UTC");
  const [dailySendGoal, setDailySendGoal] = useState(200);
  const [sendWindowStartHour, setSendWindowStartHour] = useState(9);
  const [sendWindowEndHour, setSendWindowEndHour] = useState(17);
  const [maxFollowUps, setMaxFollowUps] = useState(2);
  const [followUpDelayDays, setFollowUpDelayDays] = useState(3);
  const [personalizePrompt, setPersonalizePrompt] = useState(
    "Personalize using the company website and niche. Highlight a relevant insight and connect it to the value proposition."
  );
  const [followUpStrategy, setFollowUpStrategy] = useState(
    "Follow up every 3 days with a shorter note referencing value and adding a fresh angle."
  );
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const response = await fetch("/api/campaigns", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          description,
          timezone,
          dailySendGoal,
          personalizePrompt,
          followUpStrategy,
          sendWindowStartHour,
          sendWindowEndHour,
          maxFollowUps,
          followUpDelayDays,
        }),
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.error ?? "Failed to create campaign");
      }
      setMessage("Campaign created successfully.");
      setName("");
      setDescription("");
      window.location.reload();
    } catch (error) {
      console.error(error);
      setMessage("Unable to create campaign. Check console for details.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="grid gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-6"
    >
      <div>
        <h2 className="text-lg font-semibold text-white">Create Campaign</h2>
        <p className="text-sm text-white/60">
          Configure AI prompts, pacing, and follow-up intelligence.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-xs font-semibold uppercase tracking-wide text-white/60">
          Name
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white focus:border-indigo-400 focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold uppercase tracking-wide text-white/60">
          Timezone
          <input
            value={timezone}
            onChange={(event) => setTimezone(event.target.value)}
            className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white focus:border-indigo-400 focus:outline-none"
          />
        </label>
      </div>
      <label className="flex flex-col gap-1 text-xs font-semibold uppercase tracking-wide text-white/60">
        Description
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={2}
          className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white focus:border-indigo-400 focus:outline-none"
        />
      </label>
      <div className="grid gap-3 sm:grid-cols-4">
        <label className="flex flex-col gap-1 text-xs font-semibold uppercase tracking-wide text-white/60">
          Daily Send Goal
          <input
            type="number"
            min={10}
            max={2000}
            value={dailySendGoal}
            onChange={(event) => setDailySendGoal(Number(event.target.value))}
            className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white focus:border-indigo-400 focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold uppercase tracking-wide text-white/60">
          Send Window Start
          <input
            type="number"
            min={0}
            max={23}
            value={sendWindowStartHour}
            onChange={(event) =>
              setSendWindowStartHour(Number(event.target.value))
            }
            className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white focus:border-indigo-400 focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold uppercase tracking-wide text-white/60">
          Send Window End
          <input
            type="number"
            min={1}
            max={24}
            value={sendWindowEndHour}
            onChange={(event) =>
              setSendWindowEndHour(Number(event.target.value))
            }
            className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white focus:border-indigo-400 focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold uppercase tracking-wide text-white/60">
          Max Follow-ups
          <input
            type="number"
            min={0}
            max={5}
            value={maxFollowUps}
            onChange={(event) => setMaxFollowUps(Number(event.target.value))}
            className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white focus:border-indigo-400 focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold uppercase tracking-wide text-white/60">
          Follow-up Delay (days)
          <input
            type="number"
            min={1}
            max={14}
            value={followUpDelayDays}
            onChange={(event) =>
              setFollowUpDelayDays(Number(event.target.value))
            }
            className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white focus:border-indigo-400 focus:outline-none"
          />
        </label>
      </div>
      <label className="flex flex-col gap-1 text-xs font-semibold uppercase tracking-wide text-white/60">
        Personalization Prompt
        <textarea
          value={personalizePrompt}
          onChange={(event) => setPersonalizePrompt(event.target.value)}
          rows={3}
          className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white focus:border-indigo-400 focus:outline-none"
        />
      </label>
      <label className="flex flex-col gap-1 text-xs font-semibold uppercase tracking-wide text-white/60">
        Follow-up Strategy
        <textarea
          value={followUpStrategy}
          onChange={(event) => setFollowUpStrategy(event.target.value)}
          rows={2}
          className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white focus:border-indigo-400 focus:outline-none"
        />
      </label>
      <button
        type="submit"
        disabled={loading}
        className="inline-flex items-center justify-center rounded-xl bg-indigo-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 transition hover:bg-indigo-400 disabled:opacity-70"
      >
        {loading ? "Creating…" : "Create Campaign"}
      </button>
      {message ? <p className="text-xs text-white/50">{message}</p> : null}
    </form>
  );
}
