import { NextRequest, NextResponse } from "next/server";
import { createContactMessage } from "@/lib/services/contact-service";
import { rateLimiters, createRateLimitResponse } from "@/lib/api/rate-limit";
import { sendContactFormNotificationToAdmin } from "@/lib/email/email-sendgrid";
import { contactSchema, parseJson } from "@/lib/api/validation";
import { validateCsrf } from "@/lib/auth/csrf";

export async function POST(request: NextRequest) {
  if (!validateCsrf(request)) {
    return NextResponse.json(
      { error: "Invalid security token" },
      { status: 403 },
    );
  }

  // Apply rate limiting: 3 requests per hour per IP
  const rateLimitResult = rateLimiters.contact.check(request);
  if (!rateLimitResult.success) {
    return createRateLimitResponse(
      rateLimitResult,
      "Too many contact form submissions. Please try again later.",
    );
  }

  try {
    const parsed = await parseJson(request, contactSchema);
    if (!parsed.success) return parsed.response;
    const { name, email, subject, message } = parsed.data;

    // Create contact message
    const contactMessage = await createContactMessage({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      subject: subject.trim(),
      message: message.trim(),
    });

    console.log("✅ Contact message created:", contactMessage._id);

    // Send admin notification email
    try {
      await sendContactFormNotificationToAdmin({
        senderName: name.trim(),
        senderEmail: email.trim().toLowerCase(),
        subject: subject.trim(),
        message: message.trim(),
        messageId: String(contactMessage._id),
      });
      console.log(
        "✅ Admin notification email sent for contact message:",
        contactMessage._id,
      );
    } catch (emailError) {
      console.error("❌ Failed to send admin notification email:", emailError);
      // Don't fail the request if email fails
    }

    return NextResponse.json({
      success: true,
      message:
        "Your message has been sent successfully. We'll get back to you soon!",
      id: contactMessage._id,
    });
  } catch (error) {
    console.error("❌ Error creating contact message:", error);
    return NextResponse.json(
      { error: "Failed to send message. Please try again." },
      { status: 500 },
    );
  }
}
