import { createFileRoute } from "@tanstack/react-router";
import CheckoutPage from "@/storefront/pages/CheckoutPage";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout — Power Jeans" },
      { name: "description", content: "Guest checkout with home or office delivery across Jijel. Pay cash on delivery." },
      { property: "og:title", content: "Checkout — Power Jeans" },
      { property: "og:description", content: "Guest checkout with home or office delivery across Jijel. Pay cash on delivery." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CheckoutPage,
});
