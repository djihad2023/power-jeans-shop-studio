import { createFileRoute } from "@tanstack/react-router";
import AdminMessagesPage from "@/admin/pages/AdminMessagesPage";

export const Route = createFileRoute("/admin/messages")({
  head: () => ({
    meta: [
      { title: "Messages — Power Jeans Admin" },
      { name: "description", content: "Read customer messages." },
      { property: "og:title", content: "Messages — Power Jeans Admin" },
      { property: "og:description", content: "Read customer messages." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminMessagesPage,
});
