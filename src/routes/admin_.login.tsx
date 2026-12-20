import { createFileRoute } from "@tanstack/react-router";
import AdminLoginPage from "@/admin/pages/AdminLoginPage";

export const Route = createFileRoute("/admin_/login")({
  // Private staff area: rendered in the browser only, after the session is known.
  ssr: false,
  head: () => ({
    meta: [
      { title: "Staff Sign In — Power Jeans Admin" },
      { name: "description", content: "Sign in to the Power Jeans staff dashboard." },
      { property: "og:title", content: "Staff Sign In — Power Jeans Admin" },
      { property: "og:description", content: "Sign in to the Power Jeans staff dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminLoginPage,
});
