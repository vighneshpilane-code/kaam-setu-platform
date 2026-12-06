"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { CheckCircle2 } from "lucide-react";
import { Button, Card } from "@/components/ui/Primitives";
import { TRADES, type TradeType } from "@/lib/types";

interface WorkerPassportFormCardProps {
  sessionPhoneLocked: boolean;
  saving: boolean;
  displayName: string;
  setDisplayName: (value: string) => void;
  phoneE164: string;
  setPhoneE164: (value: string) => void;
  primaryTrade: TradeType;
  setPrimaryTrade: (value: TradeType) => void;
  skillsText: string;
  setSkillsText: (value: string) => void;
  city: string;
  setCity: (value: string) => void;
  area: string;
  setArea: (value: string) => void;
  yearsExperience: number;
  setYearsExperience: (value: number) => void;
  dailyRateInr: number;
  setDailyRateInr: (value: number) => void;
  bio: string;
  setBio: (value: string) => void;
  dpdpConsent: boolean;
  setDpdpConsent: (checked: boolean) => void;
  onOpenConsent: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function WorkerPassportFormCard(props: WorkerPassportFormCardProps) {
  const t = useTranslations("onboarding");

  return (
    <Card>
      <h2 className="text-lg font-extrabold">{t("manualFallback")}</h2>
      <form onSubmit={props.onSubmit} className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="onb-name" className="mb-1 block text-sm font-bold">
            Full Name *
          </label>
          <input
            id="onb-name"
            type="text"
            required
            minLength={2}
            autoComplete="name"
            value={props.displayName}
            onChange={(e) => props.setDisplayName(e.target.value)}
            placeholder="e.g. Suresh Yadav"
            className="ks-touch-target w-full rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3"
          />
        </div>

        <div>
          <label htmlFor="onb-phone" className="mb-1 block text-sm font-bold">
            Mobile Number (Hidden until hire) *
          </label>
          <input
            id="onb-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            readOnly={props.sessionPhoneLocked}
            pattern="^\+?[1-9][0-9]{7,14}$"
            value={props.phoneE164}
            onChange={(e) => props.setPhoneE164(e.target.value)}
            placeholder="+919822900099"
            className={`ks-touch-target w-full rounded-xl border border-[var(--ks-border)] px-3 ${
              props.sessionPhoneLocked
                ? "bg-[var(--ks-bg-subtle)] opacity-85"
                : "bg-[var(--ks-bg-card)]"
            }`}
          />
        </div>

        <div>
          <label htmlFor="onb-trade" className="mb-1 block text-sm font-bold">
            Primary Trade *
          </label>
          <select
            id="onb-trade"
            value={props.primaryTrade}
            onChange={(e) => props.setPrimaryTrade(e.target.value as TradeType)}
            className="ks-touch-target w-full rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3 capitalize"
          >
            {TRADES.map((tr) => (
              <option key={tr} value={tr}>
                {tr}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="onb-skills" className="mb-1 block text-sm font-bold">
            Skills (comma separated) *
          </label>
          <input
            id="onb-skills"
            type="text"
            required
            list="kaamsetu-skill-suggestions"
            value={props.skillsText}
            onChange={(e) => props.setSkillsText(e.target.value)}
            className="ks-touch-target w-full rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3"
          />
          <datalist id="kaamsetu-skill-suggestions">
            <option value="bathroom waterproofing, pipe fitting, concealed leakage" />
            <option value="tile laying, brickwork, plastering" />
            <option value="MCB panel, inverter wiring, earthing" />
            <option value="modular kitchen, wardrobe laminate, door framing" />
            <option value="interior emulsion, wall putty, damp proofing" />
            <option value="MS safety grill, arc welding, sliding gate" />
          </datalist>
        </div>

        <div>
          <label htmlFor="onb-city" className="mb-1 block text-sm font-bold">
            City *
          </label>
          <input
            id="onb-city"
            type="text"
            required
            list="kaamsetu-cities"
            value={props.city}
            onChange={(e) => props.setCity(e.target.value)}
            className="ks-touch-target w-full rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3"
          />
          <datalist id="kaamsetu-cities">
            <option value="Pune" />
            <option value="Mumbai" />
            <option value="Nagpur" />
            <option value="Delhi" />
            <option value="Bengaluru" />
            <option value="Lucknow" />
          </datalist>
        </div>

        <div>
          <label htmlFor="onb-area" className="mb-1 block text-sm font-bold">
            Locality / Area *
          </label>
          <input
            id="onb-area"
            type="text"
            required
            value={props.area}
            onChange={(e) => props.setArea(e.target.value)}
            className="ks-touch-target w-full rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3"
          />
        </div>

        <div>
          <label htmlFor="onb-exp" className="mb-1 block text-sm font-bold">
            Years Experience *
          </label>
          <input
            id="onb-exp"
            type="number"
            inputMode="numeric"
            min={0}
            max={60}
            required
            value={props.yearsExperience}
            onChange={(e) => props.setYearsExperience(Number(e.target.value))}
            className="ks-touch-target w-full rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3"
          />
        </div>

        <div>
          <label htmlFor="onb-rate" className="mb-1 block text-sm font-bold">
            Expected Daily Rate (₹) *
          </label>
          <input
            id="onb-rate"
            type="number"
            inputMode="numeric"
            min={250}
            max={10000}
            required
            value={props.dailyRateInr}
            onChange={(e) => props.setDailyRateInr(Number(e.target.value))}
            className="ks-touch-target w-full rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="onb-bio" className="mb-1 block text-sm font-bold">
            Work Summary
          </label>
          <textarea
            id="onb-bio"
            rows={2}
            value={props.bio}
            onChange={(e) => props.setBio(e.target.value)}
            className="w-full rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] p-3"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-subtle)] p-3 sm:col-span-2">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold">
            <input
              type="checkbox"
              checked={props.dpdpConsent}
              onChange={(e) => props.setDpdpConsent(e.target.checked)}
              className="h-5 w-5"
            />
            <span>
              DPDP Consent: I own my Work Passport and agree to hide my phone until a job hire is
              confirmed.
            </span>
          </label>
          <button
            type="button"
            onClick={props.onOpenConsent}
            className="text-xs font-bold text-[var(--ks-teal)] underline"
          >
            Read Consent Notice
          </button>
        </div>

        <div className="sm:col-span-2">
          <Button type="submit" size="lg" disabled={props.saving} className="w-full">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            {props.saving ? "Minting Signed Work Passport..." : t("confirmSave")}
          </Button>
        </div>
      </form>
    </Card>
  );
}
