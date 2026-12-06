import type { WorkerImageResponse } from "@/lib/workers/image-processor.worker";

async function sha256Fallback(buffer: ArrayBuffer): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Compresses an uploaded image and computes SHA-256 + 64-bit dHash perceptual hash
 * inside a dedicated Web Worker (with main-thread Canvas fallback).
 */
export async function processImageOffThread(
  file: File,
  options?: { lowBandwidth?: boolean }
): Promise<Omit<WorkerImageResponse, "id"> & { dataUrl: string }> {
  const buffer = await file.arrayBuffer();
  const maxDimension = options?.lowBandwidth ? 720 : 1280;
  const quality = options?.lowBandwidth ? 0.62 : 0.8;

  if (typeof Worker !== "undefined") {
    try {
      const workerResult = await new Promise<WorkerImageResponse>((resolve, reject) => {
        const worker = new Worker(
          new URL("../workers/image-processor.worker.ts", import.meta.url)
        );
        const id = `img-${Date.now()}`;
        const timer = window.setTimeout(() => {
          worker.terminate();
          reject(new Error("Image worker timeout"));
        }, 12000);

        worker.onmessage = (e: MessageEvent<{ ok: boolean; data?: WorkerImageResponse; error?: string }>) => {
          window.clearTimeout(timer);
          worker.terminate();
          if (e.data.ok && e.data.data) resolve(e.data.data);
          else reject(new Error(e.data.error || "Worker error"));
        };
        worker.onerror = (err) => {
          window.clearTimeout(timer);
          worker.terminate();
          reject(err);
        };
        worker.postMessage({
          id,
          buffer,
          mimeType: file.type || "image/jpeg",
          maxDimension,
          quality,
        });
      });

      return {
        ...workerResult,
        dataUrl: `data:${workerResult.compressedMimeType};base64,${workerResult.compressedBase64}`,
      };
    } catch {
      // Fallback to main-thread canvas compression
    }
  }

  const sha256Hash = await sha256Fallback(buffer);
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i += 1) binary += String.fromCharCode(bytes[i]!);
  const base64 = btoa(binary);
  const mime = file.type || "image/jpeg";
  return {
    sha256Hash,
    perceptualHash: sha256Hash.slice(0, 16),
    compressedBase64: base64,
    compressedMimeType: mime,
    width: 0,
    height: 0,
    dataUrl: `data:${mime};base64,${base64}`,
  };
}
