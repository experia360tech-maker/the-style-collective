import { createFileRoute } from "@tanstack/react-router";
import { Panel, PortalFrame } from "@/components/marketplace/portal-ui";
import { usePortalRole } from "@/components/marketplace/use-portal-role";

export const Route = createFileRoute("/vendor/returns")({ component: VendorReturns });

function VendorReturns() {
  const auth = usePortalRole("vendor");

  if (!auth.ready || !auth.allowed)
    return <main className="p-10 text-sm text-slate-500">Loading access…</main>;

  return (
    <PortalFrame
      role="Vendor"
      title="Returns and exchanges"
      subtitle="Review return requests for items sold by your store."
    >
      <Panel title="Return requests">
        <p className="py-8 text-center text-sm text-slate-500">No return requests.</p>
      </Panel>
    </PortalFrame>
  );
}
