import type { CityWageBenchmark, TradeType } from "@/lib/types";

const SOURCE_NOTE =
  "Indicative city-wise wage benchmark (demo reference calibrated to regional skilled/semi-skilled bands; not statutory legal advice).";

export const CITY_WAGE_BENCHMARKS: CityWageBenchmark[] = [
  {
    city: "Pune",
    trade: "mason",
    indicativeMinDailyInr: 750,
    indicativeFairDailyInr: 950,
    indicativeSkilledDailyInr: 1250,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Pune",
    trade: "carpenter",
    indicativeMinDailyInr: 800,
    indicativeFairDailyInr: 1000,
    indicativeSkilledDailyInr: 1350,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Pune",
    trade: "electrician",
    indicativeMinDailyInr: 750,
    indicativeFairDailyInr: 950,
    indicativeSkilledDailyInr: 1300,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Pune",
    trade: "plumber",
    indicativeMinDailyInr: 750,
    indicativeFairDailyInr: 950,
    indicativeSkilledDailyInr: 1250,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Pune",
    trade: "painter",
    indicativeMinDailyInr: 650,
    indicativeFairDailyInr: 850,
    indicativeSkilledDailyInr: 1100,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Pune",
    trade: "welder",
    indicativeMinDailyInr: 800,
    indicativeFairDailyInr: 1050,
    indicativeSkilledDailyInr: 1400,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Pune",
    trade: "labourer",
    indicativeMinDailyInr: 550,
    indicativeFairDailyInr: 680,
    indicativeSkilledDailyInr: 820,
    sourceNote: SOURCE_NOTE,
  },

  {
    city: "Mumbai",
    trade: "mason",
    indicativeMinDailyInr: 900,
    indicativeFairDailyInr: 1150,
    indicativeSkilledDailyInr: 1500,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Mumbai",
    trade: "carpenter",
    indicativeMinDailyInr: 950,
    indicativeFairDailyInr: 1200,
    indicativeSkilledDailyInr: 1550,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Mumbai",
    trade: "electrician",
    indicativeMinDailyInr: 900,
    indicativeFairDailyInr: 1150,
    indicativeSkilledDailyInr: 1500,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Mumbai",
    trade: "plumber",
    indicativeMinDailyInr: 880,
    indicativeFairDailyInr: 1100,
    indicativeSkilledDailyInr: 1450,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Mumbai",
    trade: "painter",
    indicativeMinDailyInr: 780,
    indicativeFairDailyInr: 980,
    indicativeSkilledDailyInr: 1300,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Mumbai",
    trade: "welder",
    indicativeMinDailyInr: 920,
    indicativeFairDailyInr: 1200,
    indicativeSkilledDailyInr: 1550,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Mumbai",
    trade: "labourer",
    indicativeMinDailyInr: 650,
    indicativeFairDailyInr: 800,
    indicativeSkilledDailyInr: 950,
    sourceNote: SOURCE_NOTE,
  },

  {
    city: "Nagpur",
    trade: "mason",
    indicativeMinDailyInr: 650,
    indicativeFairDailyInr: 820,
    indicativeSkilledDailyInr: 1050,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Nagpur",
    trade: "carpenter",
    indicativeMinDailyInr: 680,
    indicativeFairDailyInr: 850,
    indicativeSkilledDailyInr: 1100,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Nagpur",
    trade: "electrician",
    indicativeMinDailyInr: 650,
    indicativeFairDailyInr: 850,
    indicativeSkilledDailyInr: 1100,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Nagpur",
    trade: "plumber",
    indicativeMinDailyInr: 650,
    indicativeFairDailyInr: 820,
    indicativeSkilledDailyInr: 1050,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Nagpur",
    trade: "painter",
    indicativeMinDailyInr: 580,
    indicativeFairDailyInr: 740,
    indicativeSkilledDailyInr: 950,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Nagpur",
    trade: "welder",
    indicativeMinDailyInr: 700,
    indicativeFairDailyInr: 900,
    indicativeSkilledDailyInr: 1180,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Nagpur",
    trade: "labourer",
    indicativeMinDailyInr: 480,
    indicativeFairDailyInr: 580,
    indicativeSkilledDailyInr: 700,
    sourceNote: SOURCE_NOTE,
  },

  {
    city: "Delhi",
    trade: "mason",
    indicativeMinDailyInr: 850,
    indicativeFairDailyInr: 1050,
    indicativeSkilledDailyInr: 1400,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Delhi",
    trade: "carpenter",
    indicativeMinDailyInr: 880,
    indicativeFairDailyInr: 1100,
    indicativeSkilledDailyInr: 1450,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Delhi",
    trade: "electrician",
    indicativeMinDailyInr: 850,
    indicativeFairDailyInr: 1080,
    indicativeSkilledDailyInr: 1420,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Delhi",
    trade: "plumber",
    indicativeMinDailyInr: 820,
    indicativeFairDailyInr: 1050,
    indicativeSkilledDailyInr: 1380,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Delhi",
    trade: "painter",
    indicativeMinDailyInr: 720,
    indicativeFairDailyInr: 920,
    indicativeSkilledDailyInr: 1200,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Delhi",
    trade: "welder",
    indicativeMinDailyInr: 850,
    indicativeFairDailyInr: 1120,
    indicativeSkilledDailyInr: 1450,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Delhi",
    trade: "labourer",
    indicativeMinDailyInr: 620,
    indicativeFairDailyInr: 750,
    indicativeSkilledDailyInr: 900,
    sourceNote: SOURCE_NOTE,
  },

  {
    city: "Bengaluru",
    trade: "mason",
    indicativeMinDailyInr: 850,
    indicativeFairDailyInr: 1080,
    indicativeSkilledDailyInr: 1400,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Bengaluru",
    trade: "carpenter",
    indicativeMinDailyInr: 900,
    indicativeFairDailyInr: 1150,
    indicativeSkilledDailyInr: 1500,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Bengaluru",
    trade: "electrician",
    indicativeMinDailyInr: 850,
    indicativeFairDailyInr: 1100,
    indicativeSkilledDailyInr: 1450,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Bengaluru",
    trade: "plumber",
    indicativeMinDailyInr: 850,
    indicativeFairDailyInr: 1080,
    indicativeSkilledDailyInr: 1400,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Bengaluru",
    trade: "painter",
    indicativeMinDailyInr: 740,
    indicativeFairDailyInr: 950,
    indicativeSkilledDailyInr: 1250,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Bengaluru",
    trade: "welder",
    indicativeMinDailyInr: 880,
    indicativeFairDailyInr: 1150,
    indicativeSkilledDailyInr: 1480,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Bengaluru",
    trade: "labourer",
    indicativeMinDailyInr: 600,
    indicativeFairDailyInr: 740,
    indicativeSkilledDailyInr: 880,
    sourceNote: SOURCE_NOTE,
  },

  {
    city: "Lucknow",
    trade: "mason",
    indicativeMinDailyInr: 620,
    indicativeFairDailyInr: 780,
    indicativeSkilledDailyInr: 1000,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Lucknow",
    trade: "carpenter",
    indicativeMinDailyInr: 650,
    indicativeFairDailyInr: 820,
    indicativeSkilledDailyInr: 1050,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Lucknow",
    trade: "electrician",
    indicativeMinDailyInr: 620,
    indicativeFairDailyInr: 800,
    indicativeSkilledDailyInr: 1050,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Lucknow",
    trade: "plumber",
    indicativeMinDailyInr: 600,
    indicativeFairDailyInr: 780,
    indicativeSkilledDailyInr: 1000,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Lucknow",
    trade: "painter",
    indicativeMinDailyInr: 550,
    indicativeFairDailyInr: 700,
    indicativeSkilledDailyInr: 900,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Lucknow",
    trade: "welder",
    indicativeMinDailyInr: 650,
    indicativeFairDailyInr: 850,
    indicativeSkilledDailyInr: 1120,
    sourceNote: SOURCE_NOTE,
  },
  {
    city: "Lucknow",
    trade: "labourer",
    indicativeMinDailyInr: 450,
    indicativeFairDailyInr: 550,
    indicativeSkilledDailyInr: 680,
    sourceNote: SOURCE_NOTE,
  },
];

