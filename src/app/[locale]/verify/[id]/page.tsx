import { notFound, redirect } from "next/navigation";
import { VerifyPassportClient } from "@/components/verify/VerifyPassportClient";
import { getActiveSession } from "@/lib/auth/session";
import { verifyWorkerCredential } from "@/lib/credential/ed25519";
import { demoStore } from "@/lib/demo/store";

export default async function VerifyPassportPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const { id } = await params;
  const { t: token } = await searchParams;
  const session = await getActiveSession();

  // Without a signed QR token, require login first before looking up worker details
  if (!session && !token) {
    redirect(`/auth?next=/verify/${encodeURIComponent(id)}`);
  }

  const worker = demoStore.getWorkerByIdOrCode(id);
  if (!worker) notFound();

  let serverValid = true;
  let staleCredential = false;
  let serverError: string | undefined;

  if (token) {
    const check = await verifyWorkerCredential(token, worker);
    serverValid = check.valid;
    staleCredential = Boolean(check.stale);
    serverError = check.error;
  }

  // When unauthenticated with a valid QR token, redact full PII & detailed portfolio/reviews
  const visibleWorker = session
    ? { ...worker, phoneE164: undefined, ekycLast4: null }
    : {
        ...worker,
        displayName: `Verified Holder (${worker.workerCode})`,
        area: "Hidden until sign-in",
        bio: "",
        skills: [],
        portfolio: [],
        reviews: [],
        phoneE164: undefined,
        ekycLast4: null,
      };

  return (
    <VerifyPassportClient
      worker={visibleWorker}
      token={token}
      serverValid={serverValid}
      staleCredential={staleCredential}
      serverError={serverError}
      isAuthenticated={Boolean(session)}
    />
  );
}
