import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { PortalFrame, Panel, Notice } from "@/components/marketplace/portal-ui";
import { usePortalRole } from "@/components/marketplace/use-portal-role";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin/orders")({ component: AdminOrders });
type Order = {
  id: string;
  order_number: string;
  status: string;
  payment_status: string;
  payment_method: string;
  total: number;
  created_at: string;
  order_items: {
    id: string;
    product_name: string;
    quantity: number;
    line_total: number;
    status: string;
    tracking_number: string | null;
  }[];
};
type ReturnRow = {
  id: string;
  order_id: string;
  order_item_id: string;
  reason: string;
  status: string;
  created_at: string;
  order_items: { product_name: string } | null;
};
function AdminOrders() {
  const auth = usePortalRole("admin");
  const [orders, setOrders] = useState<Order[]>([]);
  const [returns, setReturns] = useState<ReturnRow[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [tracking, setTracking] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState("all");
  const load = useCallback(async () => {
    let query = supabase
      .from("orders")
      .select(
        "id,order_number,status,payment_status,payment_method,total,created_at,order_items(id,product_name,quantity,line_total,status,tracking_number)",
      )
      .order("created_at", { ascending: false })
      .limit(100);
    if (filter !== "all") query = query.eq("status", filter as "pending");
    const [o, r] = await Promise.all([
      query,
      supabase
        .from("returns")
        .select("id,order_id,order_item_id,reason,status,created_at,order_items(product_name)")
        .order("created_at", { ascending: false })
        .limit(100),
    ]);
    if (o.error) setError(o.error.message);
    else setOrders((o.data || []) as unknown as Order[]);
    if (r.error) setError(r.error.message);
    else setReturns((r.data || []) as unknown as ReturnRow[]);
  }, [filter]);
  useEffect(() => {
    if (auth.allowed) void load();
  }, [auth.allowed, load]);
  async function changeItem(id: string, status: "processing" | "shipped" | "delivered") {
    setBusy(id);
    const { error: e } = await supabase.rpc("update_item_status", {
      p_item_id: id,
      p_status: status,
      p_carrier: "Marketplace dispatch",
      ...(status === "shipped" ? { p_tracking: tracking[id] } : {}),
    });
    if (e) setError(e.message);
    else await load();
    setBusy("");
  }
  async function changeReturn(id: string, status: "approved" | "rejected" | "picked_up") {
    setBusy(id);
    const { error: e } = await supabase.rpc("update_return_status", {
      p_return_id: id,
      p_status: status,
    });
    if (e) setError(e.message);
    else await load();
    setBusy("");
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
              onChange={(e) => setFilter(e.target.value)}
              className="rounded-lg border px-3 py-2 text-xs"
            >
              <option value="all">All statuses</option>
              {[
                "pending",
                "confirmed",
                "processing",
                "shipped",
                "delivered",
                "cancelled",
                "returned",
              ].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          }
        >
          {!orders.length ? (
            <p className="py-6 text-center text-sm text-slate-500">No orders.</p>
          ) : (
            <div className="space-y-3">
              {orders.map((o) => (
                <article key={o.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-wrap justify-between gap-2">
                    <div>
                      <strong className="text-sm">{o.order_number}</strong>
                      <p className="mt-1 text-xs text-slate-500">
                        {new Date(o.created_at).toLocaleString()} · {o.payment_method.toUpperCase()}{" "}
                        · payment {o.payment_status}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs capitalize">{o.status}</span>
                      <p className="font-semibold">₹{Number(o.total).toLocaleString("en-IN")}</p>
                    </div>
                  </div>
                  <div className="mt-3 divide-y divide-slate-100">
                    {o.order_items.map((i) => (
                      <div
                        key={i.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-2 text-xs"
                      >
                        <span>
                          {i.product_name} × {i.quantity}{" "}
                          <span className="capitalize text-slate-500">· {i.status}</span>
                          {i.tracking_number && ` · ${i.tracking_number}`}
                        </span>
                        <div className="flex gap-2">
                          {i.status === "confirmed" && (
                            <button
                              disabled={busy === i.id}
                              onClick={() => void changeItem(i.id, "processing")}
                              className="rounded-lg border px-2.5 py-1.5"
                            >
                              Process
                            </button>
                          )}
                          {i.status === "processing" && (
                            <>
                              <input
                                aria-label="Tracking number"
                                value={tracking[i.id] || ""}
                                onChange={(event) =>
                                  setTracking((current) => ({
                                    ...current,
                                    [i.id]: event.target.value,
                                  }))
                                }
                                placeholder="Tracking number"
                                className="w-32 rounded-lg border px-2.5 py-1.5"
                              />
                              <button
                                disabled={busy === i.id || !tracking[i.id]?.trim()}
                                onClick={() => void changeItem(i.id, "shipped")}
                                className="rounded-lg border px-2.5 py-1.5"
                              >
                                Mark shipped
                              </button>
                            </>
                          )}
                          {i.status === "shipped" && (
                            <button
                              disabled={busy === i.id}
                              onClick={() => void changeItem(i.id, "delivered")}
                              className="rounded-lg border px-2.5 py-1.5"
                            >
                              Delivered
                            </button>
                          )}
                        </div>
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
              {returns.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 text-xs"
                >
                  <div>
                    <strong>{r.order_items?.product_name || "Order item"}</strong>
                    <p className="mt-1 text-slate-500">
                      Order {r.order_id.slice(0, 8)} · {r.reason} ·{" "}
                      <span className="capitalize">{r.status}</span>
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {r.status === "requested" && (
                      <>
                        <button
                          disabled={busy === r.id}
                          onClick={() => void changeReturn(r.id, "approved")}
                          className="rounded-lg bg-[#082b5d] px-3 py-2 font-semibold text-white"
                        >
                          Approve return
                        </button>
                        <button
                          disabled={busy === r.id}
                          onClick={() => void changeReturn(r.id, "rejected")}
                          className="rounded-lg border px-3 py-2"
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {r.status === "approved" && (
                      <button
                        disabled={busy === r.id}
                        onClick={() => void changeReturn(r.id, "picked_up")}
                        className="rounded-lg border px-3 py-2"
                      >
                        Confirm pickup
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
          <p className="mt-4 text-[11px] text-slate-500">
            Return approval can create a refund request. Do not mark payment refunds complete until
            the payment provider confirms them.
          </p>
        </Panel>
      </div>
    </PortalFrame>
  );
}
