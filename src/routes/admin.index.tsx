import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PortalFrame, Panel, Notice } from "@/components/marketplace/portal-ui";
import { usePortalRole } from "@/components/marketplace/use-portal-role";
import { supabase } from "@/integrations/supabase/client";
import { LoginPortal } from "@/components/marketplace/login-portal";

export const Route = createFileRoute("/admin/")({ component: AdminRouteEntry });
type Stats = {
  revenue?: number;
  customers?: number;
  vendors?: number;
  products?: number;
  orders?: number;
  pending_vendors?: number;
  pending_products?: number;
  pending_refunds?: number;
  commission?: number;
  daily?: { day: string; revenue: number; orders: number }[];
  by_status?: Record<string, number>;
};
const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n || 0);

function AdminRouteEntry() {
  const [checking, setChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => {
    let active = true;
    void (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        if (active) {
          setIsAdmin(false);
          setChecking(false);
        }
        return;
      }
      const { data } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "admin")
        .maybeSingle();
      if (active) {
        setIsAdmin(Boolean(data));
        setChecking(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);
  if (checking) return <main className="min-h-screen bg-[#f3f6fa]" />;
  return isAdmin ? <AdminHome /> : <LoginPortal role="admin" />;
}

function AdminHome() {
  const auth = usePortalRole("admin");
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!auth.allowed) return;
    void supabase.rpc("admin_stats").then(({ data, error: e }) => {
      if (e) setError(e.message);
      else setStats(data as Stats);
    });
  }, [auth.allowed]);
  if (!auth.ready || !auth.allowed)
    return <main className="p-10 text-sm text-slate-500">Loading admin access…</main>;
  const cards = [
    ["Gross revenue", inr(stats?.revenue || 0)],
    ["Orders", stats?.orders ?? "—"],
    ["Customers", stats?.customers ?? "—"],
    ["Active vendors", stats?.vendors ?? "—"],
    ["Products", stats?.products ?? "—"],
    ["Vendor commission", inr(stats?.commission || 0)],
  ];
  return (
    <PortalFrame
      role="Admin"
      title="Marketplace overview"
      subtitle="Live totals from the marketplace database."
    >
      {error && (
        <div className="mb-4">
          <Notice tone="error">{error}</Notice>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-[#e3eaf3] bg-white p-5">
            <p className="text-xs font-medium text-slate-500">{label}</p>
            <p className="mt-2 font-serif text-3xl">{value}</p>
          </div>
        ))}
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Panel title="Sales overview · last 30 days">
          {stats?.daily?.length ? (
            <div className="flex h-44 items-end gap-1 border-b border-l border-slate-200 px-2 pb-2 pt-4">
              {stats.daily.map((day) => {
                const max = Math.max(...stats.daily!.map((item) => Number(item.revenue)), 1);
                const height = Math.max(3, (Number(day.revenue) / max) * 100);
                return (
                  <div
                    key={day.day}
                    title={`${day.day}: ${inr(Number(day.revenue))}, ${day.orders} orders`}
                    className="min-w-0 flex-1 rounded-t-sm bg-[#2d6ab0] transition-opacity hover:opacity-70"
                    style={{ height: `${height}%` }}
                  />
                );
              })}
            </div>
          ) : (
            <p className="py-12 text-center text-xs text-slate-500">
              Sales history appears when orders are placed.
            </p>
          )}
          <div className="mt-2 flex justify-between text-[10px] text-slate-400">
            <span>30 days ago</span>
            <span>Today</span>
          </div>
        </Panel>
        <Panel title="Orders by status">
          <div className="space-y-3">
            {Object.entries(stats?.by_status || {}).length ? (
              Object.entries(stats?.by_status || {}).map(([status, value]) => {
                const total = Math.max(stats?.orders || 0, 1);
                const percent = Math.round((Number(value) / total) * 100);
                return (
                  <div key={status}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="capitalize">{status}</span>
                      <span className="font-semibold">
                        {value} · {percent}%
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[#edf1f6]">
                      <div
                        className="h-full rounded-full bg-[#2d6ab0]"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="py-12 text-center text-xs text-slate-500">
                No order statuses to report yet.
              </p>
            )}
          </div>
        </Panel>
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Panel title="Needs review">
          <div className="divide-y divide-slate-100 text-sm">
            <a href="/admin/vendors" className="flex justify-between py-3">
              <span>Vendor applications</span>
              <strong>{stats?.pending_vendors ?? "—"}</strong>
            </a>
            <a href="/admin/products" className="flex justify-between py-3">
              <span>Product approvals</span>
              <strong>{stats?.pending_products ?? "—"}</strong>
            </a>
            <a href="/admin/orders" className="flex justify-between py-3">
              <span>Refund requests</span>
              <strong>{stats?.pending_refunds ?? "—"}</strong>
            </a>
          </div>
        </Panel>
        <Panel title="Marketplace controls">
          <div className="grid gap-2 sm:grid-cols-2">
            <a className="rounded-xl bg-[#f4f7fb] p-4 text-sm font-semibold" href="/admin/vendors">
              Review vendors →
            </a>
            <a className="rounded-xl bg-[#f4f7fb] p-4 text-sm font-semibold" href="/admin/products">
              Review products →
            </a>
            <a className="rounded-xl bg-[#f4f7fb] p-4 text-sm font-semibold" href="/admin/orders">
              Manage orders →
            </a>
            <a className="rounded-xl bg-[#f4f7fb] p-4 text-sm font-semibold" href="/account/orders">
              Customer orders →
            </a>
          </div>
        </Panel>
      </div>
    </PortalFrame>
  );
}
