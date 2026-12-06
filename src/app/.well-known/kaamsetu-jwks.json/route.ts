import { NextResponse } from "next/server";
import { PUBLIC_CREDENTIAL_JWK } from "@/lib/credential/ed25519";

export async function GET() {
  return NextResponse.json({
    keys: [PUBLIC_CREDENTIAL_JWK],
  });
}
