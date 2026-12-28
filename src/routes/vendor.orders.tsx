import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { PortalFrame, Panel, Notice } from "@/components/marketplace/portal-ui";
import { usePortalRole } from "@/components/marketplace/use-portal-role";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/vendor/orders")({ component: VendorOrders });
type Item = {
  id: string;
  order_id: string;
  product_name: string;
  quantity: number;
  line_total: number;
  status: string;
  carrier: string | null;
  tracking_number: string | null;
  orders: { order_number: string; created_at: string } | null;
};
function VendorOrders() {
  const auth = usePortalRole("vendor");
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [tracking, setTracking] = useState<Record<string, string>>({});
  const load = useCallback(async () => {
    const { data, error: e } = await supabase
      .from("order_items")
      .select(
        "id,order_id,product_name,quantity,line_total,status,carrier,tracking_number,orders(order_number,created_at)",
      )
      .order("created_at", { ascending: false });
    if (e) setError(e.message);
    else setItems((data || []) as unknown as Item[]);
  }, []);
  useEffect(() => {
    if (auth.allowed) void load();
  }, [auth.allowed, load]);
  async function status(item: Item, next: "processing" | "shipped" | "delivered") {
    setBusy(item.id);
    setError("");
    const trackingNumber = tracking[item.id] || item.tracking_number;
    const { error: e } = await supabase.rpc("update_item_status", {
      p_item_id: item.id,
      p_status: next,
      p_carrier: "Seller dispatch",
      ...(trackingNumber ? { p_tracking: trackingNumber } : {}),
    });
    if (e) setError(e.message);
    else await load();
    setBusy("");
  }
  if (!auth.ready || !auth.allowed)
    return <main className="p-10 text-sm text-slate-500">Loading access…</main>;
  return (
    <PortalFrame
      role="Vendor"
      title="Order fulfillment"
      subtitle="Order items are isolated to your approved seller account."
    >
      <Panel title="Your order items">
        {error && (
          <div className="mb-4">
            <Notice tone="error">{error}</Notice>
          </div>
        )}
        {!items.length ? (
          <p className="py-8 text-center text-sm text-slate-500">No order items yet.</p>
        ) : (
          <div className="space-y-3">
            {items.map((i) => (
              <article key={i.id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      {i.orders?.order_number || i.order_id.slice(0, 8)}
                    </p>
                    <h3 className="mt-1 font-semibold">{i.product_name}</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Qty {i.quantity} · ₹{Number(i.line_total).toLocaleString("en-IN")} ·{" "}
                      <span className="capitalize">{i.status}</span>
                    </p>
                    {i.tracking_number && (
                      <p className="mt-1 text-xs text-slate-500">Tracking: {i.tracking_number}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {i.status === "confirmed" && (
                      <button
                        disabled={busy === i.id}
                        onClick={() => void status(i, "processing")}
                        className="rounded-lg border px-3 py-2 text-xs font-semibold"
                      >
                        Start processing
                      </button>
                    )}
                    {["confirmed", "processing"].includes(i.status) && (
                      <>
                        <input
                          aria-label="Tracking number"
                          value={tracking[i.id] ?? ""}
                          onChange={(e) => setTracking((t) => ({ ...t, [i.id]: e.target.value }))}
                          placeholder="Tracking number"
                          className="w-36 rounded-lg border px-3 py-2 text-xs"
                        />
                        <button
                          disabled={busy === i.id || !tracking[i.id]}
                          onClick={() => void status(i, "shipped")}
                          className="rounded-lg bg-[#082b5d] px-3 py-2 text-xs font-semibold text-white"
                        >
                          Mark shipped
                        </button>
                      </>
                    )}
                    {i.status === "shipped" && (
                      <button
                        disabled={busy === i.id}
                        onClick={() => void status(i, "delivered")}
                        className="rounded-lg border px-3 py-2 text-xs font-semibold"
                      >
                        Confirm delivery
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </Panel>
    </PortalFrame>
  );
}
