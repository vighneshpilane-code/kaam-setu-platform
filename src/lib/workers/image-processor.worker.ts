/// <reference lib="webworker" />

export interface WorkerImageRequest {
  id: string;
  buffer: ArrayBuffer;
  mimeType: string;
  maxDimension: number;
  quality: number;
}

export interface WorkerImageResponse {
  id: string;
  sha256Hash: string;
  perceptualHash: string;
  compressedBase64: string;
  compressedMimeType: string;
  width: number;
  height: number;
}

function toHex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Computes an 8x8 gradient difference hash (dHash) off the main thread
 * using OffscreenCanvas when available.
 */
async function computeDHashAndCompress(req: WorkerImageRequest): Promise<WorkerImageResponse> {
  const shaBuffer = await crypto.subtle.digest("SHA-256", req.buffer);
  const sha256Hash = toHex(shaBuffer);

  const blob = new Blob([req.buffer], { type: req.mimeType });
  if (typeof OffscreenCanvas === "undefined" || typeof createImageBitmap === "undefined") {
    const bytes = new Uint8Array(req.buffer);
    let binary = "";
    for (let i = 0; i < bytes.byteLength; i += 1) binary += String.fromCharCode(bytes[i]!);
    return {
      id: req.id,
      sha256Hash,
      perceptualHash: sha256Hash.slice(0, 16),
      compressedBase64: btoa(binary),
      compressedMimeType: req.mimeType,
      width: 0,
      height: 0,
    };
  }

  const bitmap = await createImageBitmap(blob);
  const scale = Math.min(1, req.maxDimension / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const outCanvas = new OffscreenCanvas(width, height);
  const outCtx = outCanvas.getContext("2d");
  outCtx?.drawImage(bitmap, 0, 0, width, height);

  // 9x8 canvas for horizontal gradient dHash (64 bits)
  const hashCanvas = new OffscreenCanvas(9, 8);
  const hashCtx = hashCanvas.getContext("2d");
  let perceptualHash = sha256Hash.slice(0, 16);
  if (hashCtx) {
    hashCtx.drawImage(bitmap, 0, 0, 9, 8);
    const pixels = hashCtx.getImageData(0, 0, 9, 8).data;
    let bits = "";
    for (let y = 0; y < 8; y += 1) {
      for (let x = 0; x < 8; x += 1) {
        const idxL = (y * 9 + x) * 4;
        const idxR = (y * 9 + x + 1) * 4;
        const lumL = 0.299 * pixels[idxL]! + 0.587 * pixels[idxL + 1]! + 0.114 * pixels[idxL + 2]!;
        const lumR = 0.299 * pixels[idxR]! + 0.587 * pixels[idxR + 1]! + 0.114 * pixels[idxR + 2]!;
        bits += lumL > lumR ? "1" : "0";
      }
    }
    perceptualHash = BigInt(`0b${bits}`).toString(16).padStart(16, "0");
  }
  bitmap.close();

  const outBlob = await outCanvas.convertToBlob({ type: "image/webp", quality: req.quality });
  const outBuf = await outBlob.arrayBuffer();
  const outBytes = new Uint8Array(outBuf);
  let binary = "";
  for (let i = 0; i < outBytes.byteLength; i += 1) binary += String.fromCharCode(outBytes[i]!);

  return {
    id: req.id,
    sha256Hash,
    perceptualHash,
    compressedBase64: btoa(binary),
    compressedMimeType: outBlob.type || "image/webp",
    width,
    height,
  };
}

self.addEventListener("message", async (event: MessageEvent<WorkerImageRequest>) => {
  try {
    const res = await computeDHashAndCompress(event.data);
    self.postMessage({ ok: true, data: res });
  } catch (err) {
    self.postMessage({
      ok: false,
      id: event.data.id,
      error: err instanceof Error ? err.message : "Image worker failed",
    });
  }
});
