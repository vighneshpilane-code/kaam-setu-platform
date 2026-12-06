import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WorkerPassportView } from "@/components/workers/WorkerPassportView";
import { getActiveSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";
import { maskPhone } from "@/lib/security/sanitize";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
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
  const worker = demoStore.getWorkerByIdOrCode(id);
  if (!worker) notFound();

  const session = await getActiveSession();
  const phoneUnlocked = demoStore.canViewPhone(worker, session);
  const maskedPhone = phoneUnlocked ? worker.phoneE164 || "" : maskPhone(worker.phoneE164);
  const editable = Boolean(session && session.userId === worker.profileId);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: worker.displayName,
    identifier: worker.workerCode,
    jobTitle: worker.primaryTrade,
    address: {
      "@type": "PostalAddress",
      addressLocality: `${worker.area}, ${worker.city}`,
      addressCountry: "IN",
    },
    makesOffer: {
      "@type": "Service",
      serviceType: worker.primaryTrade,
      areaServed: worker.city,
    },
    aggregateRating:
      worker.totalReviews > 0
        ? {
            "@type": "AggregateRating",
            ratingValue: worker.avgRating,
            reviewCount: worker.totalReviews,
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
        worker={worker}
        phoneUnlocked={phoneUnlocked}
        maskedPhone={maskedPhone}
        editable={editable}
      />
    </>
  );
}
