import { createFileRoute } from "@tanstack/react-router";
import HomePage from "@/storefront/pages/HomePage";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Power Jeans — Menswear Boutique in Jijel, Algeria" },
      { name: "description", content: "Contemporary menswear from Power Jeans in Jijel: outerwear, denim, sets, footwear and watches. Cash on delivery across Jijel and 69 wilayas." },
      { property: "og:title", content: "Power Jeans — Menswear Boutique in Jijel, Algeria" },
      { property: "og:description", content: "Contemporary menswear from Power Jeans in Jijel: outerwear, denim, sets, footwear and watches. Cash on delivery across Jijel and 69 wilayas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});
