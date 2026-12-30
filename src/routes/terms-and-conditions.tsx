import { createFileRoute } from "@tanstack/react-router";
import { PolicyPage } from "@/components/marketplace/policy-page";

export const Route = createFileRoute("/terms-and-conditions")({
  head: () => ({
    title: "Terms & Conditions | Saraworld",
    meta: [{ name: "description", content: "Read the terms for using the Saraworld marketplace." }],
  }),
  component: () => <PolicyPage policy="terms" />,
});
