import { AuthClient } from "@/components/auth/AuthClient";
import { getActiveSession } from "@/lib/auth/session";

export default async function AuthPage() {
  const session = await getActiveSession();
  return <AuthClient currentSession={session} />;
}
