import { createServerFn } from "@tanstack/react-start";
import { notifyOwner } from "@lovable.dev/email-js";
import { contactMessageSchema } from "./contact.schema";

export const submitContactMessage = createServerFn({ method: "POST" })
  .inputValidator((d) => contactMessageSchema.parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("contact_messages")
      .insert({
        name: data.name,
        phone: data.phone,
        email: data.email,
        subject: data.subject || "General Inquiry",
        message: data.message,
      })
      .select("id")
      .single();
    if (error || !row) {
      console.error("contact message insert failed", error?.message);
      return { ok: false as const, id: null };
    }
    if (data.website) return { ok: true as const, id: row.id }; // a bot: stored, not emailed

    await notifyOwner(
      {
        subject: "New contact message from the Power Jeans website",
        text: `Name: ${data.name}\nPhone: ${data.phone}\nEmail: ${data.email || "—"}\nSubject: ${data.subject}\n\n${data.message}`,
        ...(data.email ? { replyTo: data.email } : {}),
      },
      { apiKey: process.env["LOVABLE_API_KEY"], idempotencyKey: `contact-${row.id}` },
    );
    return { ok: true as const, id: row.id };
  });
