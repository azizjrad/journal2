import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128),
});

export const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_.-]+$/, "Invalid username")
    .min(3)
    .max(30),
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(8).max(128),
  firstName: z.string().trim().max(100).optional(),
  lastName: z.string().trim().max(100).optional(),
  accountType: z.enum(["user", "writer"]).optional().default("user"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
});

export const contactSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().toLowerCase().email().max(254),
  subject: z.string().trim().min(1).max(200),
  message: z.string().trim().min(1).max(2000),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(32).max(128),
  newPassword: z.string().min(8).max(128),
});

export const reportSchema = z.object({
  article_id: z.string().trim().min(1).max(100),
  article_title: z.string().trim().min(1).max(300),
  report_type: z.enum([
    "spam",
    "inappropriate",
    "copyright",
    "misinformation",
    "other",
  ]),
  reason: z.string().trim().min(1).max(2000),
  reporter_email: z.string().trim().email().max(254).nullable().optional(),
  reporter_name: z.string().trim().max(100).nullable().optional(),
  priority: z.enum(["low", "medium", "high", "critical"]).optional().default("medium"),
});

export function validationErrorResponse(error: z.ZodError) {
  return NextResponse.json(
    {
      success: false,
      error: "Validation failed",
      fields: error.flatten().fieldErrors,
    },
    { status: 400 },
  );
}

export async function parseJson<T>(
  request: NextRequest,
  schema: z.ZodType<T>,
): Promise<
  | { success: true; data: T }
  | { success: false; response: NextResponse }
> {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return {
      success: false,
      response: NextResponse.json(
        { success: false, error: "Invalid JSON body" },
        { status: 400 },
      ),
    };
  }

  const result = schema.safeParse(body);
  if (!result.success) {
    return { success: false, response: validationErrorResponse(result.error) };
  }

  return { success: true, data: result.data };
}
