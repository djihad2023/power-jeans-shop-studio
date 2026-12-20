import { createFileRoute } from "@tanstack/react-router";
import ShopPage from "@/storefront/pages/ShopPage";

export const Route = createFileRoute("/categories")({
  head: () => ({
    meta: [
      { title: "Categories — Power Jeans" },
      { name: "description", content: "Explore every Power Jeans category: outerwear and jackets, denim and trousers, sets, knitwear, footwear and accessories." },
      { property: "og:title", content: "Categories — Power Jeans" },
      { property: "og:description", content: "Explore every Power Jeans category: outerwear and jackets, denim and trousers, sets, knitwear, footwear and accessories." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ShopPage,
});
