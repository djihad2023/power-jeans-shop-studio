import { createFileRoute } from "@tanstack/react-router";
import AdminProductsPage from "@/admin/pages/AdminProductsPage";

export const Route = createFileRoute("/admin/products")({
  head: () => ({
    meta: [
      { title: "Products — Power Jeans Admin" },
      { name: "description", content: "Manage the product catalogue." },
      { property: "og:title", content: "Products — Power Jeans Admin" },
      { property: "og:description", content: "Manage the product catalogue." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminProductsPage,
});
