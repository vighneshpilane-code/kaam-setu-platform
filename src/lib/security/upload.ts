const MAX_UPLOAD_BYTES = 6 * 1024 * 1024; // 6 MB decoded

const ALLOWED_IMAGE_MIMES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);
const ALLOWED_MEDIA_MIMES = new Set([
  ...ALLOWED_IMAGE_MIMES,
  "video/mp4",
  "video/webm",
  "audio/webm",
  "audio/mp4",
  "audio/ogg",
]);

function startsWithBytes(buf: Buffer, prefix: number[], offset = 0): boolean {
  if (buf.length < offset + prefix.length) return false;
  return prefix.every((b, idx) => buf[offset + idx] === b);
}

/**
 * Verifies real binary magic bytes for uploaded base64 media to reject
 * disguised SVG/HTML XSS payloads or oversized buffers.
 */
export function validateMediaPayload(params: {
  base64: string;
  mimeType: string;
  kind?: "image" | "audio" | "media";
}): { ok: boolean; reason?: string; byteLength?: number } {
  const mime = params.mimeType.toLowerCase().split(";")[0]?.trim() || "";
  const allowedSet = params.kind === "image" ? ALLOWED_IMAGE_MIMES : ALLOWED_MEDIA_MIMES;
  if (!allowedSet.has(mime)) {
    return { ok: false, reason: `Unsupported media MIME type: ${mime || "unknown"}` };
  }

  const cleanB64 = params.base64.replace(/^data:[^;]+;base64,/, "").trim();
  const buf = Buffer.from(cleanB64, "base64");
  if (buf.length < 8) {
    return { ok: false, reason: "Media payload is too small or corrupt." };
  }
  if (buf.length > MAX_UPLOAD_BYTES) {
    return { ok: false, reason: "Media payload exceeds 6 MB security limit." };
  }

  // Reject XML/SVG/HTML text scripts masquerading as binary media
  const headText = buf.subarray(0, Math.min(256, buf.length)).toString("utf8").toLowerCase();
  if (
    headText.includes("<svg") ||
    headText.includes("<html") ||
    headText.includes("<script") ||
    headText.includes("<!doctype")
  ) {
    return { ok: false, reason: "Executable markup payload blocked in media upload." };
  }

  if (mime === "image/jpeg" && !startsWithBytes(buf, [0xff, 0xd8, 0xff])) {
    return { ok: false, reason: "Invalid JPEG binary header." };
  }
  if (mime === "image/png" && !startsWithBytes(buf, [0x89, 0x50, 0x4e, 0x47])) {
    return { ok: false, reason: "Invalid PNG binary header." };
  }
  if (
    mime === "image/webp" &&
    !(
      startsWithBytes(buf, [0x52, 0x49, 0x46, 0x46]) &&
      startsWithBytes(buf, [0x57, 0x45, 0x42, 0x50], 8)
    )
  ) {
    return { ok: false, reason: "Invalid WebP binary header." };
  }
  if (
    (mime === "video/webm" || mime === "audio/webm") &&
    !startsWithBytes(buf, [0x1a, 0x45, 0xdf, 0xa3])
  ) {
    return { ok: false, reason: "Invalid WebM binary header." };
  }
  if (
    (mime === "video/mp4" || mime === "audio/mp4" || mime === "image/avif") &&
    !headText.includes("ftyp")
  ) {
    return { ok: false, reason: "Invalid ISO BMFF container header." };
  }

  return { ok: true, byteLength: buf.length };
}

/**
 * Strips prompt-injection override directives and markup before passing untrusted
 * user text into Gemini prompts.
 */
export function sanitizeAiUntrustedText(input: string, maxLen = 900): string {
  return input
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(
      /(?:ignore\s+(?:all\s+)?previous\s+instructions|system\s*:|assistant\s*:|<\|im_start\|>|<\|im_end\|>|```)/gi,
      "[filtered]"
    )
    .trim()
    .slice(0, maxLen);
}
