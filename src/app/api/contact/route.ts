import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { contactSchema } from "@/lib/contact-schema";
import { checkRateLimit, enforceSameOriginIfBrowser } from "@/lib/media-server";

const RATE_WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 5;
const MAX_CONTACT_BYTES = 16 * 1024;

function escapeHtml(str: string): string {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export async function POST(request: NextRequest) {
  try {
    const originError = enforceSameOriginIfBrowser(request);
    if (originError) return originError;

    const contentLength = Number(request.headers.get("content-length") || 0);
    if (Number.isFinite(contentLength) && contentLength > MAX_CONTACT_BYTES) {
      return NextResponse.json(
        { error: "Message payload too large." },
        { status: 413 }
      );
    }

    const body: unknown = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid request payload." },
        { status: 400 }
      );
    }

    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        {
          error: firstIssue?.message ?? "Please check your form details.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { name, email, subject, message, sk_hp_token } = parsed.data;

    // Honeypot triggered -> return success silently without sending email
    if (sk_hp_token && sk_hp_token.trim().length > 0) {
      console.warn("[contact] Honeypot triggered; skipped Resend dispatch.");
      return NextResponse.json({ ok: true });
    }

    const rateError = checkRateLimit(
      "contact-post",
      request,
      MAX_REQUESTS_PER_WINDOW,
      RATE_WINDOW_MS
    );
    if (rateError) {
      return NextResponse.json(
        {
          error:
            "Too many messages sent recently. Please wait a few minutes or email directly.",
        },
        { status: 429, headers: rateError.headers }
      );
    }

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey || apiKey === "re_your_api_key_here") {
      return NextResponse.json(
        {
          error:
            "Email service is not configured yet. Add RESEND_API_KEY and CONTACT_TO_EMAIL in .env.local.",
        },
        { status: 503 }
      );
    }

    const toEmail = process.env.CONTACT_TO_EMAIL || "skillnest05@gmail.com";
    const fromEmail =
      process.env.CONTACT_FROM_EMAIL ||
      "SKILLNEST Portfolio <onboarding@resend.dev>";

    const resend = new Resend(apiKey);
    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safeSubject = escapeHtml(subject);
    const safeMessage = escapeHtml(message).replaceAll("\n", "<br />");

    const cleanSubjectLine = subject.replace(/[\r\n]+/g, " ").trim();

    const { data, error } = await resend.emails.send({
      from: fromEmail,
      to: [toEmail],
      replyTo: email,
      subject: `[SKILLNEST Inquiry] ${cleanSubjectLine}`,
      text: `New portfolio contact message\n\nFrom: ${name} (${email})\nSubject: ${cleanSubjectLine}\n\nMessage:\n${message}`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #e8eaf0; padding: 32px 16px; color: #2e3040;">
          <div style="max-width: 560px; margin: 0 auto; background-color: #f0f2f8; border-radius: 20px; padding: 28px; box-shadow: 0 8px 24px rgba(0,0,0,0.06);">
            <div style="display: inline-block; background-color: #7c3aed; color: #ffffff; font-size: 11px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; padding: 6px 12px; border-radius: 999px; margin-bottom: 16px;">
              SKILLNEST Portfolio
            </div>
            <h2 style="margin: 0 0 8px; font-size: 20px; color: #2e3040;">New Project / Contact Inquiry</h2>
            <p style="margin: 0 0 20px; font-size: 13px; color: #585a68;">
              Reply directly to this email to respond to <strong>${safeName}</strong>.
            </p>
            <div style="background-color: #e8eaf0; border-radius: 14px; padding: 16px; margin-bottom: 16px;">
              <p style="margin: 0 0 8px; font-size: 13px;"><strong>Name:</strong> ${safeName}</p>
              <p style="margin: 0 0 8px; font-size: 13px;"><strong>Email:</strong> <a href="mailto:${safeEmail}" style="color: #7c3aed;">${safeEmail}</a></p>
              <p style="margin: 0; font-size: 13px;"><strong>Subject:</strong> ${safeSubject}</p>
            </div>
            <div style="background-color: #ffffff; border-radius: 14px; padding: 18px; font-size: 14px; line-height: 1.6; color: #2e3040;">
              ${safeMessage}
            </div>
          </div>
        </div>
      `,
    });

    if (error) {
      console.error("[contact] Resend send failed:", error.message);
      return NextResponse.json(
        { error: "Failed to send message via email provider." },
        { status: 502 }
      );
    }

    console.info("[contact] Email queued via Resend:", data?.id ?? "ok");
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Unexpected error while sending message." },
      { status: 500 }
    );
  }
}
