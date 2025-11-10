"use client";

import { useState, type ChangeEvent } from "react";
import Papa from "papaparse";

type CampaignOption = {
  id: string;
  name: string;
};

export function LeadImportForm({ campaigns }: { campaigns: CampaignOption[] }) {
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [campaignId, setCampaignId] = useState(campaigns[0]?.id ?? "");
  const [leadStatus, setLeadStatus] = useState("PENDING");

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setStatus("Parsing CSV…");

    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        try {
          const leads = results.data
            .filter((row) => row.email && row.email.includes("@"))
            .map((row) => ({
              email: row.email.trim(),
              name: row.name?.trim() || undefined,
              company: row.company?.trim() || undefined,
              niche: row.niche?.trim() || undefined,
              website: row.website?.trim() || undefined,
              tags: parseTags(row.tags),
              notes: row.notes?.trim() || undefined,
            }));

          if (leads.length === 0) {
            setStatus("No valid leads found in CSV.");
            setLoading(false);
            return;
          }

          const response = await fetch("/api/leads/import", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              leads,
              campaignId: campaignId || undefined,
              status: leadStatus,
            }),
          });

          if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.error ?? "Import failed");
          }

          const data = await response.json();
          setStatus(`Imported ${data.imported} leads successfully.`);
          window.location.reload();
        } catch (error) {
          console.error(error);
          setStatus("Import failed. Check console for details.");
          setLoading(false);
        }
      },
      error: (error) => {
        console.error(error);
        setStatus("Unable to parse CSV file.");
        setLoading(false);
      },
    });
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">Import Leads</h2>
          <p className="text-sm text-white/60">
            Upload CSV columns: email, name, company, niche, website, tags,
            notes.
          </p>
        </div>
        <label className="inline-flex cursor-pointer flex-col items-start gap-2 text-xs text-white/60">
          <span className="rounded-xl border border-dashed border-white/20 bg-white/[0.05] px-4 py-3 text-sm font-medium text-white">
            {loading ? "Uploading…" : "Select CSV File"}
          </span>
          <input
            type="file"
            accept=".csv"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <label className="text-xs font-semibold uppercase tracking-wide text-white/60">
            Campaign
          </label>
          <select
            value={campaignId}
            onChange={(event) => setCampaignId(event.target.value)}
            className="w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white focus:border-indigo-400 focus:outline-none"
          >
            <option value="">No campaign</option>
            {campaigns.map((campaign) => (
              <option key={campaign.id} value={campaign.id}>
                {campaign.name}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <label className="text-xs font-semibold uppercase tracking-wide text-white/60">
            Lead Status
          </label>
          <select
            value={leadStatus}
            onChange={(event) => setLeadStatus(event.target.value)}
            className="w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white focus:border-indigo-400 focus:outline-none"
          >
            <option value="PENDING">Pending Outreach</option>
            <option value="CONTACTED">Contacted</option>
            <option value="RESPONDED">Responded</option>
            <option value="UNSUBSCRIBED">Unsubscribed</option>
          </select>
        </div>
        <div className="space-y-2">
          <label className="text-xs font-semibold uppercase tracking-wide text-white/60">
            CSV Template
          </label>
          <a
            href="/templates/leads-template.csv"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] px-3 text-xs font-medium text-white/70 transition hover:border-indigo-400 hover:text-white"
          >
            Download Sample CSV
          </a>
        </div>
      </div>
      {status ? (
        <p className="mt-4 text-xs text-white/50">{status}</p>
      ) : null}
    </div>
  );
}

function parseTags(value?: string) {
  if (!value) return undefined;
  return value
    .split(/[;,]/)
    .map((tag) => tag.trim())
    .filter(Boolean);
}
