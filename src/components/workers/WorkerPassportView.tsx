"use client";

import React, { useState } from "react";
import { useLocale } from "next-intl";
import { Flag, Lock, PhoneCall, ShieldCheck, Star, Volume2 } from "lucide-react";
import { TradeIcon } from "@/components/icons/TradeIcons";
import { PortfolioManager } from "@/components/portfolio/PortfolioManager";
import { Badge, Button, Card, NativeDialog } from "@/components/ui/Primitives";
import { IdCardExporter } from "@/components/workers/IdCardExporter";
import { formatDateLocalized, formatInr } from "@/lib/format";
import { speakText } from "@/lib/web/capabilities";
import { secureFetch } from "@/lib/web/secure-fetch";
import type { LocaleCode, WorkerProfile } from "@/lib/types";

export function WorkerPassportView({
  worker,
  phoneUnlocked,
  maskedPhone,
  editable = false,
}: {
  worker: WorkerProfile;
  phoneUnlocked: boolean;
  maskedPhone: string;
  editable?: boolean;
}) {
  const locale = useLocale() as LocaleCode;
  const [liveTrust, setLiveTrust] = useState(worker.trustScore);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportCat, setReportCat] = useState("wage_dispute");
  const [reportDetails, setReportDetails] = useState("");
  const [reportSent, setReportSent] = useState(false);

  const readPassportAloud = () => {
    const summary =
      locale === "hi"
        ? `${worker.displayName}, ${worker.area} ${worker.city} से ${worker.primaryTrade}। ${worker.yearsExperience} साल अनुभव। ट्रस्ट स्कोर ${liveTrust}। दैनिक दर ₹${worker.dailyRateInr}।`
        : locale === "mr"
          ? `${worker.displayName}, ${worker.area} ${worker.city} येथील ${worker.primaryTrade}. ${worker.yearsExperience} वर्षे अनुभव. ट्रस्ट स्कोर ${liveTrust}. दैनिक दर ₹${worker.dailyRateInr}.`
          : `${worker.displayName}, ${worker.primaryTrade} in ${worker.area}, ${worker.city} with ${worker.yearsExperience} years experience and Trust Score ${liveTrust} out of 100.`;
    speakText(summary, locale);
  };

  const submitSafetyReport = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await secureFetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetType: "worker",
        targetId: worker.id,
        category: reportCat,
        details: reportDetails,
      }),
    });
    if (res.ok) {
      setReportSent(true);
      setReportDetails("");
    }
  };

  return (
    <div className="space-y-6">
      <Card className="border-2 border-[var(--ks-teal)]/35">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-[var(--ks-saffron-soft)] text-[var(--ks-saffron-strong)]">
              <TradeIcon trade={worker.primaryTrade} size={34} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="ks-verified-ribbon">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {worker.kycVerified ? "eKYC Verified (Simulated)" : "Phone Verified"}
                </span>
                <Badge tone="neutral">{worker.workerCode}</Badge>
                {worker.voiceCreated && <Badge tone="saffron">Voice-Onboarded</Badge>}
              </div>

              <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">{worker.displayName}</h1>
              <p className="text-sm font-semibold capitalize text-[var(--ks-text-secondary)]">
                {worker.primaryTrade} · {worker.area}, {worker.city} · {worker.yearsExperience} yrs
                experience
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="outline" onClick={readPassportAloud}>
              <Volume2 className="h-4 w-4" aria-hidden="true" />
              Read Aloud
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setReportOpen(true)}>
              <Flag className="h-4 w-4" aria-hidden="true" />
              Report
            </Button>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed">{worker.bio}</p>

        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-[var(--ks-bg-subtle)] p-3">
            <span className="block text-xs text-[var(--ks-text-secondary)]">Daily Rate</span>
            <strong className="text-lg font-extrabold">
              {formatInr(worker.dailyRateInr, locale)}/day
            </strong>
          </div>
          <div className="rounded-xl bg-[var(--ks-bg-subtle)] p-3">
            <span className="block text-xs text-[var(--ks-text-secondary)]">Confirmed Jobs</span>
            <strong className="text-lg font-extrabold">{worker.completedJobsCount}</strong>
          </div>
          <div className="rounded-xl bg-[var(--ks-bg-subtle)] p-3">
            <span className="block text-xs text-[var(--ks-text-secondary)]">Verified Rating</span>
            <strong className="flex items-center gap-1 text-lg font-extrabold">
              <Star className="h-4 w-4 fill-amber-400 text-amber-500" aria-hidden="true" />
              {worker.avgRating.toFixed(1)} ({worker.totalReviews})
            </strong>
          </div>
          <div className="rounded-xl bg-[var(--ks-bg-subtle)] p-3">
            <span className="block text-xs text-[var(--ks-text-secondary)]">Contact Privacy</span>
            <strong className="flex items-center gap-1.5 text-sm font-extrabold">
              {phoneUnlocked ? (
                <>
                  <PhoneCall className="h-4 w-4 text-[var(--ks-teal)]" aria-hidden="true" />
                  {maskedPhone}
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4 text-[var(--ks-saffron)]" aria-hidden="true" />
                  {maskedPhone}
                </>
              )}
            </strong>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {worker.skills.map((skill) => (
            <Badge key={skill} tone="teal">
              {skill}
            </Badge>
          ))}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <ks-trust-meter
          score={String(liveTrust)}
          label="Transparent Trust Score"
          breakdown={JSON.stringify(worker.trustBreakdown.components)}
        />
        <IdCardExporter worker={{ ...worker, trustScore: liveTrust }} />
      </div>

      <PortfolioManager
        workerId={worker.id}
        tradeHint={worker.primaryTrade}
        initialItems={worker.portfolio}
        editable={editable}
        onTrustUpdated={(s) => setLiveTrust(s)}
      />

      <section aria-labelledby="reviews-heading" className="space-y-3">
        <h2 id="reviews-heading" className="text-xl font-extrabold">
          Confirmed-Job Reviews ({worker.reviews.length})
        </h2>
        <p className="text-xs text-[var(--ks-text-secondary)]">
          Reviews are cryptographically & SQL-trigger locked to completed, customer-confirmed jobs
          only.
        </p>
        {worker.reviews.length === 0 ? (
          <Card>
            <p className="text-sm text-[var(--ks-text-secondary)]">
              No confirmed job reviews posted yet.
            </p>
          </Card>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {worker.reviews.map((rev) => (
              <Card key={rev.id}>
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-sm">{rev.customerName}</strong>
                  <Badge tone="saffron">{rev.rating} ★</Badge>
                </div>
                <p className="mt-2 text-sm">{rev.comment}</p>
                <div className="mt-2 flex items-center justify-between text-xs text-[var(--ks-text-secondary)]">
                  <span>{rev.tags.join(" · ")}</span>
                  <time dateTime={rev.createdAt}>{formatDateLocalized(rev.createdAt, locale)}</time>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <NativeDialog
        open={reportOpen}
        onClose={() => {
          setReportOpen(false);
          setReportSent(false);
        }}
        title="Safety, Wage & Fraud Report"
      >
        {reportSent ? (
          <p className="rounded-xl bg-emerald-50 p-4 text-sm font-bold text-emerald-900">
            Report logged safely. KAAM-SETU grievance team reviews wage and safety flags within 24
            hours.
          </p>
        ) : (
          <form onSubmit={submitSafetyReport} className="space-y-3 text-sm">
            <label className="block font-bold">
              Category
              <select
                value={reportCat}
                onChange={(e) => setReportCat(e.target.value)}
                className="ks-touch-target mt-1 w-full rounded-xl border border-[var(--ks-border)] px-3"
              >
                <option value="wage_dispute">Unpaid / Wage Dispute</option>
                <option value="safety_concern">Site Safety Concern</option>
                <option value="fake_profile">Suspected Fake Portfolio</option>
                <option value="harassment">Harassment</option>
              </select>
            </label>
            <label className="block font-bold">
              Details
              <textarea
                required
                minLength={5}
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--ks-border)] p-3"
              />
            </label>
            <p className="rounded-xl bg-[var(--ks-bg-subtle)] p-2.5 text-xs">
              Payment Dispute Guidance: Always confirm the Dispute-Safe Terms Summary before
              starting and request daily UPI confirmation.
            </p>
            <Button type="submit" className="w-full">
              Submit Safety Report
            </Button>
          </form>
        )}
      </NativeDialog>
    </div>
  );
}
