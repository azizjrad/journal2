import jwt from "jsonwebtoken";
import { getJwtSecret } from "@/lib/config/env";

export interface AccessTokenPayload {
  userId: string;
  email: string;
  role: "admin" | "writer" | "user";
  tokenVersion?: number;
  iat?: number;
  exp?: number;
}

export function verifyAccessToken(
  token: string,
): AccessTokenPayload | null {
  try {
    return jwt.verify(token, getJwtSecret()) as AccessTokenPayload;
  } catch {
    return null;
  }
}
