import { NextResponse } from "next/server";
import { ensureCsrfCookie } from "@/lib/security/csrf";

export async function GET() {
  const csrfToken = await ensureCsrfCookie();
  return NextResponse.json({ csrfToken });
}
