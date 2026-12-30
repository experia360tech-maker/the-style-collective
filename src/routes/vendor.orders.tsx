import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { Notice, Panel, PortalFrame } from "@/components/marketplace/portal-ui";
import { usePortalRole } from "@/components/marketplace/use-portal-role";
import { apiRequest } from "@/lib/api-client";

export const Route = createFileRoute("/vendor/orders")({ component: VendorOrders });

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
  order: {
    order_number: string;
    placed_at: string;
    payment_method: string;
  };
  items: OrderItem[];
};
type OrderList = { data: { id: string | number }[] };
type VendorOrderResponse = VendorOrder | { data: VendorOrder };

function unwrapOrder(response: VendorOrderResponse): VendorOrder {
  return "data" in response ? response.data : response;
}

function VendorOrders() {
  const auth = usePortalRole("vendor");
  const [orders, setOrders] = useState<VendorOrder[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [tracking, setTracking] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setError("");
    try {
      const list = await apiRequest<OrderList>("/api/v1/vendor/orders?per_page=50");
      const details = await Promise.all(
        list.data.map(async ({ id }) =>
          unwrapOrder(await apiRequest<VendorOrderResponse>(`/api/v1/vendor/orders/${id}`)),
        ),
      );
      setOrders(details);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load your orders.");
    }
  }, []);

  useEffect(() => {
    if (auth.allowed) void load();
  }, [auth.allowed, load]);

  async function updateStatus(order: VendorOrder, next: "confirmed" | "shipped" | "delivered") {
    const id = String(order.id);
    const trackingNumber = tracking[id] ?? order.tracking_number ?? "";
    if (next === "shipped" && !trackingNumber.trim()) {
      setError("Enter a tracking number before marking the order shipped.");
      return;
    }
    setBusy(id);
    setError("");
    try {
      await apiRequest(`/api/v1/vendor/orders/${order.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status: next,
          ...(next === "shipped" ? { tracking_number: trackingNumber, carrier: "Seller dispatch" } : {}),
        }),
      });
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update this order.");
    } finally {
      setBusy("");
    }
  }

  if (!auth.ready || !auth.allowed)
    return <main className="p-10 text-sm text-slate-500">Loading access…</main>;

  return (
    <PortalFrame role="Vendor" title="Order fulfillment" subtitle="Manage orders assigned to your store.">
      <Panel title="Your orders">
        {error && <div className="mb-4"><Notice tone="error">{error}</Notice></div>}
        {!orders.length ? (
          <p className="py-8 text-center text-sm text-slate-500">No orders yet.</p>
        ) : (
          <div className="space-y-3">
            {orders.map((order) => {
              const id = String(order.id);
              return (
                <article key={id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        {order.order?.order_number || `Order ${id}`}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {order.order?.placed_at ? new Date(order.order.placed_at).toLocaleDateString() : ""}
                        {order.order?.payment_method ? ` · ${order.order.payment_method.toUpperCase()}` : ""}
                      </p>
                      <p className="mt-1 text-xs capitalize text-slate-600">Status: {order.status}</p>
                      {order.tracking_number && <p className="mt-1 text-xs text-slate-500">Tracking: {order.tracking_number}</p>}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {order.status === "pending" && (
                        <button disabled={busy === id} onClick={() => void updateStatus(order, "confirmed")} className="rounded-lg border px-3 py-2 text-xs font-semibold">
                          Confirm order
                        </button>
                      )}
                      {order.status === "confirmed" && (
                        <>
                          <input aria-label="Tracking number" value={tracking[id] ?? order.tracking_number ?? ""} onChange={(event) => setTracking((current) => ({ ...current, [id]: event.target.value }))} placeholder="Tracking number" className="w-36 rounded-lg border px-3 py-2 text-xs" />
                          <button disabled={busy === id} onClick={() => void updateStatus(order, "shipped")} className="rounded-lg bg-[#082b5d] px-3 py-2 text-xs font-semibold text-white">
                            Mark shipped
                          </button>
                        </>
                      )}
                      {order.status === "shipped" && (
                        <button disabled={busy === id} onClick={() => void updateStatus(order, "delivered")} className="rounded-lg border px-3 py-2 text-xs font-semibold">
                          Confirm delivery
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="mt-3 divide-y divide-slate-100">
                    {(order.items || []).map((item) => (
                      <div key={item.id} className="flex justify-between gap-3 py-2 text-xs">
                        <span>{item.name} × {item.quantity}</span>
                        <span>₹{Number(item.line_total).toLocaleString("en-IN")}</span>
                      </div>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </Panel>
    </PortalFrame>
  );
}
