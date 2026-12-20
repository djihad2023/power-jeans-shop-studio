import { createFileRoute } from "@tanstack/react-router";
import ContactPage from "@/storefront/pages/ContactPage";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact Power Jeans — Jijel Stores, Phone and WhatsApp" },
      { name: "description", content: "Ask about sizes, availability or an order. Find the Power Jeans stores in Jijel, opening hours, phone and WhatsApp." },
      { property: "og:title", content: "Contact Power Jeans — Jijel Stores, Phone and WhatsApp" },
      { property: "og:description", content: "Ask about sizes, availability or an order. Find the Power Jeans stores in Jijel, opening hours, phone and WhatsApp." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ContactPage,
});
