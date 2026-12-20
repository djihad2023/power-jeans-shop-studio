import { createFileRoute } from "@tanstack/react-router";
import ProductDetailPage from "@/storefront/pages/ProductDetailPage";

export const Route = createFileRoute("/product/$idOrSlug")({
  head: () => ({
    meta: [
      { title: "Product Details — Power Jeans" },
      { name: "description", content: "Sizes, colours, material and availability for this Power Jeans piece. Order online with delivery across Jijel and 69 wilayas." },
      { property: "og:title", content: "Product Details — Power Jeans" },
      { property: "og:description", content: "Sizes, colours, material and availability for this Power Jeans piece. Order online with delivery across Jijel and 69 wilayas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProductDetailPage,
});
