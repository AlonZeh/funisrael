import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE,
  isAdminConfigured,
  verifySessionToken
} from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Reports whether the current browser holds a valid admin session. */
export async function GET() {
  const token = cookies().get(ADMIN_COOKIE)?.value;
  return NextResponse.json(
    {
      authenticated: verifySessionToken(token),
      configured: isAdminConfigured()
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

/** Logs out by clearing the session cookie. */
export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0
  });
  return response;
}
