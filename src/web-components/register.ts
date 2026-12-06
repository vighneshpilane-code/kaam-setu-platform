"use client";

import { useEffect } from "react";
import { defineKsBeforeAfter } from "./ks-before-after";
import { defineKsQrCard } from "./ks-qr-card";
import { defineKsTrustMeter } from "./ks-trust-meter";

export function registerKaamSetuWebComponents() {
  defineKsTrustMeter();
  defineKsBeforeAfter();
  defineKsQrCard();
}

export function WebComponentsRegistry() {
  useEffect(() => {
    registerKaamSetuWebComponents();
  }, []);

  return null;
}
