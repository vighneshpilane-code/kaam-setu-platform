"use client";

import React, { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CreditCard, FileText, Nfc, Printer, Share2 } from "lucide-react";
import { Button, Card } from "@/components/ui/Primitives";
import { shareWorkPassport, writePassportToNfcTag } from "@/lib/web/capabilities";
import { secureFetch } from "@/lib/web/secure-fetch";
import type { LocaleCode, WorkerProfile } from "@/lib/types";

export function IdCardExporter({ worker }: { worker: WorkerProfile }) {
  const t = useTranslations("passport");
  const tTrades = useTranslations("trades");
  const locale = useLocale() as LocaleCode;
  const [qrSvg, setQrSvg] = useState("");
  const [verifyUrl, setVerifyUrl] = useState(`/verify/${worker.workerCode}`);
  const [exporting, setExporting] = useState(false);
  const [nfcMsg, setNfcMsg] = useState<string | null>(null);
  const [resumeData, setResumeData] = useState<{
    headline: string;
    summaryParagraph: string;
    verifiedHighlights: string[];
    skillMatrix: string[];
    trustStatement: string;
  } | null>(null);

  const cr80Ref = useRef<HTMLDivElement>(null);
  const resumeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const res = await secureFetch("/api/credentials/sign", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ workerId: worker.id }),
        });
        const json = (await res.json()) as {
          ok?: boolean;
          verifyUrl?: string;
          qrSvg?: string;
        };
        if (active && json.ok) {
          if (json.verifyUrl) setVerifyUrl(json.verifyUrl);
          if (json.qrSvg) setQrSvg(json.qrSvg);
        }
      } catch {
        // offline fallback keeps local verify URL
      }
    })();
    return () => {
      active = false;
    };
  }, [worker.id, worker.trustScore, worker.kycVerified]);

  const exportCr80Pdf = async () => {
    if (!cr80Ref.current) return;
    setExporting(true);
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import("html2canvas"),
        import("jspdf"),
      ]);
      const canvas = await html2canvas(cr80Ref.current, { scale: 3, backgroundColor: "#ffffff" });
      const imgData = canvas.toDataURL("image/png");
      // Standard CR80 ID card: 85.6mm x 53.98mm
      const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: [85.6, 53.98] });
      pdf.addImage(imgData, "PNG", 0, 0, 85.6, 53.98);
      pdf.save(`${worker.workerCode}-id-card.pdf`);
    } finally {
      setExporting(false);
    }
  };

  const generateAndExportResume = async () => {
    setExporting(true);
    try {
      const res = await secureFetch("/api/ai/work-resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workerId: worker.id, locale }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        resume?: {
          headline: string;
          summaryParagraph: string;
          verifiedHighlights: string[];
          skillMatrix: string[];
          trustStatement: string;
        };
      };
      if (json.resume) {
        setResumeData(json.resume);
        await new Promise((r) => setTimeout(r, 200));
        if (resumeRef.current) {
          const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
            import("html2canvas"),
            import("jspdf"),
          ]);
          const canvas = await html2canvas(resumeRef.current, {
            scale: 2,
            backgroundColor: "#ffffff",
          });
          const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
          const width = 190;
          const height = (canvas.height * width) / canvas.width;
          pdf.addImage(canvas.toDataURL("image/png"), "PNG", 10, 10, width, height);
          pdf.save(`${worker.workerCode}-work-resume-${locale}.pdf`);
        }
      }
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      <ks-qr-card
        worker-code={worker.workerCode}
        worker-name={worker.displayName}
        trade={worker.primaryTrade}
        city={`${worker.area}, ${worker.city}`}
        trust-score={String(worker.trustScore)}
        verify-url={verifyUrl}
        qr-svg={qrSvg}
        verified={String(worker.kycVerified)}
      />

      <div className="ks-no-print flex flex-wrap gap-2.5">
        <Button type="button" size="sm" onClick={exportCr80Pdf} disabled={exporting}>
          <CreditCard className="h-4 w-4" aria-hidden="true" />
          {t("exportCr80")}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={generateAndExportResume}
          disabled={exporting}
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          {t("workResumePdf", { locale: locale.toUpperCase() })}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() =>
            void shareWorkPassport({
              title: `${worker.displayName} — KAAM-SETU Passport`,
              text: `Verify ${worker.displayName} (${worker.primaryTrade}, Trust ${worker.trustScore}/100) on KAAM-SETU:`,
              url: verifyUrl,
            })
          }
        >
          <Share2 className="h-4 w-4" aria-hidden="true" />
          {t("shareBtn")}
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => window.print()}>
          <Printer className="h-4 w-4" aria-hidden="true" />
          {t("printBtn")}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={async () => {
            const r = await writePassportToNfcTag(verifyUrl);
            setNfcMsg(r.reason);
          }}
        >
          <Nfc className="h-4 w-4" aria-hidden="true" />
          {t("nfcBtn")}
        </Button>
      </div>

      {nfcMsg && (
        <output className="block rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-subtle)] p-2.5 text-xs font-semibold">
          {nfcMsg}
        </output>
      )}

      {/* Printable CR80 ID Card Template (85.6mm x 53.98mm) */}
      <div
        ref={cr80Ref}
        className="ks-print-cr80 mx-auto grid w-full max-w-[360px] grid-cols-[1fr_auto] items-center gap-3 rounded-xl border-2 border-[#14212B] bg-white p-3.5 text-[#14212B] shadow-sm"
      >
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#D95D00]">
            {t("cr80Header")}
          </p>
          <p className="mt-0.5 text-base font-extrabold">{worker.displayName}</p>
          <p className="text-xs font-semibold capitalize text-[#0D6E6E]">
            {tTrades(worker.primaryTrade)} · {worker.area}, {worker.city}
          </p>
          <p className="mt-1.5 font-mono text-[11px] font-bold">{worker.workerCode}</p>
          <p className="mt-1 text-[11px] font-bold">
            {t("cr80Stats", {
              score: worker.trustScore,
              jobs: worker.completedJobsCount,
              kyc: worker.kycVerified ? t("ekycShort") : t("phoneVerified"),
            })}
          </p>
        </div>
        <div
          className="h-20 w-20 rounded-lg border border-slate-300 bg-white p-1"
          dangerouslySetInnerHTML={{ __html: qrSvg }}
        />
      </div>

      {resumeData && (
        <Card className="ks-print-a4 border-2 border-[var(--ks-teal)] bg-white text-[#14212B]">
          <div ref={resumeRef} className="space-y-3 p-2">
            <div className="border-b border-slate-300 pb-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#D95D00]">
                {t("resumeHeader", { locale: locale.toUpperCase() })}
              </p>
              <h3 className="text-xl font-extrabold">{resumeData.headline}</h3>
              <p className="mt-1 text-sm text-slate-700">{resumeData.summaryParagraph}</p>
            </div>
            <div>
              <h4 className="text-xs font-extrabold uppercase text-slate-500">
                {t("resumeHighlights")}
              </h4>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
                {resumeData.verifiedHighlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {resumeData.skillMatrix.map((s) => (
                <span
                  key={s}
                  className="rounded-full border border-slate-300 px-2.5 py-0.5 text-xs font-bold"
                >
                  {s}
                </span>
              ))}
            </div>
            <p className="rounded-lg bg-slate-100 p-2 text-xs font-bold text-[#0D6E6E]">
              {resumeData.trustStatement}
            </p>
          </div>
        </Card>
      )}
    </div>
  );
}
