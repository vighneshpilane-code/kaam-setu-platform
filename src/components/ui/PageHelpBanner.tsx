import React from "react";
import { Info } from "lucide-react";

export function PageHelpBanner({
  title,
  steps,
}: {
  title: string;
  steps: string[];
}) {
  return (
    <details className="rounded-2xl border border-[var(--ks-teal)]/35 bg-[var(--ks-teal-soft)]/50 px-4 py-3 text-sm">
      <summary className="flex cursor-pointer items-center gap-2 font-extrabold text-[var(--ks-teal-strong)]">
        <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{title}</span>
      </summary>
      <ol className="mt-2.5 list-decimal space-y-1 pl-5 text-xs text-[var(--ks-text-primary)]">
        {steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
    </details>
  );
}
