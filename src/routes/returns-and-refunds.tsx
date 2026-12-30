import { createFileRoute } from "@tanstack/react-router";
import { PolicyPage } from "@/components/marketplace/policy-page";

export const Route = createFileRoute("/returns-and-refunds")({
  head: () => ({
    title: "Returns & Refunds | Saraworld",
    meta: [{ name: "description", content: "Read Saraworld’s return and refund information." }],
  }),
  component: () => <PolicyPage policy="returns" />,
});
