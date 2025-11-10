"use client";

import { useState } from "react";

export function ScheduleCampaignButton({ campaignId }: { campaignId: string }) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSchedule() {
    setLoading(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/campaigns/${campaignId}/schedule`, {
        method: "POST",
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.error ?? "Failed to enqueue outreach");
      }
      const data = await response.json();
      setMessage(`Scheduled ${data.scheduled} tasks. Queue will run automatically.`);
      setTimeout(() => setMessage(null), 5000);
    } catch (error) {
      console.error(error);
      setMessage("Unable to schedule outreach. Check logs.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleSchedule}
        disabled={loading}
        className="inline-flex items-center justify-center rounded-lg border border-indigo-500/40 bg-indigo-500/20 px-3 py-2 text-xs font-semibold text-indigo-100 transition hover:bg-indigo-500/30 disabled:opacity-60"
      >
        {loading ? "Scheduling…" : "Schedule Sends"}
      </button>
      {message ? <p className="text-xs text-indigo-200">{message}</p> : null}
    </div>
  );
}
