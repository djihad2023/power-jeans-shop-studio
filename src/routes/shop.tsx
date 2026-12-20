import { createFileRoute } from "@tanstack/react-router";
import ShopPage from "@/storefront/pages/ShopPage";

export const Route = createFileRoute("/shop")({
  head: () => ({
    meta: [
      { title: "Shop the Collection — Power Jeans" },
      { name: "description", content: "Browse jackets, denim, tracksuits, overshirts, sneakers and watches from Power Jeans. Filter by category, price, offers and availability." },
      { property: "og:title", content: "Shop the Collection — Power Jeans" },
      { property: "og:description", content: "Browse jackets, denim, tracksuits, overshirts, sneakers and watches from Power Jeans. Filter by category, price, offers and availability." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ShopPage,
});
