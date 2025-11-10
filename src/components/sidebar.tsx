"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  HomeIcon,
  EnvelopeIcon,
  UsersIcon,
  ChartBarIcon,
  Cog6ToothIcon,
  RocketLaunchIcon,
} from "@heroicons/react/24/outline";
import { cn } from "@/lib/cn";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: HomeIcon },
  { href: "/accounts", label: "Gmail Accounts", icon: EnvelopeIcon },
  { href: "/leads", label: "Lead Manager", icon: UsersIcon },
  { href: "/campaigns", label: "Campaigns", icon: RocketLaunchIcon },
  { href: "/activity", label: "Activity", icon: ChartBarIcon },
  { href: "/settings", label: "Settings", icon: Cog6ToothIcon },
];

type SidebarProps = {
  className?: string;
  showBrand?: boolean;
};

export function Sidebar({ className, showBrand = true }: SidebarProps) {
  const pathname = usePathname();

  return (
    <div
      className={cn(
        "flex h-full flex-col border-r border-white/5 bg-white/[0.04] backdrop-blur",
        className
      )}
    >
      {showBrand ? (
        <div className="flex h-16 shrink-0 items-center px-6 text-left">
          <div className="flex flex-col">
            <span className="text-lg font-semibold text-white">
              Outreach Control
            </span>
            <span className="text-sm text-white/60">Agentic Automation</span>
          </div>
        </div>
      ) : null}
      <nav className="flex-1 space-y-1 px-4 pb-6">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition",
                active
                  ? "bg-white text-slate-900 shadow-lg shadow-indigo-500/20"
                  : "text-white/70 hover:bg-white/10 hover:text-white"
              )}
            >
              <Icon
                className={cn(
                  "h-5 w-5",
                  active ? "text-indigo-600" : "text-white/60"
                )}
              />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-white/10 px-6 py-5">
        <div className="rounded-xl border border-white/10 bg-white/5 p-4">
          <p className="text-sm font-medium text-white">
            Daily Dispatch Summary
          </p>
          <p className="mt-1 text-xs text-white/60">
            Monitor send velocity, deliverability, and follow-up health in real
            time.
          </p>
        </div>
      </div>
    </div>
  );
}
