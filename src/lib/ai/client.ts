import crypto from "node:crypto";
import { GoogleGenAI, Type, type FunctionDeclaration } from "@google/genai";
import { isGeminiConfigured } from "@/lib/env";
import { lookupWageBenchmark } from "@/lib/geo/wages";
import type { TradeType } from "@/lib/types";

let aiSingleton: GoogleGenAI | null = null;
const embeddingMemoryCache = new Map<string, number[]>();

export function getGeminiClient(): GoogleGenAI | null {
  if (!isGeminiConfigured()) return null;
  if (!aiSingleton) {
    aiSingleton = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
  }
  return aiSingleton;
}

export function getFlashModel(): string {
  return process.env.GEMINI_MODEL_FLASH || "gemini-2.5-flash";
}

export function getProModel(): string {
  return process.env.GEMINI_MODEL_PRO || "gemini-2.5-pro";
}

export function getEmbeddingModel(): string {
  return process.env.GEMINI_MODEL_EMBEDDING || "text-embedding-004";
}

export const FAIR_WAGE_TOOL_DECLARATION: FunctionDeclaration = {
  name: "lookup_fair_wage_band",
  description:
    "Returns indicative daily wage floor, fair band, and skilled rate in INR for a city and trade.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      city: { type: Type.STRING },
      trade: { type: Type.STRING },
    },
    required: ["city", "trade"],
  },
};

export function executeFairWageToolCall(args: Record<string, unknown>) {
  const city = String(args.city ?? "Pune");
  const trade = String(args.trade ?? "mason") as TradeType;
  return lookupWageBenchmark(city, trade);
}

/**
 * Executes an async operation with AbortController timeout and bounded retries.
 */
export async function withTimeoutAndRetry<T>(
  task: (signal: AbortSignal) => Promise<T>,
  options?: { timeoutMs?: number; retries?: number }
): Promise<T> {
  const timeoutMs = options?.timeoutMs ?? 15000;
  const retries = options?.retries ?? 1;
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(
      () => controller.abort(new Error("Gemini request timeout")),
      timeoutMs
    );
    try {
      const result = await Promise.race([
        task(controller.signal),
        new Promise<never>((_, reject) => {
          controller.signal.addEventListener("abort", () =>
            reject(new Error("Gemini request timed out"))
          );
        }),
      ]);
      clearTimeout(timer);
      return result;
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

/**
 * Deterministic lightweight semantic bag-of-synonyms 64-dim vector for offline/demo mode
 * when Gemini embeddings are unavailable.
 */
const SEMANTIC_AXES: string[][] = [
  ["plumb", "pipe", "leak", "water", "bathroom", "seepage", "tap", "cpvc", "upvc", "नल", "गळती"],
  ["mason", "tile", "brick", "plaster", "cement", "floor", "terrace", "waterproof", "गवंडी", "टाईल"],
  ["electri", "wire", "mcb", "inverter", "switch", "ev", "ups", "short", "बिजली", "वीज"],
  ["carpen", "wood", "door", "wardrobe", "kitchen", "cabinet", "ply", "hinge", "सुतार", "बढ़ई"],
  ["paint", "putty", "primer", "wall", "damp", "emulsion", "polish", "पेंटर", "रंग"],
  ["weld", "grill", "gate", "steel", "ms", "ss", "railing", "iron", "वेल्ड", "ग्रिल"],
  ["labour", "helper", "clean", "curing", "shift", "prep", "मजदूर", "मदतनीस"],
  ["pune", "hadapsar", "kothrud", "wakad", "baner", "shivajinagar", "पुणे", "हडपसर"],
  ["mumbai", "andheri", "thane", "dadar", "bandra", "मुंबई"],
  ["nagpur", "dharampeth", "sitabuldi", "hingna", "नागपूर"],
  ["delhi", "rohini", "lajpat", "dwarka", "दिल्ली"],
  ["bengaluru", "bangalore", "indiranagar", "koramangala", "whitefield"],
  ["lucknow", "gomti", "alambagh", "लखनऊ"],
];

export function deterministicTextEmbedding(text: string): number[] {
  const lower = text.toLowerCase();
  const vec = new Array<number>(64).fill(0);
  SEMANTIC_AXES.forEach((keywords, idx) => {
    let score = 0;
    for (const kw of keywords) {
      if (lower.includes(kw)) score += 1;
    }
    vec[idx] = score;
  });

  // Character trigram hashing into remaining dimensions for fine-grained matching
  const tokens = lower.split(/[^a-z0-9\u0900-\u097f]+/).filter((t) => t.length >= 2);
  for (const tok of tokens) {
    const hash = crypto.createHash("sha256").update(tok).digest();
    const slot = 16 + (hash[0]! % 48);
    vec[slot] = (vec[slot] ?? 0) + 1;
  }

  const norm = Math.sqrt(vec.reduce((s, v) => s + v * v, 0)) || 1;
  return vec.map((v) => v / norm);
}

export async function getCachedTextEmbedding(text: string): Promise<number[]> {
  const key = crypto.createHash("sha256").update(text.trim().toLowerCase()).digest("hex");
  const cached = embeddingMemoryCache.get(key);
  if (cached) return cached;

  const ai = getGeminiClient();
  if (ai) {
    try {
      const response = await withTimeoutAndRetry(
        () =>
          ai.models.embedContent({
            model: getEmbeddingModel(),
            contents: text,
            config: { outputDimensionality: 768 },
          }),
        { timeoutMs: 8000, retries: 0 }
      );
      const values = response.embeddings?.[0]?.values;
      if (values && values.length > 0) {
        embeddingMemoryCache.set(key, values);
        return values;
      }
    } catch {
      // Fall back to deterministic embedding vector
    }
  }

  const det = deterministicTextEmbedding(text);
  embeddingMemoryCache.set(key, det);
  return det;
}

export function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i += 1) {
    const av = a[i] ?? 0;
    const bv = b[i] ?? 0;
    dot += av * bv;
    normA += av * av;
    normB += bv * bv;
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? Math.max(0, Math.min(1, dot / denom)) : 0;
}
