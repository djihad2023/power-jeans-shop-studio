import { createFileRoute } from "@tanstack/react-router";
import OrderConfirmationPage from "@/storefront/pages/OrderConfirmationPage";

export const Route = createFileRoute("/order-confirmation/$orderRef")({
  // Shows the order handed over by checkout when there is one, so it renders in the browser only.
  ssr: false,
  head: () => ({
    meta: [
      { title: "Order Confirmation — Power Jeans" },
      { name: "description", content: "Your Power Jeans order reference, items and delivery status." },
      { property: "og:title", content: "Order Confirmation — Power Jeans" },
      { property: "og:description", content: "Your Power Jeans order reference, items and delivery status." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OrderConfirmationPage,
});
