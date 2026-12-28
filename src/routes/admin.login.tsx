import { createFileRoute } from "@tanstack/react-router";
import { LoginPortal } from "@/components/marketplace/login-portal";

export const Route = createFileRoute("/admin/login")({
  component: () => <LoginPortal role="admin" />,
});
