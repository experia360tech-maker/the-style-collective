import { createFileRoute } from "@tanstack/react-router";
import { PolicyPage } from "@/components/marketplace/policy-page";

export const Route = createFileRoute("/shipping-policy")({
  head: () => ({
    title: "Shipping Policy | Saraworld",
    meta: [{ name: "description", content: "Read Saraworld’s shipping and delivery information." }],
  }),
  component: () => <PolicyPage policy="shipping" />,
});
