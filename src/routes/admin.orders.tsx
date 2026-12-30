import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { PortalFrame, Panel, Notice } from "@/components/marketplace/portal-ui";
import { usePortalRole } from "@/components/marketplace/use-portal-role";
import { apiRequest } from "@/lib/api-client";

export const Route = createFileRoute("/admin/orders")({ component: AdminOrders });

type OrderItem = {
  id: string | number;
  name: string;
  quantity: number;
  line_total: number | string;
};
type VendorOrder = {
  id: string | number;
  status: string;
  tracking_number: string | null;
  carrier: string | null;
  vendor?: { business_name?: string | null } | null;
  items: OrderItem[];
};
type Order = {
  id: string | number;
  order_number: string;
  status: string;
  payment_status: string;
  payment_method: string;
  grand_total: number | string;
  placed_at: string;
  vendor_orders: VendorOrder[];
};
type OrderListResponse = { data: { id: string | number }[] };
type ReturnRow = {
  id: string | number;
  order_number: string;
  product_name: string;
  quantity: number;
  reason: string;
  status: string;
  amount: number | string;
  created_at: string;
};
type ReturnListResponse = { data: ReturnRow[] };

function AdminOrders() {
  const auth = usePortalRole("admin");
  const [orders, setOrders] = useState<Order[]>([]);
  const [returns, setReturns] = useState<ReturnRow[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [tracking, setTracking] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState("all");

  const load = useCallback(async () => {
    setError("");
    const query = new URLSearchParams({ per_page: "100" });
    if (filter !== "all") query.set("status", filter);
    try {
      const [orderList, returnList] = await Promise.all([
        apiRequest<OrderListResponse>(`/api/v1/admin/orders?${query}`),
        apiRequest<ReturnListResponse>("/api/v1/admin/returns"),
      ]);
      const details = await Promise.all(
        orderList.data.map(({ id }) => apiRequest<Order>(`/api/v1/admin/orders/${id}`)),
      );
      setOrders(details);
      setReturns(returnList.data || []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load orders and returns.");
    }
  }, [filter]);

  useEffect(() => {
    if (auth.allowed) void load();
  }, [auth.allowed, load]);

  async function changeVendorOrder(order: Order, vendorOrder: VendorOrder, next: "confirmed" | "shipped" | "delivered") {
    const id = String(vendorOrder.id);
    setBusy(id);
    setError("");
    try {
      const trackingNumber = tracking[id] || vendorOrder.tracking_number || "";
      if (next === "shipped" && !trackingNumber.trim()) {
        setError("Enter a tracking number before marking an order shipped.");
        return;
      }
      await apiRequest(`/api/v1/admin/orders/${order.id}/vendor-orders/${vendorOrder.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status: next,
          ...(next === "shipped" ? { tracking_number: trackingNumber, carrier: "Marketplace dispatch" } : {}),
        }),
      });
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update this order.");
    } finally {
      setBusy("");
    }
  }

  async function changeReturn(row: ReturnRow, status: "approved" | "rejected" | "refunded") {
    setBusy(String(row.id));
    setError("");
    try {
      if (status === "refunded") {
        const reference = window.prompt("Payment provider refund reference:")?.trim();
        if (!reference) return;
        await apiRequest(`/api/v1/admin/returns/${row.id}`, {
          method: "PATCH",
          body: JSON.stringify({ status, reference }),
        });
      } else {
        await apiRequest(`/api/v1/admin/returns/${row.id}`, {
          method: "PATCH",
          body: JSON.stringify({ status }),
        });
      }
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update this return.");
    } finally {
      setBusy("");
    }
  }

  if (!auth.ready || !auth.allowed)
    return <main className="p-10 text-sm text-slate-500">Loading access…</main>;

  return (
    <PortalFrame
      role="Admin"
      title="Orders and returns"
      subtitle="Review marketplace orders and route returns. Payment refunds require a configured provider."
    >
      {error && (
        <div className="mb-4">
          <Notice tone="error">{error}</Notice>
        </div>
      )}
      <div className="space-y-5">
        <Panel
          title="Orders"
          action={
            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              className="rounded-lg border px-3 py-2 text-xs"
            >
              <option value="all">All statuses</option>
              {["pending", "confirmed", "shipped", "delivered", "cancelled"].map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          }
        >
          {!orders.length ? (
            <p className="py-6 text-center text-sm text-slate-500">No orders.</p>
          ) : (
            <div className="space-y-3">
              {orders.map((order) => (
                <article key={order.id} className="rounded-xl border p-4">
                  <div className="flex flex-wrap justify-between gap-2">
                    <div>
                      <strong className="text-sm">{order.order_number}</strong>
                      <p className="mt-1 text-xs text-slate-500">
                        {new Date(order.placed_at).toLocaleString()} · {order.payment_method.toUpperCase()} · payment {order.payment_status}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs capitalize">{order.status}</span>
                      <p className="font-semibold">₹{Number(order.grand_total).toLocaleString("en-IN")}</p>
                    </div>
                  </div>
                  <div className="mt-3 divide-y divide-slate-100">
                    {order.vendor_orders.map((vendorOrder) => (
                      <div key={vendorOrder.id} className="py-3">
                        <p className="mb-2 text-xs font-semibold">
                          {vendorOrder.vendor?.business_name || "Vendor"} · <span className="capitalize">{vendorOrder.status}</span>
                        </p>
                        {vendorOrder.items.map((item) => (
                          <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-1 text-xs">
                            <span>{item.name} × {item.quantity} · ₹{Number(item.line_total).toLocaleString("en-IN")}</span>
                            {vendorOrder.status === "pending" && (
                              <button
                                disabled={busy === String(vendorOrder.id)}
                                onClick={() => void changeVendorOrder(order, vendorOrder, "confirmed")}
                                className="rounded-lg border px-2.5 py-1.5"
                              >Confirm</button>
                            )}
                            {vendorOrder.status === "confirmed" && (
                              <div className="flex gap-2">
                                <input
                                  aria-label="Tracking number"
                                  value={tracking[String(vendorOrder.id)] ?? vendorOrder.tracking_number ?? ""}
                                  onChange={(event) => setTracking((current) => ({ ...current, [String(vendorOrder.id)]: event.target.value }))}
                                  placeholder="Tracking number"
                                  className="w-36 rounded-lg border px-2.5 py-1.5"
                                />
                                <button
                                  disabled={busy === String(vendorOrder.id)}
                                  onClick={() => void changeVendorOrder(order, vendorOrder, "shipped")}
                                  className="rounded-lg border px-2.5 py-1.5"
                                >Mark shipped</button>
                              </div>
                            )}
                            {vendorOrder.status === "shipped" && (
                              <button
                                disabled={busy === String(vendorOrder.id)}
                                onClick={() => void changeVendorOrder(order, vendorOrder, "delivered")}
                                className="rounded-lg border px-2.5 py-1.5"
                              >Mark delivered</button>
                            )}
                          </div>
                        ))}
                        {vendorOrder.tracking_number && <p className="mt-1 text-xs text-slate-500">Tracking: {vendorOrder.tracking_number}</p>}
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}
        </Panel>

        <Panel title="Return requests">
          {!returns.length ? (
            <p className="py-5 text-center text-sm text-slate-500">No return requests.</p>
          ) : (
            <div className="space-y-2">
              {returns.map((row) => (
                <div key={row.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-xs">
                  <div>
                    <strong>{row.product_name || "Order item"} × {row.quantity}</strong>
                    <p className="mt-1 text-slate-500">
                      Order {row.order_number} · {row.reason} · ₹{Number(row.amount).toLocaleString("en-IN")} · <span className="capitalize">{row.status}</span>
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {row.status === "requested" && (
                      <>
                        <button disabled={busy === String(row.id)} onClick={() => void changeReturn(row, "approved")} className="rounded-lg bg-[#082b5d] px-3 py-2 font-semibold text-white">Approve return</button>
                        <button disabled={busy === String(row.id)} onClick={() => void changeReturn(row, "rejected")} className="rounded-lg border px-3 py-2">Reject</button>
                      </>
                    )}
                    {row.status === "approved" && (
                      <button disabled={busy === String(row.id)} onClick={() => void changeReturn(row, "refunded")} className="rounded-lg border px-3 py-2">Record refund</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
          <p className="mt-4 text-[11px] text-slate-500">
            Record a refund only after the payment provider confirms it.
          </p>
        </Panel>
      </div>
    </PortalFrame>
  );
}
