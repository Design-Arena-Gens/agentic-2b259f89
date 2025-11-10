"use client";

import { useState } from "react";

export function DisconnectAccountButton({ id }: { id: string }) {
  const [loading, setLoading] = useState(false);

  async function handleDisconnect() {
    if (!confirm("Disconnect this mailbox?")) return;
    setLoading(true);
    try {
      const response = await fetch(`/api/accounts/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        throw new Error("Failed to disconnect");
      }
      window.location.reload();
    } catch (error) {
      console.error(error);
      alert("Unable to disconnect account.");
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleDisconnect}
      disabled={loading}
      className="rounded-lg border border-white/20 px-3 py-2 text-xs font-medium text-white/70 transition hover:border-red-400 hover:text-red-200 disabled:cursor-wait"
    >
      {loading ? "Removing…" : "Disconnect"}
    </button>
  );
}
