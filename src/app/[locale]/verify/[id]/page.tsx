import { notFound } from "next/navigation";
import { VerifyPassportClient } from "@/components/verify/VerifyPassportClient";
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

  return (
    <VerifyPassportClient
      worker={worker}
      token={token}
      serverValid={serverValid}
      staleCredential={staleCredential}
      serverError={serverError}
    />
  );
}
