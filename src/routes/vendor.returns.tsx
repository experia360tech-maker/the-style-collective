import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { PortalFrame, Panel, Notice } from "@/components/marketplace/portal-ui";
import { usePortalRole } from "@/components/marketplace/use-portal-role";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/vendor/returns")({ component: VendorReturns });
type ReturnRecord = {
  id: string;
  reason: string;
  details: string | null;
  status: string;
  created_at: string;
  order_items: { product_name: string } | null;
};
function VendorReturns() {
  const auth = usePortalRole("vendor");
  const [rows, setRows] = useState<ReturnRecord[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const load = useCallback(async () => {
    const { data, error: e } = await supabase
      .from("returns")
      .select("id,reason,details,status,created_at,order_items(product_name)")
      .order("created_at", { ascending: false });
    if (e) setError(e.message);
    else setRows((data || []) as unknown as ReturnRecord[]);
  }, []);
  useEffect(() => {
    if (auth.allowed) void load();
  }, [auth.allowed, load]);
  async function decide(id: string, status: "approved" | "rejected") {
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
      role="Vendor"
      title="Returns and exchanges"
      subtitle="Review requests for items sold by your store."
    >
      <Panel title="Return requests">
        {error && (
          <div className="mb-4">
            <Notice tone="error">{error}</Notice>
          </div>
        )}
        {!rows.length ? (
          <p className="py-8 text-center text-sm text-slate-500">No return requests.</p>
        ) : (
          <div className="space-y-3">
            {rows.map((r) => (
              <article key={r.id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-semibold">{r.order_items?.product_name || "Order item"}</h2>
                    <p className="mt-1 text-xs text-slate-500">
                      {r.reason} · {new Date(r.created_at).toLocaleDateString()}
                    </p>
                    {r.details && <p className="mt-2 text-xs">{r.details}</p>}
                    <p className="mt-2 text-xs capitalize text-slate-600">Status: {r.status}</p>
                  </div>
                  {r.status === "requested" && (
                    <div className="flex gap-2">
                      <button
                        disabled={busy === r.id}
                        onClick={() => void decide(r.id, "approved")}
                        className="rounded-lg bg-[#082b5d] px-3 py-2 text-xs font-semibold text-white"
                      >
                        Approve
                      </button>
                      <button
                        disabled={busy === r.id}
                        onClick={() => void decide(r.id, "rejected")}
                        className="rounded-lg border px-3 py-2 text-xs"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
        <p className="mt-4 text-[11px] text-slate-500">
          The marketplace admin processes payment refunds after a return is approved.
        </p>
      </Panel>
    </PortalFrame>
  );
}
