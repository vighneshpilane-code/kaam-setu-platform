import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { z } from "zod";
import { requireSession } from "@/lib/auth/session";
import { signWorkerCredential } from "@/lib/credential/ed25519";
import { demoStore } from "@/lib/demo/store";
import { verifyCsrfRequest } from "@/lib/security/csrf";
import { checkRateLimit } from "@/lib/security/rate-limit";

const signSchema = z.object({
  workerId: z.string().min(3),
});

export async function POST(request: Request) {
  const csrf = verifyCsrfRequest(request);
  if (!csrf.ok) {
    return NextResponse.json({ error: csrf.reason || "Invalid CSRF token" }, { status: 403 });
  }
  const auth = await requireSession();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const rl = checkRateLimit(`sign:${auth.session.userId}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many credential signing requests." }, { status: 429 });
  }

  try {
    const { workerId } = signSchema.parse(await request.json());
    const worker = demoStore.getWorkerByIdOrCode(workerId);
    if (!worker) return NextResponse.json({ error: "Worker not found" }, { status: 404 });

    const token = await signWorkerCredential(worker);
    worker.credentialJws = token;
    worker.credentialIssuedAt = new Date().toISOString();

    const configuredBase = process.env.NEXT_PUBLIC_APP_URL;
    const reqOrigin = new URL(request.url).origin;
    const baseUrl =
      configuredBase && !configuredBase.includes("localhost")
        ? configuredBase.replace(/\/$/, "")
        : reqOrigin;
    const verifyUrl = `${baseUrl}/verify/${worker.workerCode}?t=${encodeURIComponent(token)}`;
    const qrSvg = await QRCode.toString(verifyUrl, {
      type: "svg",
      margin: 1,
      width: 180,
      color: { dark: "#14212B", light: "#FFFFFF" },
    });

    return NextResponse.json({
      ok: true,
      token,
      verifyUrl,
      qrSvg,
      workerCode: worker.workerCode,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Credential signing failed" },
      { status: 400 }
    );
  }
}
