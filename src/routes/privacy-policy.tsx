import { createFileRoute } from "@tanstack/react-router";
import { PolicyPage } from "@/components/marketplace/policy-page";

export const Route = createFileRoute("/privacy-policy")({
  head: () => ({
    title: "Privacy Policy | Saraworld",
    meta: [
      {
        name: "description",
        content: "Learn how Saraworld handles information when you browse, shop, or sell with us.",
      },
    ],
  }),
  component: () => <PolicyPage policy="privacy" />,
});
