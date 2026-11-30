import { z } from "zod";

// Disable Zod v4 JIT `new Function()` probes so strict `no unsafe-eval` CSP passes cleanly
z.config({ jitless: true });

export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter at least 2 characters.")
    .max(100, "Name is too long."),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address.")
    .max(254, "Email address is too long."),
  subject: z
    .string()
    .trim()
    .min(3, "Subject should be at least 3 characters.")
    .max(150, "Subject is too long."),
  message: z
    .string()
    .trim()
    .min(10, "Please share a few details (at least 10 characters).")
    .max(3000, "Message is too long (max 3000 characters)."),
  // Hidden honeypot field using a non-autofill name to avoid browser profile autofill false positives
  sk_hp_token: z.string().max(200).optional(),
});

export type ContactFormValues = z.infer<typeof contactSchema>;
