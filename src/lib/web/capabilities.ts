import type { LocaleCode } from "@/lib/types";

export interface BrowserCapabilities {
  speechRecognition: boolean;
  speechSynthesis: boolean;
  mediaRecorder: boolean;
  geolocation: boolean;
  permissionsApi: boolean;
  webShare: boolean;
  clipboard: boolean;
  fullscreen: boolean;
  barcodeDetector: boolean;
  webAuthn: boolean;
  webCryptoEd25519: boolean;
  webWorker: boolean;
  networkInfo: boolean;
  lowBandwidthMode: boolean;
  webNfc: boolean;
  pushNotifications: boolean;
  viewTransitions: boolean;
  backgroundSync: boolean;
}

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
}

export function detectBrowserCapabilities(): BrowserCapabilities {
  if (typeof window === "undefined") {
    return {
      speechRecognition: false,
      speechSynthesis: false,
      mediaRecorder: false,
      geolocation: false,
      permissionsApi: false,
      webShare: false,
      clipboard: false,
      fullscreen: false,
      barcodeDetector: false,
      webAuthn: false,
      webCryptoEd25519: false,
      webWorker: false,
      networkInfo: false,
      lowBandwidthMode: false,
      webNfc: false,
      pushNotifications: false,
      viewTransitions: false,
      backgroundSync: false,
    };
  }

  const win = window as unknown as Record<string, unknown>;
  const nav = navigator as unknown as Record<string, unknown> & {
    connection?: NetworkInformationLike;
  };
  const conn = nav.connection;
  const lowBandwidthMode = Boolean(
    conn?.saveData || conn?.effectiveType === "2g" || conn?.effectiveType === "slow-2g"
  );

  return {
    speechRecognition: Boolean(win.SpeechRecognition || win.webkitSpeechRecognition),
    speechSynthesis: "speechSynthesis" in window,
    mediaRecorder: "MediaRecorder" in window && Boolean(navigator.mediaDevices?.getUserMedia),
    geolocation: "geolocation" in navigator,
    permissionsApi: "permissions" in navigator,
    webShare: "share" in navigator,
    clipboard: Boolean(navigator.clipboard?.writeText),
    fullscreen: Boolean(document.documentElement.requestFullscreen),
    barcodeDetector: "BarcodeDetector" in window,
    webAuthn: "PublicKeyCredential" in window && Boolean(navigator.credentials),
    webCryptoEd25519: Boolean(crypto?.subtle),
    webWorker: "Worker" in window,
    networkInfo: Boolean(conn),
    lowBandwidthMode,
    webNfc: "NDEFReader" in window,
    pushNotifications: "Notification" in window && "serviceWorker" in navigator,
    viewTransitions: "startViewTransition" in document,
    backgroundSync: "serviceWorker" in navigator && "SyncManager" in window,
  };
}

const SPEECH_LOCALE_MAP: Record<LocaleCode, string> = {
  hi: "hi-IN",
  mr: "mr-IN",
  en: "en-IN",
};

/**
 * Reads text aloud via Web SpeechSynthesis with graceful fallback.
 */
export function speakText(text: string, locale: LocaleCode = "hi"): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = SPEECH_LOCALE_MAP[locale] ?? "hi-IN";
    utter.rate = 0.96;
    const voices = window.speechSynthesis.getVoices();
    const matched = voices.find((v) =>
      v.lang.toLowerCase().startsWith(utter.lang.slice(0, 2).toLowerCase())
    );
    if (matched) utter.voice = matched;
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeaking(): void {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

/**
 * Shares a Work Passport URL via Web Share API, falling back to WhatsApp deep-link or clipboard.
 */
export async function shareWorkPassport(params: {
  title: string;
  text: string;
  url: string;
}): Promise<"native_share" | "whatsapp" | "clipboard"> {
  if (typeof navigator !== "undefined" && "share" in navigator) {
    try {
      await navigator.share(params);
      return "native_share";
    } catch {
      // User cancelled or browser blocked; fall through to WhatsApp/Clipboard
    }
  }
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(`${params.text} ${params.url}`);
    } catch {
      // ignore clipboard denial
    }
  }
  const waUrl = `https://wa.me/?text=${encodeURIComponent(`${params.text}\n${params.url}`)}`;
  if (typeof window !== "undefined") {
    window.open(waUrl, "_blank", "noopener,noreferrer");
    return "whatsapp";
  }
  return "clipboard";
}

/**
 * Queries current Geolocation using Permissions API first when supported.
 */
export async function requestCurrentLocation(): Promise<{
  lat: number;
  lng: number;
  permissionState: PermissionState | "unsupported";
} | null> {
  if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
    return null;
  }
  let permissionState: PermissionState | "unsupported" = "unsupported";
  if ("permissions" in navigator) {
    try {
      const status = await navigator.permissions.query({ name: "geolocation" });
      permissionState = status.state;
      if (status.state === "denied") return null;
    } catch {
      permissionState = "unsupported";
    }
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          permissionState,
        }),
      () => resolve(null),
      { enableHighAccuracy: false, timeout: 6000, maximumAge: 300_000 }
    );
  });
}

/**
 * Progressive enhancement: writes Work Passport URL to an NFC tag on Chrome Android.
 */
export async function writePassportToNfcTag(url: string): Promise<{ ok: boolean; reason: string }> {
  if (typeof window === "undefined" || !("NDEFReader" in window)) {
    return {
      ok: false,
      reason: "Web NFC is supported only on Chrome Android; use QR card instead.",
    };
  }
  try {
    const NDEFReaderCtor = (
      window as unknown as {
        NDEFReader: new () => { write: (msg: unknown) => Promise<void> };
      }
    ).NDEFReader;
    const ndef = new NDEFReaderCtor();
    await ndef.write({ records: [{ recordType: "url", data: url }] });
    return { ok: true, reason: "NFC tag written with signed KAAM-SETU URL." };
  } catch (err) {
    return {
      ok: false,
      reason: err instanceof Error ? err.message : "NFC write cancelled or unavailable.",
    };
  }
}

export function runWithViewTransition(fn: () => void): void {
  if (typeof document !== "undefined" && "startViewTransition" in document) {
    const doc = document as Document & { startViewTransition: (cb: () => void) => void };
    doc.startViewTransition(fn);
    return;
  }
  fn();
}
