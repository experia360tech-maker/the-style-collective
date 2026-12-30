import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { PortalFrame, Panel, Notice, primaryButton } from "@/components/marketplace/portal-ui";
import { usePortalRole } from "@/components/marketplace/use-portal-role";
import { apiRequest } from "@/lib/api-client";

export const Route = createFileRoute("/admin/vendors")({ component: VendorReview });

type Vendor = {
  id: string | number;
  business_name: string;
  city: string | null;
  state: string | null;
  status: string;
  rejection_reason: string | null;
  created_at: string;
  user?: { email?: string | null } | null;
};
type VendorListResponse = { data: Vendor[] };

function VendorReview() {
  const auth = usePortalRole("admin");
  const [rows, setRows] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("pending");
  const [reasons, setReasons] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query = filter === "all" ? "" : `?status=${encodeURIComponent(filter)}`;
      const response = await apiRequest<VendorListResponse>(`/api/v1/admin/vendors${query}`);
      setRows(response.data || []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load vendor applications.");
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    if (auth.allowed) void load();
  }, [auth.allowed, load]);

  async function decide(vendor: Vendor, status: "approved" | "rejected") {
    setError("");
    try {
      if (status === "approved") {
        await apiRequest(`/api/v1/admin/vendors/${vendor.id}/approve`, { method: "PATCH" });
      } else {
        const reason = reasons[String(vendor.id)]?.trim() || window.prompt("Reason for rejecting this vendor:")?.trim();
        if (!reason) return;
        await apiRequest(`/api/v1/admin/vendors/${vendor.id}/reject`, {
          method: "PATCH",
          body: JSON.stringify({ reason }),
        });
      }
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update this vendor.");
    }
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
            onChange={(event) => setFilter(event.target.value)}
            className="rounded-lg border px-3 py-2 text-xs"
          >
            <option value="pending">Pending review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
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
            {rows.map((vendor) => {
              const id = String(vendor.id);
              return (
                <article key={id} className="rounded-xl border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold">{vendor.business_name}</h3>
                      <p className="mt-1 text-xs text-slate-500">
                        {[vendor.city, vendor.state].filter(Boolean).join(", ")}
                        {vendor.city || vendor.state ? " · " : ""}
                        {vendor.user?.email ? `${vendor.user.email} · ` : ""}
                        Applied {new Date(vendor.created_at).toLocaleDateString()}
                      </p>
                      <span className="mt-2 inline-flex rounded-full bg-[#f4f0e8] px-2.5 py-1 text-[10px] font-semibold capitalize text-[#75502c]">
                        {vendor.status.replaceAll("_", " ")}
                      </span>
                    </div>
                    {vendor.status === "pending" && (
                      <input
                        value={reasons[id] ?? vendor.rejection_reason ?? ""}
                        onChange={(event) => setReasons((current) => ({ ...current, [id]: event.target.value }))}
                        placeholder="Reason required to reject"
                        className="min-w-48 flex-1 rounded-lg border px-3 py-2 text-xs sm:max-w-xs"
                      />
                    )}
                  </div>
                  {vendor.status === "pending" && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button className={primaryButton} onClick={() => void decide(vendor, "approved")}>
                        Approve vendor
                      </button>
                      <button
                        className="rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700"
                        onClick={() => void decide(vendor, "rejected")}
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </Panel>
    </PortalFrame>
  );
}
