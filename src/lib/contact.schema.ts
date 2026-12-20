import { z } from "zod";

export const contactMessageSchema = z.object({
  name: z.string().trim().min(2, "Name is required.").max(100),
  phone: z.string().trim().min(6, "Phone or contact is required.").max(40),
  email: z.union([z.literal(""), z.string().trim().email("Invalid email.").max(200)]).default(""),
  subject: z.string().trim().max(120).default("General Inquiry"),
  message: z.string().trim().min(5, "Message must be at least 5 characters.").max(1500),
  // Hidden field a person leaves empty; filled in by bots.
  website: z.string().max(200).default(""),
});

export type ContactMessageInput = z.infer<typeof contactMessageSchema>;
