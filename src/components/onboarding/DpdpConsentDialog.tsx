"use client";

import React from "react";
import { Shield } from "lucide-react";
import { Button, NativeDialog } from "@/components/ui/Primitives";

export function DpdpConsentDialog({
  open,
  onClose,
  onAgree,
}: {
  open: boolean;
  onClose: () => void;
  onAgree: () => void;
}) {
  return (
    <NativeDialog open={open} onClose={onClose} title="DPDP Worker Data Ownership & Privacy">
      <div className="space-y-3 text-sm">
        <p className="flex items-center gap-2 font-bold text-[var(--ks-teal)]">
          <Shield className="h-5 w-5" aria-hidden="true" />
          You control your digital Work Passport.
        </p>
        <ul className="ks-checklist list-disc space-y-1.5 pl-5">
          <li>
            Your mobile number stays masked on public discovery & QR scans until you accept a hire.
          </li>
          <li>
            Simulated eKYC badge never stores raw Aadhaar numbers — only a demo verification token.
          </li>
          <li>You can export your portable Work Resume PDF and QR credential anytime.</li>
        </ul>
        <Button type="button" onClick={onAgree}>
          Agree & Continue
        </Button>
      </div>
    </NativeDialog>
  );
}
