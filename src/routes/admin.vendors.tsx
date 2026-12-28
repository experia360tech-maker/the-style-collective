import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { PortalFrame, Panel, Notice, primaryButton } from "@/components/marketplace/portal-ui";
import { usePortalRole } from "@/components/marketplace/use-portal-role";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin/vendors")({ component: VendorReview });
type Vendor = {
  id: string;
  business_name: string;
  business_type: string;
  city: string;
  state: string;
  status: string;
  admin_note: string | null;
  created_at: string;
};
function VendorReview() {
  const auth = usePortalRole("admin");
  const [rows, setRows] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("pending");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const load = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from("vendors")
      .select("id,business_name,business_type,city,state,status,admin_note,created_at")
      .order("created_at", { ascending: false });
    if (filter !== "all") query = query.eq("status", filter as "pending");
    const { data, error: e } = await query;
    if (e) setError(e.message);
    else setRows(data || []);
    setLoading(false);
  }, [filter]);
  useEffect(() => {
    if (auth.allowed) void load();
  }, [auth.allowed, load]);
  async function decide(
    vendor: Vendor,
    status: "approved" | "rejected" | "docs_requested" | "suspended",
  ) {
    setError("");
    const { error: e } = await supabase
      .from("vendors")
      .update({
        status,
        admin_note: notes[vendor.id] || null,
        ...(status === "approved" ? { approved_at: new Date().toISOString() } : {}),
      })
      .eq("id", vendor.id);
    if (e) setError(e.message);
    else await load();
  }
  if (!auth.ready || !auth.allowed)
    return <main className="p-10 text-sm text-slate-500">Loading access…</main>;
  return (
    <PortalFrame
      role="Admin"
      title="Vendor management"
      subtitle="Review onboarding requests and update approval status."
    >
      <Panel
        title="Applications"
        action={
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
          >
            <option value="pending">Pending review</option>
            <option value="docs_requested">Documents requested</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="suspended">Suspended</option>
            <option value="all">All statuses</option>
          </select>
        }
      >
        {error && (
          <div className="mb-4">
            <Notice tone="error">{error}</Notice>
          </div>
        )}
        {loading ? (
          <p className="py-8 text-sm text-slate-500">Loading applications…</p>
        ) : rows.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">No applications in this view.</p>
        ) : (
          <div className="space-y-3">
            {rows.map((v) => (
              <article key={v.id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">{v.business_name}</h3>
                    <p className="mt-1 text-xs capitalize text-slate-500">
                      {v.business_type} · {v.city}, {v.state} · Applied{" "}
                      {new Date(v.created_at).toLocaleDateString()}
                    </p>
                    <span className="mt-2 inline-flex rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-semibold capitalize text-blue-900">
                      {v.status.replaceAll("_", " ")}
                    </span>
                  </div>
                  <input
                    value={notes[v.id] ?? v.admin_note ?? ""}
                    onChange={(e) => setNotes((n) => ({ ...n, [v.id]: e.target.value }))}
                    placeholder="Decision note (optional)"
                    className="min-w-48 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs sm:max-w-xs"
                  />
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {v.status !== "approved" && (
                    <button className={primaryButton} onClick={() => void decide(v, "approved")}>
                      Approve vendor
                    </button>
                  )}
                  {v.status !== "docs_requested" && (
                    <button
                      className="rounded-xl border border-[#cdd9e8] px-3 py-2 text-xs font-semibold"
                      onClick={() => void decide(v, "docs_requested")}
                    >
                      Request documents
                    </button>
                  )}
                  {v.status !== "rejected" && (
                    <button
                      className="rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700"
                      onClick={() => void decide(v, "rejected")}
                    >
                      Reject
                    </button>
                  )}
                  {v.status === "approved" && (
                    <button
                      className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                      onClick={() => void decide(v, "suspended")}
                    >
                      Suspend
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </Panel>
    </PortalFrame>
  );
}
