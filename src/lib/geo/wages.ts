import type { CityWageBenchmark, TradeType } from "@/lib/types";

const SOURCE_NOTE =
  "Indicative city-wise wage benchmark (demo reference calibrated to regional skilled/semi-skilled bands; not statutory legal advice).";

type WageRow = [city: string, trade: TradeType, min: number, fair: number, skilled: number];

const WAGE_TABLE: WageRow[] = [
  ["Pune", "mason", 750, 950, 1250],
  ["Pune", "carpenter", 800, 1000, 1350],
  ["Pune", "electrician", 750, 950, 1300],
  ["Pune", "plumber", 750, 950, 1250],
  ["Pune", "painter", 650, 850, 1100],
  ["Pune", "welder", 800, 1050, 1400],
  ["Pune", "labourer", 550, 680, 820],
  ["Mumbai", "mason", 900, 1150, 1500],
  ["Mumbai", "carpenter", 950, 1200, 1550],
  ["Mumbai", "electrician", 900, 1150, 1500],
  ["Mumbai", "plumber", 880, 1100, 1450],
  ["Mumbai", "painter", 780, 980, 1300],
  ["Mumbai", "welder", 920, 1200, 1550],
  ["Mumbai", "labourer", 650, 800, 950],
  ["Nagpur", "mason", 650, 820, 1050],
  ["Nagpur", "carpenter", 680, 850, 1100],
  ["Nagpur", "electrician", 650, 850, 1100],
  ["Nagpur", "plumber", 650, 820, 1050],
  ["Nagpur", "painter", 580, 740, 950],
  ["Nagpur", "welder", 700, 900, 1180],
  ["Nagpur", "labourer", 480, 580, 700],
  ["Delhi", "mason", 850, 1050, 1400],
  ["Delhi", "carpenter", 880, 1100, 1450],
  ["Delhi", "electrician", 850, 1080, 1420],
  ["Delhi", "plumber", 820, 1050, 1380],
  ["Delhi", "painter", 720, 920, 1200],
  ["Delhi", "welder", 850, 1120, 1450],
  ["Delhi", "labourer", 620, 750, 900],
  ["Bengaluru", "mason", 850, 1080, 1400],
  ["Bengaluru", "carpenter", 900, 1150, 1500],
  ["Bengaluru", "electrician", 850, 1100, 1450],
  ["Bengaluru", "plumber", 850, 1080, 1400],
  ["Bengaluru", "painter", 740, 950, 1250],
  ["Bengaluru", "welder", 880, 1150, 1480],
  ["Bengaluru", "labourer", 600, 740, 880],
  ["Lucknow", "mason", 620, 780, 1000],
  ["Lucknow", "carpenter", 650, 820, 1050],
  ["Lucknow", "electrician", 620, 800, 1050],
  ["Lucknow", "plumber", 600, 780, 1000],
  ["Lucknow", "painter", 550, 700, 900],
  ["Lucknow", "welder", 650, 850, 1120],
  ["Lucknow", "labourer", 450, 550, 680],
];

export const CITY_WAGE_BENCHMARKS: CityWageBenchmark[] = WAGE_TABLE.map(
  ([city, trade, indicativeMinDailyInr, indicativeFairDailyInr, indicativeSkilledDailyInr]) => ({
    city,
    trade,
    indicativeMinDailyInr,
    indicativeFairDailyInr,
    indicativeSkilledDailyInr,
    sourceNote: SOURCE_NOTE,
  })
);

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
