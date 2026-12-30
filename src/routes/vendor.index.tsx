import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PortalFrame, Panel, Notice } from "@/components/marketplace/portal-ui";
import { usePortalRole } from "@/components/marketplace/use-portal-role";
import { apiRequest } from "@/lib/api-client";
import { getApiAuthSession } from "@/lib/api-auth";
import { supabase } from "@/integrations/supabase/client";
import { LoginPortal } from "@/components/marketplace/login-portal";

export const Route = createFileRoute("/vendor/")({ component: VendorRouteEntry });
type Vendor = { id: string; business_name: string; status: string; commission_rate: number };
type VendorDashboardResponse = {
  data: {
    active_products: number;
    low_stock: number;
    delivered_subtotal: number | string;
    order_status: Record<string, number>;
    top_products: { product_id: number; name: string; units: number }[];
  };
};

function VendorRouteEntry() {
  const [checking, setChecking] = useState(true);
  const [isApprovedVendor, setIsApprovedVendor] = useState(false);
  useEffect(() => {
    let active = true;
    void (async () => {
      if (getApiAuthSession()?.user.role === "vendor") {
        if (active) {
          setIsApprovedVendor(true);
          setChecking(false);
        }
        return;
      }
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        if (active) {
          setIsApprovedVendor(false);
          setChecking(false);
        }
        return;
      }
      const { data: role } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "vendor")
        .maybeSingle();
      const { data: vendor } = await supabase
        .from("vendors")
        .select("status")
        .eq("user_id", user.id)
        .maybeSingle();
      if (active) {
        setIsApprovedVendor(Boolean(role && vendor?.status === "approved"));
        setChecking(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);
  if (checking) return <main className="min-h-screen bg-[#f3f6fa]" />;
  return isApprovedVendor ? <VendorHome /> : <LoginPortal role="vendor" />;
}

function VendorHome() {
  const auth = usePortalRole("vendor");
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [counts, setCounts] = useState({ products: 0, orders: 0, pending: 0, earnings: 0 });
  const [topProducts, setTopProducts] = useState<{ name: string; sold_count: number }[]>([]);
  const [apiDashboard, setApiDashboard] = useState<VendorDashboardResponse["data"] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!auth.allowed) return;
    const session = getApiAuthSession();
    if (session?.user.role === "vendor") {
      const profile = session.user.vendor_profile;
      setVendor({
        id: String(session.user.id),
        business_name: profile?.business_name || "Seller overview",
        status: profile?.status || "approved",
        commission_rate: Number(profile?.commission_rate || 0),
      });
      void apiRequest<VendorDashboardResponse>("/api/v1/vendor/dashboard")
        .then((response) => setApiDashboard(response.data))
        .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Could not load vendor overview."));
      return;
    }
    void (async () => {
      const { data: v, error: e } = await supabase
        .from("vendors")
        .select("id,business_name,status,commission_rate")
        .eq("user_id", auth.userId)
        .single();
      if (e) {
        setError(e.message);
        return;
      }
      setVendor(v);
      const [{ count: products }, { count: orders }, { count: pending }, { data: earnings }] =
        await Promise.all([
          supabase
            .from("products")
            .select("id", { count: "exact", head: true })
            .eq("vendor_id", v.id),
          supabase
            .from("order_items")
            .select("id", { count: "exact", head: true })
            .eq("vendor_id", v.id),
          supabase
            .from("order_items")
            .select("id", { count: "exact", head: true })
            .eq("vendor_id", v.id)
            .in("status", ["confirmed", "processing"]),
          supabase.from("vendor_commissions").select("vendor_earning,status").eq("vendor_id", v.id),
        ]);
      setCounts({
        products: products || 0,
        orders: orders || 0,
        pending: pending || 0,
        earnings: (earnings || [])
          .filter((x) => x.status === "eligible")
          .reduce((a, x) => a + Number(x.vendor_earning), 0),
      });
      const { data: top } = await supabase
        .from("products")
        .select("name,sold_count")
        .eq("vendor_id", v.id)
        .order("sold_count", { ascending: false })
        .limit(3);
      setTopProducts(top || []);
    })();
  }, [auth.allowed, auth.userId]);
  if (!auth.ready || !auth.allowed)
    return <main className="p-10 text-sm text-slate-500">Loading vendor workspace…</main>;
  return (
    <PortalFrame
      role="Vendor"
      title={vendor?.business_name || "Seller overview"}
      subtitle="Store performance and fulfillment at a glance."
    >
      {error && (
        <div className="mb-4">
          <Notice tone="error">{error}</Notice>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {(apiDashboard
          ? [
              ["Active products", apiDashboard.active_products],
              ["Needs fulfillment", apiDashboard.order_status["pending"] || 0],
              ["Low stock", apiDashboard.low_stock],
              ["Delivered sales", `₹${Math.round(Number(apiDashboard.delivered_subtotal)).toLocaleString("en-IN")}`],
            ]
          : [
              ["Products", counts.products],
              ["Order items", counts.orders],
              ["Needs fulfillment", counts.pending],
              ["Eligible earnings", `₹${Math.round(counts.earnings).toLocaleString("en-IN")}`],
            ]).map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-[#e9e6df] bg-white p-5">
            <p className="text-xs text-slate-500">{label}</p>
            <strong className="mt-2 block font-serif text-3xl">{value}</strong>
          </div>
        ))}
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Panel title="Your store">
          <p className="text-sm">
            Status: <strong className="capitalize">{vendor?.status}</strong>
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Marketplace commission: {vendor?.commission_rate}%
          </p>
          <p className="mt-4 text-xs text-slate-500">
            Only approved products appear in customer browsing.
          </p>
        </Panel>
        <Panel title="Top products">
          {apiDashboard?.top_products.length ? (
            <div className="divide-y divide-slate-100">
              {apiDashboard.top_products.map((product) => (
                <div key={product.product_id} className="flex justify-between py-2 text-sm">
                  <span className="truncate">{product.name}</span>
                  <span className="text-slate-500">{product.units} sold</span>
                </div>
              ))}
            </div>
          ) : topProducts.length ? (
            <div className="divide-y divide-slate-100">
              {topProducts.map((product) => (
                <div key={product.name} className="flex justify-between gap-3 py-3 text-xs">
                  <span className="font-medium">{product.name}</span>
                  <span className="text-slate-500">{product.sold_count} sold</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-5 text-xs text-slate-500">
              Product sales will show here after orders are delivered.
            </p>
          )}
        </Panel>
        <Panel title="Quick actions">
          <div className="grid gap-2">
            <a
              href="/vendor/products"
              className="rounded-xl bg-[#f4f0e8] p-3 text-sm font-semibold hover:bg-[#efe6d8]"
            >
              Manage products →
            </a>
            <a href="/vendor/orders" className="rounded-xl bg-[#f4f0e8] p-3 text-sm font-semibold hover:bg-[#efe6d8]">
              Process orders →
            </a>
          </div>
        </Panel>
      </div>
    </PortalFrame>
  );
}
