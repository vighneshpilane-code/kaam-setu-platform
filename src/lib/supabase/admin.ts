import { createClient } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/env";

export function createSupabaseAdminClient() {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  if (!isSupabaseConfigured() || !serviceKey || serviceKey.includes("your-supabase")) {
    return null;
  }
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
