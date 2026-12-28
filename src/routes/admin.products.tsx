import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { PortalFrame, Panel, Notice, primaryButton } from "@/components/marketplace/portal-ui";
import { usePortalRole } from "@/components/marketplace/use-portal-role";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin/products")({ component: ProductReview });
type Product = {
  id: string;
  name: string;
  price: number;
  sale_price: number | null;
  status: string;
  description: string | null;
  created_at: string;
  vendor_id: string;
  vendors: { business_name: string } | null;
};
function ProductReview() {
  const auth = usePortalRole("admin");
  const [rows, setRows] = useState<Product[]>([]);
  const [filter, setFilter] = useState("pending");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from("products")
      .select(
        "id,name,price,sale_price,status,description,created_at,vendor_id,vendors(business_name)",
      )
      .order("created_at", { ascending: false });
    if (filter !== "all") query = query.eq("status", filter as "pending");
    const { data, error: e } = await query;
    if (e) setError(e.message);
    else setRows((data || []) as unknown as Product[]);
    setLoading(false);
  }, [filter]);
  useEffect(() => {
    if (auth.allowed) void load();
  }, [auth.allowed, load]);
  async function update(id: string, status: "approved" | "rejected" | "pending") {
    const { error: e } = await supabase.from("products").update({ status }).eq("id", id);
    if (e) setError(e.message);
    else await load();
  }
  if (!auth.ready || !auth.allowed)
    return <main className="p-10 text-sm text-slate-500">Loading access…</main>;
  return (
    <PortalFrame
      role="Admin"
      title="Product approvals"
      subtitle="Approved items become visible in the marketplace catalog."
    >
      <Panel
        title="Submitted products"
        action={
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
          >
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="all">All</option>
          </select>
        }
      >
        {error && (
          <div className="mb-4">
            <Notice tone="error">{error}</Notice>
          </div>
        )}
        {loading ? (
          <p className="py-8 text-sm text-slate-500">Loading products…</p>
        ) : !rows.length ? (
          <p className="py-8 text-center text-sm text-slate-500">No products to show.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b text-[10px] uppercase tracking-wider text-slate-500">
                  <th className="py-3">Product</th>
                  <th>Vendor</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th className="text-right">Review</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id} className="border-b border-slate-100">
                    <td className="py-4">
                      <strong>{p.name}</strong>
                      <p className="mt-1 max-w-xs truncate text-xs text-slate-500">
                        {p.description}
                      </p>
                    </td>
                    <td>{p.vendors?.business_name || "Vendor"}</td>
                    <td>₹{Number(p.sale_price || p.price).toLocaleString("en-IN")}</td>
                    <td className="capitalize">{p.status}</td>
                    <td>
                      <div className="flex justify-end gap-2">
                        {p.status !== "approved" && (
                          <button
                            className={primaryButton}
                            onClick={() => void update(p.id, "approved")}
                          >
                            Approve
                          </button>
                        )}
                        {p.status !== "rejected" && (
                          <button
                            className="rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700"
                            onClick={() => void update(p.id, "rejected")}
                          >
                            Reject
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </PortalFrame>
  );
}
