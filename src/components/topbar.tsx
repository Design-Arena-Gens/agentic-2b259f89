"use client";

import Link from "next/link";
import { Bars3Icon } from "@heroicons/react/24/outline";
import { useState } from "react";
import { Sidebar } from "./sidebar";

export function Topbar() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <header className="flex h-16 items-center justify-between border-b border-white/10 bg-slate-950/70 px-4 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="rounded-lg border border-white/10 p-2 text-white/70 transition hover:border-white/30 hover:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <Bars3Icon className="h-6 w-6" />
        </button>
        <Link href="/" className="text-base font-semibold text-white">
          Outreach Control
        </Link>
        <div />
      </header>
      {open ? (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="w-64 bg-slate-900">
            <Sidebar className="h-full border-none" />
          </div>
          <div
            className="flex-1 bg-black/60"
            onClick={() => setOpen(false)}
            aria-hidden
          />
        </div>
      ) : null}
    </>
  );
}
