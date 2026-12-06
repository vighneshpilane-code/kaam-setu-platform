import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { z } from "zod";
import { signWorkerCredential } from "@/lib/credential/ed25519";
import { demoStore } from "@/lib/demo/store";

const signSchema = z.object({
  workerId: z.string().min(3),
});

export async function POST(request: Request) {
  try {
    const { workerId } = signSchema.parse(await request.json());
    const worker = demoStore.getWorkerByIdOrCode(workerId);
    if (!worker) return NextResponse.json({ error: "Worker not found" }, { status: 404 });

    const token = await signWorkerCredential(worker);
    worker.credentialJws = token;
    worker.credentialIssuedAt = new Date().toISOString();

    const origin =
      request.headers.get("origin") ||
      process.env.NEXT_PUBLIC_APP_URL ||
      "http://localhost:3000";
    const verifyUrl = `${origin}/verify/${worker.workerCode}?t=${encodeURIComponent(token)}`;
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
