"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Mail, RotateCcw, Sparkles } from "lucide-react";
import { Badge, Button, Card } from "@/components/ui/Primitives";

export function JudgeQuickDemoCard({
  loading,
  onResetDemo,
  onQuickDemo,
  onPrefillEmail,
}: {
  loading: boolean;
  onResetDemo: () => void;
  onQuickDemo: (role: "worker" | "customer") => void;
  onPrefillEmail: () => void;
}) {
  const t = useTranslations("auth");

  return (
    <Card className="border-2 border-[var(--ks-saffron)]/40 bg-[var(--ks-saffron-soft)]/45">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Badge tone="saffron">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {t("judgeTitle")}
          </Badge>
          <p className="mt-1.5 text-xs font-medium text-[var(--ks-text-secondary)]">
            {t("judgeDesc")}
          </p>
        </div>
        <Button type="button" size="sm" variant="ghost" disabled={loading} onClick={onResetDemo}>
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          {t("resetDemoBtn")}
        </Button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant="primary"
          disabled={loading}
          onClick={() => onQuickDemo("worker")}
        >
          {t("judgeWorkerBtn")}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={loading}
          onClick={() => onQuickDemo("customer")}
        >
          {t("judgeCustomerBtn")}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={loading}
          onClick={onPrefillEmail}
        >
          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
          {t("judgeEmailDemoBtn")}
        </Button>
      </div>
    </Card>
  );
}
