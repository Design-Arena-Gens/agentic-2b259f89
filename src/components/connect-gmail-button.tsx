"use client";

import { useState } from "react";

export function ConnectGmailButton() {
  const [loading, setLoading] = useState(false);

  async function handleConnect() {
    setLoading(true);
    try {
      const response = await fetch("/api/oauth/google/initiate");
      if (!response.ok) {
        throw new Error("Failed to create OAuth session");
      }
      const data = await response.json();
      if (data.url) {
        window.location.href = data.url as string;
      } else {
        throw new Error("Missing OAuth URL");
      }
    } catch (error) {
      console.error(error);
      alert("Unable to start Gmail OAuth. Check server logs.");
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleConnect}
      disabled={loading}
      className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-80"
    >
      {loading ? "Redirecting…" : "Connect Gmail Account"}
    </button>
  );
}
