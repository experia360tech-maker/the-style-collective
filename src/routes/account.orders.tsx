import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { PortalFrame, Panel, Notice } from "@/components/marketplace/portal-ui";
import { usePortalRole } from "@/components/marketplace/use-portal-role";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/account/orders")({ component: CustomerOrders });
type Item = {
  id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  status: string;
  carrier: string | null;
  tracking_number: string | null;
};
type Order = {
  id: string;
  order_number: string;
  status: string;
  payment_status: string;
  payment_method: string;
  total: number;
  created_at: string;
  shipping_address: {
    full_name?: string;
    line1?: string;
    city?: string;
    state?: string;
    pincode?: string;
  };
  order_items: Item[];
};
function CustomerOrders() {
  const auth = usePortalRole("customer");
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [success, setSuccess] = useState("");
  const load = useCallback(async () => {
    if (!auth.userId) return;
    const { data, error: e } = await supabase
      .from("orders")
      .select(
        "id,order_number,status,payment_status,payment_method,total,created_at,shipping_address,order_items(id,product_name,quantity,unit_price,status,carrier,tracking_number)",
      )
      .eq("user_id", auth.userId)
      .order("created_at", { ascending: false });
    if (e) setError(e.message);
    else setOrders((data || []) as unknown as Order[]);
  }, [auth.userId]);
  useEffect(() => {
    if (auth.allowed) void load();
  }, [auth.allowed, load]);
  async function cancel(id: string) {
    if (
      !window.confirm(
        "Cancel this order? Any payment refund will require processing by the marketplace team.",
      )
    )
      return;
    setBusy(id);
    setError("");
    const { error: e } = await supabase.rpc("cancel_order", {
      p_order_id: id,
      p_reason: "Cancelled by customer",
    });
    if (e) setError(e.message);
    else {
      setSuccess("Order cancelled. Any eligible refund is now in the marketplace refund queue.");
      await load();
    }
    setBusy("");
  }
  async function requestReturn(item: Item) {
    const reason = window.prompt("Why would you like to return this item?");
    if (!reason?.trim()) return;
    setBusy(item.id);
    setError("");
    const { error: e } = await supabase.rpc("request_return", {
      p_order_item_id: item.id,
      p_reason: reason.trim(),
    });
    if (e) setError(e.message);
    else {
      setSuccess("Return request submitted.");
      await load();
    }
    setBusy("");
  }
  if (!auth.ready || !auth.allowed)
    return <main className="p-10 text-sm text-slate-500">Loading orders…</main>;
  return (
    <PortalFrame
      title="My orders"
      subtitle="Track delivery, request cancellation, and start eligible returns."
    >
      {(error || success) && (
        <div className="mb-4">
          <Notice tone={error ? "error" : "success"}>{error || success}</Notice>
        </div>
      )}
      <Panel title="Order history">
        {!orders.length ? (
          <p className="py-8 text-center text-sm text-slate-500">No orders yet.</p>
        ) : (
          <div className="space-y-4">
            {orders.map((o) => (
              <article key={o.id} className="overflow-hidden rounded-xl border border-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-3 bg-[#f7f9fc] px-4 py-3">
                  <div>
                    <strong className="text-sm">Order {o.order_number}</strong>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {new Date(o.created_at).toLocaleDateString()} ·{" "}
                      {o.payment_method.toUpperCase()} · {o.payment_status}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="rounded-full bg-white px-3 py-1 text-xs capitalize">
                      {o.status}
                    </span>
                    <p className="mt-2 text-sm font-semibold">
                      ₹{Number(o.total).toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>
                <div className="divide-y divide-slate-100 px-4">
                  {(o.order_items || []).map((i) => (
                    <div
                      key={i.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div>
                        <p className="text-sm font-medium">{i.product_name}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          Qty {i.quantity} · ₹{Number(i.unit_price).toLocaleString("en-IN")} ·{" "}
                          <span className="capitalize">{i.status}</span>
                        </p>
                        {i.tracking_number && (
                          <p className="mt-1 text-xs text-blue-800">
                            {i.carrier || "Carrier"}: {i.tracking_number}
                          </p>
                        )}
                      </div>
                      {i.status === "delivered" && (
                        <button
                          disabled={busy === i.id}
                          onClick={() => void requestReturn(i)}
                          className="rounded-lg border border-[#cdd9e8] px-3 py-2 text-xs font-semibold"
                        >
                          Request return
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                {["pending", "confirmed", "processing"].includes(o.status) && (
                  <div className="border-t border-slate-100 px-4 py-3 text-right">
                    <button
                      disabled={busy === o.id}
                      onClick={() => void cancel(o.id)}
                      className="text-xs font-semibold text-rose-700 underline"
                    >
                      Cancel order
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </Panel>
    </PortalFrame>
  );
}
