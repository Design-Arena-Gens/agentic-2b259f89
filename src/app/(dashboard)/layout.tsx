import { Sidebar } from "@/components/sidebar";
import { Topbar } from "@/components/topbar";

export default function DashboardShell({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-slate-950">
      <div className="hidden lg:flex lg:w-64 xl:w-72">
        <Sidebar />
      </div>
      <div className="flex w-full flex-1 flex-col">
        <Topbar />
        <main className="flex-1 space-y-8 px-4 pb-16 pt-6 sm:px-6 lg:px-10">
          {children}
        </main>
      </div>
    </div>
  );
}
