import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { PortalFrame, Panel, Notice, primaryButton } from "@/components/marketplace/portal-ui";
import { usePortalRole } from "@/components/marketplace/use-portal-role";
import { apiRequest } from "@/lib/api-client";

export const Route = createFileRoute("/admin/products")({ component: ProductReview });
type Product = {
  id: string | number;
  name: string;
  price: number | string;
  compare_at_price: number | string | null;
  status: string;
  description: string | null;
  created_at: string;
  vendor?: { business_name: string | null } | null;
};
type ProductListResponse = { data: Product[] };
function ProductReview() {
  const auth = usePortalRole("admin");
  const queryClient = useQueryClient();
  const [rows, setRows] = useState<Product[]>([]);
  const [filter, setFilter] = useState("pending");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ per_page: "100" });
      if (filter !== "all") params.set("status", filter === "approved" ? "active" : filter);
      const response = await apiRequest<ProductListResponse>(`/api/v1/admin/products?${params}`);
      setRows(
        response.data.map((product) => ({
          ...product,
          status: product.status === "active" ? "approved" : product.status,
        })),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load submitted products.");
    } finally {
      setLoading(false);
    }
  }, [filter]);
  useEffect(() => {
    if (auth.allowed) void load();
  }, [auth.allowed, load]);
  async function update(id: string | number, status: "approved" | "rejected") {
    setError("");
    try {
      if (status === "approved") {
        await apiRequest(`/api/v1/admin/products/${id}/approve`, { method: "PATCH" });
      } else {
        const reason = window.prompt("Reason for rejecting this product:")?.trim();
        if (!reason) return;
        await apiRequest(`/api/v1/admin/products/${id}/reject`, {
          method: "PATCH",
          body: JSON.stringify({ reason }),
        });
      }
      await queryClient.invalidateQueries({ queryKey: ["public", "products"] });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update this product.");
    }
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
                    <td>{p.vendor?.business_name || "Vendor"}</td>
                    <td>₹{Number(p.price).toLocaleString("en-IN")}</td>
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
