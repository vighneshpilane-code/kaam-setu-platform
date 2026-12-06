"use client";

import React, { useEffect, useRef, useState } from "react";
import { QrCode, Search } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { Button, Card } from "@/components/ui/Primitives";
import { detectBrowserCapabilities } from "@/lib/web/capabilities";

export function QrScanner() {
  const router = useRouter();
  const [scanning, setScanning] = useState(false);
  const [manualInput, setManualInput] = useState("KS-MH-PUN-000101");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [detectorMode, setDetectorMode] = useState<string>("Manual / Camera Ready");
  const videoRef = useRef<HTMLVideoElement>(null);
  const scannerCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      scannerCleanupRef.current?.();
    };
  }, []);

  const navigateFromScannedValue = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    if (trimmed.includes("/verify/")) {
      const idx = trimmed.indexOf("/verify/");
      router.push(trimmed.slice(idx));
      return;
    }
    router.push(`/verify/${encodeURIComponent(trimmed)}`);
  };

  const startScanner = async () => {
    setErrorMsg(null);
    setScanning(true);
    const caps = detectBrowserCapabilities();

    if (caps.barcodeDetector && navigator.mediaDevices?.getUserMedia) {
      try {
        setDetectorMode("Native BarcodeDetector API");
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        const BarcodeDetectorCtor = (
          window as unknown as {
            BarcodeDetector: new (opts: { formats: string[] }) => {
              detect: (img: HTMLVideoElement) => Promise<Array<{ rawValue: string }>>;
            };
          }
        ).BarcodeDetector;
        const detector = new BarcodeDetectorCtor({ formats: ["qr_code"] });
        let running = true;

        const loop = async () => {
          if (!running || !videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes[0]?.rawValue) {
              running = false;
              stream.getTracks().forEach((t) => t.stop());
              setScanning(false);
              navigateFromScannedValue(codes[0].rawValue);
              return;
            }
          } catch {
            // keep scanning
          }
          requestAnimationFrame(() => void loop());
        };
        void loop();

        scannerCleanupRef.current = () => {
          running = false;
          stream.getTracks().forEach((t) => t.stop());
        };
        return;
      } catch {
        // fall through to html5-qrcode
      }
    }

    try {
      setDetectorMode("html5-qrcode fallback");
      const { Html5Qrcode } = await import("html5-qrcode");
      const qr = new Html5Qrcode("ks-qr-reader");
      await qr.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          void qr.stop().catch(() => undefined);
          setScanning(false);
          navigateFromScannedValue(decodedText);
        },
        () => undefined
      );
      scannerCleanupRef.current = () => {
        void qr.stop().catch(() => undefined);
      };
    } catch {
      setErrorMsg(
        "Camera unavailable in this browser — enter Worker ID (e.g. KS-MH-PUN-000101) below."
      );
      setScanning(false);
    }
  };

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-extrabold">Scan Worker QR or Verify Worker ID</h2>
          <p className="text-xs text-[var(--ks-text-secondary)]">
            Engine: {detectorMode} · Instant Ed25519 signature check
          </p>
        </div>
        {!scanning ? (
          <Button type="button" size="sm" onClick={startScanner}>
            <QrCode className="h-4 w-4" aria-hidden="true" />
            Open QR Camera
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            variant="danger"
            onClick={() => {
              scannerCleanupRef.current?.();
              setScanning(false);
            }}
          >
            Stop Camera
          </Button>
        )}
      </div>

      {scanning && (
        <div className="space-y-2">
          <video
            ref={videoRef}
            playsInline
            muted
            aria-label="QR code camera scanner viewfinder"
            className="max-h-64 w-full rounded-xl bg-black"
          />
          <div id="ks-qr-reader" className="w-full" />
        </div>
      )}

      {errorMsg && (
        <p className="rounded-xl bg-amber-50 p-2.5 text-xs font-semibold text-amber-900">
          {errorMsg}
        </p>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          navigateFromScannedValue(manualInput);
        }}
        className="flex flex-wrap gap-2"
      >
        <input
          type="search"
          value={manualInput}
          onChange={(e) => setManualInput(e.target.value)}
          placeholder="Enter Worker ID (e.g. KS-MH-PUN-000101)"
          aria-label="Worker ID or verification URL"
          className="ks-touch-target flex-1 rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3 text-sm"
        />
        <Button type="submit" variant="secondary">
          <Search className="h-4 w-4" aria-hidden="true" />
          Verify Passport
        </Button>
      </form>
    </Card>
  );
}
