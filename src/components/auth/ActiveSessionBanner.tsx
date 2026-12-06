"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { KeyRound, LogOut } from "lucide-react";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import type { DemoSession } from "@/lib/types";

export function ActiveSessionBanner({
  session,
  loading,
  onOpenHub,
  onRegisterPasskey,
  onSignOut,
}: {
  session: DemoSession;
  loading: boolean;
  onOpenHub: () => void;
  onRegisterPasskey: () => void;
  onSignOut: () => void;
}) {
  const t = useTranslations("auth");

  return (
    <Card className="border-2 border-[var(--ks-teal)] bg-[var(--ks-teal-soft)]/50">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Badge tone="teal">
            {session.role.toUpperCase()} ({session.authMethod})
          </Badge>
          <p className="mt-1 font-extrabold">{session.displayName}</p>
          <p className="text-xs text-[var(--ks-text-secondary)]">
            {session.email || session.phoneE164}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={onOpenHub}>
            {t("openMyHub")}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={onRegisterPasskey}
          >
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            {t("passkeyBtn")}
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={onSignOut}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
            {t("signOut")}
          </Button>
        </div>
      </div>
    </Card>
  );
}
