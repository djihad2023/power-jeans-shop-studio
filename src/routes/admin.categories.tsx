import { createFileRoute } from "@tanstack/react-router";
import AdminCategoriesPage from "@/admin/pages/AdminCategoriesPage";

export const Route = createFileRoute("/admin/categories")({
  head: () => ({
    meta: [
      { title: "Categories — Power Jeans Admin" },
      { name: "description", content: "Manage product categories." },
      { property: "og:title", content: "Categories — Power Jeans Admin" },
      { property: "og:description", content: "Manage product categories." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminCategoriesPage,
});
