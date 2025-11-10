"use client";

import { useState } from "react";

export function ProcessQueueButton() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleProcess() {
    setLoading(true);
    setMessage(null);
    try {
      const response = await fetch("/api/cron/process", {
        method: "POST",
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.error ?? "Queue processing failed");
      }
      const data = await response.json();
      setMessage(
        `Processed ${data.result.attempted} tasks: ${data.result.sent} sent, ${data.result.failed} failed.`
      );
    } catch (error) {
      console.error(error);
      setMessage("Queue processing failed. Check server logs.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleProcess}
        disabled={loading}
        className="inline-flex items-center justify-center rounded-lg border border-emerald-400/40 bg-emerald-500/20 px-4 py-2 text-xs font-semibold text-emerald-100 transition hover:bg-emerald-500/30 disabled:opacity-60"
      >
        {loading ? "Processing…" : "Run Queue Now"}
      </button>
      {message ? <p className="text-xs text-emerald-200">{message}</p> : null}
    </div>
  );
}
