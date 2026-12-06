import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { resolveSessionForPhone, setActiveSessionCookie } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/security/sanitize";

const passkeySchema = z.object({
  action: z.enum(["register", "login"]),
  phoneE164: z.string().trim().min(8),
  role: z.enum(["worker", "customer"]).default("worker"),
  credentialId: z.string().min(4),
});

export async function GET() {
  return NextResponse.json({
    challenge: crypto.randomBytes(24).toString("base64url"),
    rpName: "KAAM-SETU Work Passport",
  });
}

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  try {
    const body = passkeySchema.parse(await request.json());
    const session = resolveSessionForPhone({
      phoneE164: body.phoneE164,
      role: body.role,
      authMethod: "webauthn",
    });
    await setActiveSessionCookie(session);
    return NextResponse.json({
      ok: true,
      credentialId: body.credentialId,
      session,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "WebAuthn verification failed" },
      { status: 400 }
    );
  }
}
