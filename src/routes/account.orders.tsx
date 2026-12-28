import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { Bell, ClipboardList, Heart, LogOut, MapPin, Settings, UserRound } from "lucide-react";
import { Notice } from "@/components/marketplace/portal-ui";
import { usePortalRole } from "@/components/marketplace/use-portal-role";
import { supabase } from "@/integrations/supabase/client";
import { apiRequest } from "@/lib/api-client";
import { clearApiAuthSession, getApiAuthSession } from "@/lib/api-auth";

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
  can_cancel?: boolean;
  items_count?: number;
};
type ApiOrder = {
  id: number;
  order_number: string;
  status: string;
  payment_status: string;
  payment_method: string;
  grand_total: number | string;
  placed_at: string;
  can_cancel: boolean;
  items_count: number;
  first_item: {
    id: number;
    name: string;
    quantity: number;
    unit_price: number | string;
  } | null;
};
type ApiOrderList = { data: ApiOrder[] };

function CustomerOrders() {
  const auth = usePortalRole("customer");
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [success, setSuccess] = useState("");
  const load = useCallback(async () => {
    if (!auth.userId) return;
    if (getApiAuthSession()) {
      try {
        const result = await apiRequest<ApiOrderList>("/api/v1/orders");
        setOrders(
          result.data.map((order) => ({
            id: String(order.id),
            order_number: order.order_number,
            status: order.status,
            payment_status: order.payment_status,
            payment_method: order.payment_method,
            total: Number(order.grand_total),
            created_at: order.placed_at,
            shipping_address: {},
            can_cancel: order.can_cancel,
            items_count: order.items_count,
            order_items: order.first_item
              ? [
                  {
                    id: String(order.first_item.id),
                    product_name: order.first_item.name,
                    quantity: order.first_item.quantity,
                    unit_price: Number(order.first_item.unit_price),
                    status: order.status,
                    carrier: null,
                    tracking_number: null,
                  },
                ]
              : [],
          })),
        );
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Could not load your orders.");
      }
      return;
    }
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
    try {
      if (getApiAuthSession()) {
        await apiRequest(`/api/v1/orders/${id}/cancel`, {
          method: "POST",
          body: JSON.stringify({ reason: "Cancelled by customer" }),
        });
      } else {
        const { error: e } = await supabase.rpc("cancel_order", {
          p_order_id: id,
          p_reason: "Cancelled by customer",
        });
        if (e) throw e;
      }
      setSuccess("Order cancelled. Any eligible refund is now in the marketplace refund queue.");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not cancel this order.");
    }
    setBusy("");
  }
  async function requestReturn(item: Item) {
    const reason = window.prompt("Why would you like to return this item?");
    if (!reason?.trim()) return;
    setBusy(item.id);
    setError("");
    try {
      if (getApiAuthSession()) {
        await apiRequest("/api/v1/returns", {
          method: "POST",
          body: JSON.stringify({ order_item_id: Number(item.id), reason: reason.trim() }),
        });
      } else {
        const { error: e } = await supabase.rpc("request_return", {
          p_order_item_id: item.id,
          p_reason: reason.trim(),
        });
        if (e) throw e;
      }
      setSuccess("Return request submitted.");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not submit this return request.");
    }
    setBusy("");
  }
  if (!auth.ready || !auth.allowed)
    return (
      <main className="min-h-screen bg-[#f5f8fc] p-10 text-sm text-slate-500">Loading orders…</main>
    );
  return (
    <main className="min-h-screen bg-[#f5f8fc] text-[#071b3b]">
      <div className="bg-[#09264f] px-4 py-2 text-center text-[10px] font-medium text-white">
        Complimentary Shipping on Orders Over ₹2,500 <span className="px-2 text-white/50">|</span>
        Easy 7-Day Returns <span className="px-2 text-white/50">|</span> New Arrivals Every Week
      </div>
      <header className="border-b border-[#e1e8f1] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link to="/" className="shrink-0">
            <span className="block text-sm font-bold tracking-[.15em] sm:text-base">
              STYLE COLLECTIVE
            </span>
            <span className="mt-0.5 block text-center text-[8px] tracking-[.36em] text-slate-500">
              NEW PERSPECTIVES
            </span>
          </Link>
          <nav className="hidden items-center gap-5 text-xs font-semibold lg:flex">
            <Link to="/shop">Women</Link>
            <Link to="/shop">Men</Link>
            <Link to="/shop">Footwear</Link>
            <Link to="/shop">Bags</Link>
            <Link to="/shop">Jewellery</Link>
          </nav>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/shop"
              className="rounded-full bg-[#eaf1fb] px-3 py-2 text-[10px] font-semibold text-[#082b5d]"
            >
              Shop
            </Link>
            <button
              aria-label="Sign out"
              onClick={async () => {
                if (getApiAuthSession()) clearApiAuthSession();
                else await supabase.auth.signOut();
                window.location.assign("/auth");
              }}
              className="rounded-full border border-[#dbe3ed] p-2 text-[#082b5d]"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </header>
      <section className="profile-hero relative isolate overflow-hidden border-b border-[#dce7f4] bg-[#dceafa]">
        <div
          className="absolute inset-0 -z-10 bg-cover bg-[center_43%] opacity-40"
          style={{
            backgroundImage:
              "url(https://images.unsplash.com/photo-1525507119028-ed4c629a60a3?auto=format&fit=crop&w=1800&q=85)",
          }}
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#eaf2fc] via-[#eaf2fc]/90 to-[#eaf2fc]/20" />
        <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
          <p className="text-[9px] font-semibold uppercase tracking-[.24em] text-[#285587]">
            Your Style Collective
          </p>
          <h1 className="mt-2 font-serif text-4xl sm:text-5xl">My Orders</h1>
          <p className="mt-2 max-w-xl text-sm text-[#29476b]">
            Track delivery, request cancellation, and start eligible returns.
          </p>
        </div>
      </section>
      <div className="mx-auto grid max-w-7xl gap-5 px-4 py-6 sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-6 lg:py-7">
        <aside className="h-fit rounded-2xl border border-[#e1e8f1] bg-white p-2.5 shadow-sm lg:sticky lg:top-5">
          <nav className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-1">
            {[
              ["My Profile", "/account", UserRound],
              ["My Orders", "/account/orders", ClipboardList],
              ["Wishlist", "/account#wishlist", Heart],
              ["Addresses", "/account#addresses", MapPin],
              ["Notifications", "/account#notifications", Bell],
              ["Account & Security", "/account#security", Settings],
            ].map(([label, href, Icon]) => {
              const NavIcon = Icon as typeof UserRound;
              const active = href === "/account/orders";
              return (
                <Link
                  key={String(label)}
                  to={String(href) as "/account" | "/account/orders"}
                  className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-[11px] font-semibold transition ${active ? "bg-[#eaf1fb] text-[#082b5d]" : "text-slate-600 hover:bg-slate-50 hover:text-[#082b5d]"}`}
                >
                  <NavIcon className="size-4 shrink-0" />
                  {label as string}
                </Link>
              );
            })}
          </nav>
        </aside>
        <div className="min-w-0 space-y-4">
          {(error || success) && (
            <Notice tone={error ? "error" : "success"}>{error || success}</Notice>
          )}
          <section className="rounded-2xl border border-[#e1e8f1] bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-4">
              <h2 className="font-serif text-2xl">
                Order <span className="text-[#245b98]">History</span>
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Your purchases, delivery updates, and return options.
              </p>
            </div>
            {!orders.length ? (
              <p className="rounded-xl bg-[#f7f9fc] py-8 text-center text-sm text-slate-500">
                No orders yet.
              </p>
            ) : (
              <div className="space-y-4">
                {orders.map((o) => (
                  <article
                    key={o.id}
                    className="overflow-hidden rounded-xl border border-slate-200"
                  >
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
                    {(o.items_count || 0) > o.order_items.length && (
                      <p className="px-4 pb-3 text-xs text-slate-500">
                        + {o.items_count! - o.order_items.length} more item(s)
                      </p>
                    )}
                    {(o.can_cancel ??
                      ["pending", "confirmed", "processing"].includes(o.status)) && (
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
          </section>
        </div>
      </div>
    </main>
  );
}
