import { createFileRoute } from "@tanstack/react-router";

// Serves product, category and banner images uploaded from the admin.
// The files are public store imagery; nothing private is stored in this bucket.
export const Route = createFileRoute("/api/public/images/$name")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const name = params.name;
        if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,150}$/.test(name) || name.includes("..")) {
          return new Response("Not found", { status: 404 });
        }
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin.storage.from("product-images").download(name);
        if (error || !data) return new Response("Not found", { status: 404 });
        return new Response(data, {
          headers: {
            "content-type": data.type || "image/jpeg",
            "cache-control": "public, max-age=604800, immutable",
          },
        });
      },
    },
  },
});
