import { createFileRoute } from "@tanstack/react-router";
import AdminOrdersPage from "@/admin/pages/AdminOrdersPage";

export const Route = createFileRoute("/admin/orders")({
  head: () => ({
    meta: [
      { title: "Orders — Power Jeans Admin" },
      { name: "description", content: "Manage customer orders." },
      { property: "og:title", content: "Orders — Power Jeans Admin" },
      { property: "og:description", content: "Manage customer orders." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminOrdersPage,
});
