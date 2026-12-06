import type { TradeType } from "@/lib/types";

interface IconProps {
  className?: string;
  size?: number;
}

export function TradeIcon({
  trade,
  size = 24,
  className = "",
}: {
  trade: TradeType | "all";
  size?: number;
  className?: string;
}) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true,
  };

  switch (trade) {
    case "mason":
      return (
        <svg {...common}>
          <rect x="3" y="4" width="8" height="5" rx="1" />
          <rect x="13" y="4" width="8" height="5" rx="1" />
          <rect x="3" y="11" width="12" height="5" rx="1" />
          <rect x="17" y="11" width="4" height="5" rx="1" />
          <rect x="3" y="18" width="18" height="3" rx="1" />
        </svg>
      );
    case "carpenter":
      return (
        <svg {...common}>
          <path d="M14 4l6 6-9 9-6-6 9-9z" />
          <path d="M5 19l3-3" />
          <path d="M9 9l6 6" />
        </svg>
      );
    case "electrician":
      return (
        <svg {...common}>
          <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" />
        </svg>
      );
    case "plumber":
      return (
        <svg {...common}>
          <path d="M7 4v5a3 3 0 0 0 3 3h4a3 3 0 0 1 3 3v5" />
          <path d="M4 4h6" />
          <path d="M14 20h6" />
          <circle cx="12" cy="12" r="1.5" />
        </svg>
      );
    case "painter":
      return (
        <svg {...common}>
          <rect x="3" y="4" width="14" height="6" rx="2" />
          <path d="M17 7h2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-7v7" />
        </svg>
      );
    case "welder":
      return (
        <svg {...common}>
          <path d="M5 19l9-9" />
          <path d="M14 6l4 4" />
          <path d="M17 3l1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2z" />
          <path d="M4 14l2 2" />
        </svg>
      );
    case "labourer":
      return (
        <svg {...common}>
          <path d="M4 14a8 8 0 0 1 16 0H4z" />
          <path d="M2 14h20" />
          <path d="M12 6v4" />
          <path d="M7 18h10" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M8 12l3 3 5-6" />
        </svg>
      );
  }
}

export function BrandBridgeIcon({ size = 32, className = "" }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="10" fill="url(#ksBrandGrad)" />
      <defs>
        <linearGradient
          id="ksBrandGrad"
          x1="0"
          y1="0"
          x2="40"
          y2="40"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#D95D00" />
          <stop offset="1" stopColor="#0D6E6E" />
        </linearGradient>
      </defs>
      <path d="M8 28c4-8 20-8 24 0" stroke="#FFFBF5" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M12 28v-7m8 7v-9m8 9v-7" stroke="#FFFBF5" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="20" cy="12" r="4.2" fill="#FFD166" />
      <path d="M18.2 12l1.2 1.2 2.4-2.4" stroke="#14212B" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
