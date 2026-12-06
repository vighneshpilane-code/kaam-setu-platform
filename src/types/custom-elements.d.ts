import type { DetailedHTMLProps, HTMLAttributes } from "react";

interface KsTrustMeterProps extends DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> {
  score?: string | number;
  label?: string;
  breakdown?: string;
}

interface KsBeforeAfterProps extends DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> {
  before?: string;
  after?: string;
  title?: string;
  position?: string | number;
}

interface KsQrCardProps extends DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> {
  "worker-code"?: string;
  "worker-name"?: string;
  trade?: string;
  city?: string;
  "trust-score"?: string | number;
  "verify-url"?: string;
  "qr-svg"?: string;
  verified?: string;
}

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "ks-trust-meter": KsTrustMeterProps;
      "ks-before-after": KsBeforeAfterProps;
      "ks-qr-card": KsQrCardProps;
    }
  }
}

export {};
