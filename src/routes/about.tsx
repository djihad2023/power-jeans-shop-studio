import { createFileRoute } from "@tanstack/react-router";
import AboutPage from "@/storefront/pages/AboutPage";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Power Jeans — Our Jijel Boutiques" },
      { name: "description", content: "The story of Power Jeans: menswear boutiques in Centre Ville and En Face Ooredoo, Jijel." },
      { property: "og:title", content: "About Power Jeans — Our Jijel Boutiques" },
      { property: "og:description", content: "The story of Power Jeans: menswear boutiques in Centre Ville and En Face Ooredoo, Jijel." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AboutPage,
});
