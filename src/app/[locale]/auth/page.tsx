import { AuthClient } from "@/components/auth/AuthClient";
import { getActiveSession } from "@/lib/auth/session";
import { isDemoMode } from "@/lib/env";

export default async function AuthPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; next?: string }>;
}) {
  const [session, sp] = await Promise.all([getActiveSession(), searchParams]);
  const initialRole = sp.role === "customer" ? "customer" : "worker";

  return (
    <AuthClient
      currentSession={session}
      initialRole={initialRole}
      nextPath={sp.next}
      demoMode={isDemoMode()}
    />
  );
}
