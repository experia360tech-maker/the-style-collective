import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PortalFrame, Panel, Notice } from "@/components/marketplace/portal-ui";
import { usePortalRole } from "@/components/marketplace/use-portal-role";
import { apiRequest } from "@/lib/api-client";
import { getApiAuthSession } from "@/lib/api-auth";
import { supabase } from "@/integrations/supabase/client";
import { LoginPortal } from "@/components/marketplace/login-portal";

export const Route = createFileRoute("/admin/")({ component: AdminRouteEntry });
type DashboardMetric = { value: number | string };
type Stats = {
  kpis: Record<string, DashboardMetric>;
  sales_chart: { date: string; sales: number | string; orders: number }[];
  order_status: Record<string, number>;
  attention: {
    pending_orders: number;
    pending_vendor_applications: number;
    pending_product_reviews: number;
  };
};
type DashboardResponse = { data: Stats };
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
      const apiRole = getApiAuthSession()?.user.role;
      if (apiRole === "super_admin" || apiRole === "admin") {
        if (active) {
          setIsAdmin(true);
          setChecking(false);
        }
        return;
      }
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
    if (getApiAuthSession()) {
      void apiRequest<DashboardResponse>("/api/v1/admin/dashboard")
        .then((response) => setStats(response.data))
        .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load admin overview."));
      return;
    }
    void supabase.rpc("admin_stats").then(({ data, error: e }) => {
      if (e) setError(e.message);
      else setStats(data as unknown as Stats);
    });
  }, [auth.allowed]);
  if (!auth.ready || !auth.allowed)
    return <main className="p-10 text-sm text-slate-500">Loading admin access…</main>;
  const cards = [
    ["Sales", inr(Number(stats?.kpis["sales"]?.value || 0))],
    ["Orders", stats?.kpis["orders"]?.value ?? "—"],
    ["Average order value", inr(Number(stats?.kpis["average_order_value"]?.value || 0))],
    ["Items sold", stats?.kpis["items_sold"]?.value ?? "—"],
    ["New customers", stats?.kpis["new_customers"]?.value ?? "—"],
    ["New vendors", stats?.kpis["new_vendors"]?.value ?? "—"],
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
          <div key={label} className="rounded-2xl border border-[#e9e6df] bg-white p-5">
            <p className="text-xs font-medium text-slate-500">{label}</p>
            <p className="mt-2 font-serif text-3xl">{value}</p>
          </div>
        ))}
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Panel title="Sales overview · last 30 days">
          {stats?.sales_chart?.length ? (
            <div className="flex h-44 items-end gap-1 border-b border-l border-slate-200 px-2 pb-2 pt-4">
              {stats.sales_chart.map((day) => {
                const max = Math.max(...stats.sales_chart.map((item) => Number(item.sales)), 1);
                const height = Math.max(3, (Number(day.sales) / max) * 100);
                return (
                  <div
                    key={day.date}
                    title={`${day.date}: ${inr(Number(day.sales))}, ${day.orders} orders`}
                    className="min-w-0 flex-1 rounded-t-sm bg-[#b18a4d] transition-opacity hover:opacity-70"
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
            {Object.entries(stats?.order_status || {}).length ? (
              Object.entries(stats?.order_status || {}).map(([status, value]) => {
                const total = Math.max(Number(stats?.kpis["orders"]?.value || 0), 1);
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
                        className="h-full rounded-full bg-[#b18a4d]"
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
              <strong>{stats?.attention.pending_vendor_applications ?? "—"}</strong>
            </a>
            <a href="/admin/products" className="flex justify-between py-3">
              <span>Product approvals</span>
              <strong>{stats?.attention.pending_product_reviews ?? "—"}</strong>
            </a>
            <a href="/admin/orders" className="flex justify-between py-3">
              <span>Pending orders</span>
              <strong>{stats?.attention.pending_orders ?? "—"}</strong>
            </a>
          </div>
        </Panel>
        <Panel title="Marketplace controls">
          <div className="grid gap-2 sm:grid-cols-2">
            <a className="rounded-xl bg-[#f4f0e8] p-4 text-sm font-semibold hover:bg-[#efe6d8]" href="/admin/vendors">
              Review vendors →
            </a>
            <a className="rounded-xl bg-[#f4f0e8] p-4 text-sm font-semibold hover:bg-[#efe6d8]" href="/admin/products">
              Review products →
            </a>
            <a className="rounded-xl bg-[#f4f0e8] p-4 text-sm font-semibold hover:bg-[#efe6d8]" href="/admin/orders">
              Manage orders →
            </a>
            <a className="rounded-xl bg-[#f4f0e8] p-4 text-sm font-semibold hover:bg-[#efe6d8]" href="/account/orders">
              Customer orders →
            </a>
          </div>
        </Panel>
      </div>
    </PortalFrame>
  );
}
