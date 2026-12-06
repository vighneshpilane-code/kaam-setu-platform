import { NextResponse } from "next/server";
import {
  isDemoMode,
  isEmailDeliveryConfigured,
  isGeminiConfigured,
  isSupabaseConfigured,
} from "@/lib/env";

export async function GET() {
  return NextResponse.json({
    ok: true,
    app: "KAAM-SETU",
    demoMode: isDemoMode(),
    supabaseConfigured: isSupabaseConfigured(),
    geminiConfigured: isGeminiConfigured(),
    emailConfigured: isEmailDeliveryConfigured(),
    timestamp: new Date().toISOString(),
  });
}
