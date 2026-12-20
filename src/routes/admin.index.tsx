import { createFileRoute } from "@tanstack/react-router";
import AdminOverviewPage from "@/admin/pages/AdminOverviewPage";

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [
      { title: "Overview — Power Jeans Admin" },
      { name: "description", content: "Store overview for Power Jeans staff." },
      { property: "og:title", content: "Overview — Power Jeans Admin" },
      { property: "og:description", content: "Store overview for Power Jeans staff." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminOverviewPage,
});
