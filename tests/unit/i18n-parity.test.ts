import { describe, expect, it } from "vitest";
import en from "@/i18n/messages/en.json";
import hi from "@/i18n/messages/hi.json";
import mr from "@/i18n/messages/mr.json";

function collectLeafEntries(
  obj: Record<string, unknown>,
  prefix = ""
): Array<{ key: string; value: unknown }> {
  const out: Array<{ key: string; value: unknown }> = [];
  for (const [k, v] of Object.entries(obj)) {
    const nextKey = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      out.push(...collectLeafEntries(v as Record<string, unknown>, nextKey));
    } else {
      out.push({ key: nextKey, value: v });
    }
  }
  return out;
}

function extractPlaceholders(text: string): string[] {
  const matches = text.match(/\{[a-zA-Z0-9_]+\}/g);
  return matches ? [...new Set(matches)].sort() : [];
}

describe("i18n Translation Parity (EN / HI / MR)", () => {
  const enEntries = collectLeafEntries(en);
  const hiEntries = collectLeafEntries(hi);
  const mrEntries = collectLeafEntries(mr);

  const enMap = new Map(enEntries.map((e) => [e.key, e.value]));
  const hiMap = new Map(hiEntries.map((e) => [e.key, e.value]));
  const mrMap = new Map(mrEntries.map((e) => [e.key, e.value]));

  it("contains zero missing or extra translation keys across en, hi, and mr", () => {
    const enKeys = [...enMap.keys()].sort();
    const hiKeys = [...hiMap.keys()].sort();
    const mrKeys = [...mrMap.keys()].sort();

    expect(hiKeys).toEqual(enKeys);
    expect(mrKeys).toEqual(enKeys);
  });

  it("ensures every translation is non-empty and preserves interpolation variables cleanly", () => {
    for (const [key, enVal] of enMap.entries()) {
      expect(typeof enVal).toBe("string");
      const enStr = String(enVal);
      const hiStr = String(hiMap.get(key) ?? "");
      const mrStr = String(mrMap.get(key) ?? "");

      expect(enStr.trim().length, `Empty EN key: ${key}`).toBeGreaterThan(0);
      expect(hiStr.trim().length, `Empty HI key: ${key}`).toBeGreaterThan(0);
      expect(mrStr.trim().length, `Empty MR key: ${key}`).toBeGreaterThan(0);

      const expectedVars = extractPlaceholders(enStr);
      expect(extractPlaceholders(hiStr), `HI placeholders mismatch on ${key}`).toEqual(
        expectedVars
      );
      expect(extractPlaceholders(mrStr), `MR placeholders mismatch on ${key}`).toEqual(
        expectedVars
      );
    }
  });
});
