import { createFileRoute } from "@tanstack/react-router";
import CartPage from "@/storefront/pages/CartPage";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Your Cart — Power Jeans" },
      { name: "description", content: "Review the items in your Power Jeans cart before checking out." },
      { property: "og:title", content: "Your Cart — Power Jeans" },
      { property: "og:description", content: "Review the items in your Power Jeans cart before checking out." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CartPage,
});
