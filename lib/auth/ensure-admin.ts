import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db/connection";
import { User } from "@/lib/models/User";
import { verifyAccessToken } from "@/lib/auth/access-token";

export interface AuthenticatedUser {
  id: string;
  email: string;
  username: string;
  role: "admin" | "writer" | "user";
}

async function getAuthenticatedUser(
  request: NextRequest,
): Promise<AuthenticatedUser | null> {
  await dbConnect();
  const candidates = [
    request.cookies.get("admin-token")?.value,
    request.cookies.get("writer-token")?.value,
    request.cookies.get("auth-token")?.value,
  ].filter((token): token is string => Boolean(token));

  for (const token of candidates) {
    const payload = verifyAccessToken(token);
    if (!payload) continue;

    const user = await User.findById(payload.userId)
      .select("_id email username role is_active")
      .lean<{
        _id: { toString(): string };
        email: string;
        username: string;
        role: "admin" | "writer" | "user";
        is_active: boolean;
      }>();
    if (!user || !user.is_active) continue;

    return {
      id: user._id.toString(),
      email: user.email,
      username: user.username,
      role: user.role,
    };
  }

  return null;
}

export async function ensureAdminOrWriter(
  request: NextRequest,
): Promise<{
  isAdmin: boolean;
  isWriter: boolean;
  user?: AuthenticatedUser;
}> {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return { isAdmin: false, isWriter: false };
    if (user.role === "admin") {
      return { isAdmin: true, isWriter: false, user };
    }
    if (user.role === "writer") {
      return { isAdmin: false, isWriter: true, user };
    }
    return { isAdmin: false, isWriter: false };
  } catch (error) {
    console.error("Admin/Writer authentication error:", error);
    return { isAdmin: false, isWriter: false };
  }
}
// Ensures at least one admin exists in the database. Creates a default admin if none found.

export async function ensureAdminExists() {
  await dbConnect();
  const admin = await User.findOne({ role: "admin" });
  if (!admin) return null;
  // Return admin object without exposing email
  const { email, ...adminSafe } = admin.toObject ? admin.toObject() : admin;
  return adminSafe;
}

// Function to check if the current request is from an authenticated admin
export async function ensureAdmin(
  request: NextRequest,
): Promise<{ isAdmin: boolean; user?: AuthenticatedUser }> {
  try {
    const user = await getAuthenticatedUser(request);
    if (user?.role === "admin") {
      return { isAdmin: true, user };
    }
    return { isAdmin: false };
  } catch (error) {
    console.error("Admin authentication error:", error);
    return { isAdmin: false };
  }
}
