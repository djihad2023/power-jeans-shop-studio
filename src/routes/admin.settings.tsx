import { createFileRoute } from "@tanstack/react-router";
import AdminSettingsPage from "@/admin/pages/AdminSettingsPage";

export const Route = createFileRoute("/admin/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Power Jeans Admin" },
      { name: "description", content: "Store settings, delivery fees and banners." },
      { property: "og:title", content: "Settings — Power Jeans Admin" },
      { property: "og:description", content: "Store settings, delivery fees and banners." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminSettingsPage,
});
