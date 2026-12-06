import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { WorkerPassportView } from "@/components/workers/WorkerPassportView";
import { getActiveSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";
import { maskPhone } from "@/lib/security/sanitize";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const session = await getActiveSession();
  if (!session) {
    return {
      title: "Sign In Required — KAAM-SETU Work Passport",
      description: "Sign in with Mobile OTP to view verified KAAM-SETU worker passports.",
    };
  }
  const { id } = await params;
  const worker = demoStore.getWorkerByIdOrCode(id);
  if (!worker) return { title: "Worker Not Found" };

  return {
    title: `${worker.displayName} (${worker.workerCode})`,
    description: `Verified ${worker.primaryTrade} in ${worker.area}, ${worker.city}. Trust Score ${worker.trustScore}/100 across ${worker.completedJobsCount} confirmed jobs.`,
    openGraph: {
      title: `${worker.displayName} — KAAM-SETU Passport`,
      description: `Trust ${worker.trustScore}/100 · ${worker.primaryTrade} in ${worker.city}`,
      images: [`/api/og/worker/${worker.workerCode}`],
    },
  };
}

export default async function WorkerPassportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getActiveSession();
  if (!session) {
    redirect(`/auth?next=/workers/${encodeURIComponent(id)}`);
  }

  const worker = demoStore.getWorkerByIdOrCode(id);
  if (!worker) notFound();

  const phoneUnlocked = demoStore.canViewPhone(worker, session);
  const maskedPhone = phoneUnlocked ? worker.phoneE164 || "" : maskPhone(worker.phoneE164);
  const editable = session.userId === worker.profileId;

  const safeWorker = {
    ...worker,
    phoneE164: maskedPhone,
    ekycLast4: editable ? worker.ekycLast4 : null,
  };

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: safeWorker.displayName,
    identifier: safeWorker.workerCode,
    jobTitle: safeWorker.primaryTrade,
    address: {
      "@type": "PostalAddress",
      addressLocality: `${safeWorker.area}, ${safeWorker.city}`,
      addressCountry: "IN",
    },
    makesOffer: {
      "@type": "Service",
      serviceType: safeWorker.primaryTrade,
      areaServed: safeWorker.city,
    },
    aggregateRating:
      safeWorker.totalReviews > 0
        ? {
            "@type": "AggregateRating",
            ratingValue: safeWorker.avgRating,
            reviewCount: safeWorker.totalReviews,
            bestRating: 5,
            worstRating: 1,
          }
        : undefined,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <WorkerPassportView
        worker={safeWorker}
        phoneUnlocked={phoneUnlocked}
        maskedPhone={maskedPhone}
        editable={editable}
      />
    </>
  );
}