export interface FairWageEvaluation {
  isUnderpaid: boolean;
  severity: "fair" | "low" | "critical";
  offeredDailyInr: number;
  benchmark: CityWageBenchmark;
  recommendedMinTotalInr: number;
  recommendedFairTotalInr: number;
  message: string;
}

export function lookupWageBenchmark(city: string, trade: TradeType): CityWageBenchmark {
  const match = CITY_WAGE_BENCHMARKS.find(
    (b) => b.city.toLowerCase() === city.trim().toLowerCase() && b.trade === trade
  );
  if (match) return match;
  const fallbackTrade = CITY_WAGE_BENCHMARKS.find((b) => b.city === "Pune" && b.trade === trade);
  return (
    fallbackTrade ?? {
      city: city || "Pune",
      trade,
      indicativeMinDailyInr: 700,
      indicativeFairDailyInr: 900,
      indicativeSkilledDailyInr: 1200,
      sourceNote: SOURCE_NOTE,
    }
  );
}

/**
 * Evaluates a job budget against the indicative city-wise wage table.
 */
export function evaluateFairWage(params: {
  city: string;
  trade: TradeType;
  budgetMinInr: number;
  budgetMaxInr: number;
  durationDays: number;
}): FairWageEvaluation {
  const duration = Math.max(1, params.durationDays);
  const benchmark = lookupWageBenchmark(params.city, params.trade);
  const offeredDailyInr = Math.round(params.budgetMaxInr / duration);
  const recommendedMinTotalInr = benchmark.indicativeMinDailyInr * duration;
  const recommendedFairTotalInr = benchmark.indicativeFairDailyInr * duration;

  if (offeredDailyInr < benchmark.indicativeMinDailyInr * 0.85) {
    return {
      isUnderpaid: true,
      severity: "critical",
      offeredDailyInr,
      benchmark,
      recommendedMinTotalInr,
      recommendedFairTotalInr,
      message: `Budget (~₹${offeredDailyInr}/day) is significantly below the indicative ${benchmark.city} ${params.trade} minimum band (₹${benchmark.indicativeMinDailyInr}–₹${benchmark.indicativeFairDailyInr}/day). Raise total budget to at least ₹${recommendedMinTotalInr} for fair pay.`,
    };
  }

  if (offeredDailyInr < benchmark.indicativeMinDailyInr) {
    return {
      isUnderpaid: true,
      severity: "low",
      offeredDailyInr,
      benchmark,
      recommendedMinTotalInr,
      recommendedFairTotalInr,
      message: `Slightly below indicative ${benchmark.city} floor (₹${benchmark.indicativeMinDailyInr}/day). Fair market range for ${duration} day(s): ₹${recommendedMinTotalInr}–₹${recommendedFairTotalInr}.`,
    };
  }

  return {
    isUnderpaid: false,
    severity: "fair",
    offeredDailyInr,
    benchmark,
    recommendedMinTotalInr,
    recommendedFairTotalInr,
    message: `Fair wage verified (~₹${offeredDailyInr}/day matches indicative ${benchmark.city} ${params.trade} band of ₹${benchmark.indicativeMinDailyInr}–₹${benchmark.indicativeSkilledDailyInr}/day).`,
  };
}
