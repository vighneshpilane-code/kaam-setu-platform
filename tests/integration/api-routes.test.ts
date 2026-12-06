import crypto from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { cookieJar, mockHeadersMap } = vi.hoisted(() => ({
  cookieJar: new Map<string, string>(),
  mockHeadersMap: new Map<string, string>([
    ["user-agent", "VitestIntegrationAgent/1.0"],
    ["host", "localhost:3000"],
  ]),
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      const value = cookieJar.get(name);
      return value !== undefined ? { name, value } : undefined;
    },
    set: (name: string, value: string) => {
      cookieJar.set(name, value);
    },
    delete: (name: string) => {
      cookieJar.delete(name);
    },
  }),
  headers: async () => ({
    get: (name: string) => mockHeadersMap.get(name.toLowerCase()) ?? null,
  }),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

import { createJobAction } from "@/actions/jobs";
import { saveWorkerProfileAction } from "@/actions/workers";
import { GET as getJwks } from "@/app/.well-known/kaamsetu-jwks.json/route";
import { POST as postDisputeAi } from "@/app/api/ai/dispute-summary/route";
import { POST as postJobHelperAi } from "@/app/api/ai/job-helper/route";
import { POST as postPhotoAi } from "@/app/api/ai/photo-portfolio/route";
import { POST as postVoiceAi } from "@/app/api/ai/voice-onboard/route";
import { POST as postWorkResumeAi } from "@/app/api/ai/work-resume/route";
import { GET as getAudit } from "@/app/api/audit/route";
import { GET as getCsrf } from "@/app/api/auth/csrf/route";
import { DELETE as deleteOtp, GET as getOtp, POST as postOtp } from "@/app/api/auth/otp/route";
import { GET as getWebAuthn, POST as postWebAuthn } from "@/app/api/auth/webauthn/route";
import { POST as postCredSign } from "@/app/api/credentials/sign/route";
import { POST as postCredVerify } from "@/app/api/credentials/verify/route";
import { POST as postDemoReset } from "@/app/api/demo/reset/route";
import { GET as getHealth } from "@/app/api/health/route";
import { GET as getImpact } from "@/app/api/impact/route";
import { POST as postJobTransition } from "@/app/api/jobs/[id]/transition/route";
import { POST as postJobApply } from "@/app/api/jobs/apply/route";
import { GET as getJobs, POST as postJobs } from "@/app/api/jobs/route";
import { GET as getWorkerOg } from "@/app/api/og/worker/[id]/route";
import { PATCH as patchPortfolio, POST as postPortfolio } from "@/app/api/portfolio/route";
import { POST as postPushSub } from "@/app/api/push/subscribe/route";
import { POST as postReports } from "@/app/api/reports/route";
import { POST as postReviews } from "@/app/api/reviews/route";
import { POST as postShareTarget } from "@/app/api/share-target/route";
import { POST as postEkyc } from "@/app/api/workers/ekyc/route";
import { POST as postMatch } from "@/app/api/workers/match/route";
import { GET as getWorkers, POST as postWorkers } from "@/app/api/workers/route";
import { demoStore } from "@/lib/demo/store";

function buildReq(
  url: string,
  options: {
    method?: string;
    body?: unknown;
    includeCsrf?: boolean;
    extraHeaders?: Record<string, string>;
  } = {}
): Request {
  const headers = new Headers({
    host: "localhost:3000",
    origin: "http://localhost:3000",
    "sec-fetch-site": "same-origin",
    "user-agent": mockHeadersMap.get("user-agent") ?? "VitestIntegrationAgent/1.0",
    ...(options.extraHeaders ?? {}),
  });

  if (cookieJar.size > 0) {
    const cookieStr = Array.from(cookieJar.entries())
      .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
      .join("; ");
    headers.set("cookie", cookieStr);
  }

  if (options.includeCsrf !== false && cookieJar.get("kaamsetu_csrf")) {
    headers.set("x-kaamsetu-csrf", cookieJar.get("kaamsetu_csrf")!);
  }

  if (options.body !== undefined) {
    headers.set("content-type", "application/json");
  }

  return new Request(url, {
    method: options.method ?? (options.body !== undefined ? "POST" : "GET"),
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
}

async function seedCsrfCookie(): Promise<string> {
  const res = await getCsrf();
  const data = (await res.json()) as { csrfToken: string };
  return data.csrfToken;
}

async function loginAsPhone(phoneE164: string, role: "worker" | "customer") {
  await seedCsrfCookie();
  await postOtp(
    buildReq("http://localhost:3000/api/auth/otp", {
      body: {
        action: "send",
        channel: "phone",
        phoneE164,
        role,
        dpdpConsent: true,
      },
    })
  );
  const verifyRes = await postOtp(
    buildReq("http://localhost:3000/api/auth/otp", {
      body: {
        action: "verify",
        channel: "phone",
        phoneE164,
        otp: "123456",
        role,
        dpdpConsent: true,
      },
    })
  );
  return verifyRes;
}

describe("All 27 API Route Handlers & Server Actions Integration Suite", () => {
  beforeEach(() => {
    cookieJar.clear();
    demoStore.resetDemoDatabase();
    vi.unstubAllEnvs();
    vi.stubEnv("GEMINI_API_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_DEMO_MODE", "true");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("serves public health, JWKS, CSRF, and redacted unauthenticated impact/OG endpoints", async () => {
    const healthRes = await getHealth();
    expect(healthRes.status).toBe(200);
    const healthJson = (await healthRes.json()) as { ok: boolean; demoMode: boolean };
    expect(healthJson.ok).toBe(true);
    expect(healthJson.demoMode).toBe(true);

    const jwksRes = await getJwks();
    expect(jwksRes.status).toBe(200);
    const jwksJson = (await jwksRes.json()) as { keys: Array<{ crv: string }> };
    expect(jwksJson.keys[0]?.crv).toBe("Ed25519");

    const csrfToken = await seedCsrfCookie();
    expect(csrfToken).toContain(".");

    const unauthImpact = await getImpact();
    const unauthImpactJson = (await unauthImpact.json()) as {
      authenticated: boolean;
      cityBreakdown?: unknown;
    };
    expect(unauthImpact.status).toBe(200);
    expect(unauthImpactJson.authenticated).toBe(false);
    expect(unauthImpactJson.cityBreakdown).toBeUndefined();

    const genericOg = await getWorkerOg(
      new Request("http://localhost:3000/api/og/worker/KS-MH-PUN-000101"),
      {
        params: Promise.resolve({ id: "KS-MH-PUN-000101" }),
      }
    );
    expect(genericOg.status).toBe(200);
    expect(genericOg.headers.get("content-type")).toContain("image/png");
  });

  it("enforces fail-closed 401/403 across protected routes when unauthenticated or missing CSRF", async () => {
    await seedCsrfCookie();

    expect((await getWorkers(buildReq("http://localhost:3000/api/workers"))).status).toBe(401);
    expect((await getJobs(buildReq("http://localhost:3000/api/jobs"))).status).toBe(401);
    expect((await getAudit()).status).toBe(401);
    expect(
      (await postJobs(buildReq("http://localhost:3000/api/jobs", { includeCsrf: false, body: {} })))
        .status
    ).toBe(403);
    expect(
      (await postWorkers(buildReq("http://localhost:3000/api/workers", { body: {} }))).status
    ).toBe(401);
    expect(
      (await postMatch(buildReq("http://localhost:3000/api/workers/match", { body: {} }))).status
    ).toBe(401);
    expect(
      (await postCredSign(buildReq("http://localhost:3000/api/credentials/sign", { body: {} })))
        .status
    ).toBe(401);
    expect(
      (await postVoiceAi(buildReq("http://localhost:3000/api/ai/voice-onboard", { body: {} })))
        .status
    ).toBe(401);
    expect(
      (await postJobHelperAi(buildReq("http://localhost:3000/api/ai/job-helper", { body: {} })))
        .status
    ).toBe(401);
    expect(
      (await postDisputeAi(buildReq("http://localhost:3000/api/ai/dispute-summary", { body: {} })))
        .status
    ).toBe(401);
    expect(
      (await postWorkResumeAi(buildReq("http://localhost:3000/api/ai/work-resume", { body: {} })))
        .status
    ).toBe(401);
    expect(
      (await postReports(buildReq("http://localhost:3000/api/reports", { body: {} }))).status
    ).toBe(401);
    expect(
      (await postPushSub(buildReq("http://localhost:3000/api/push/subscribe", { body: {} }))).status
    ).toBe(401);
  });

  it("handles Real-Time Email OTP flow, lockout, WebAuthn real ECDSA verification, and sign-out", async () => {
    await seedCsrfCookie();
    await expect((await getOtp()).json() as Promise<unknown>).resolves.toHaveProperty(
      "session",
      null
    );

    // Send Real-Time Email OTP
    const emailSend = await postOtp(
      buildReq("http://localhost:3000/api/auth/otp", {
        body: {
          action: "send",
          channel: "email",
          email: "worker.int@example.com",
          role: "worker",
          locale: "hi",
          dpdpConsent: true,
        },
      })
    );
    expect(emailSend.status).toBe(200);
    const sendJson = (await emailSend.json()) as {
      deliveredVia: string;
      demoInboxPreview?: { code: string };
    };
    expect(sendJson.deliveredVia).toBe("demo_inbox");
    const realCode = sendJson.demoInboxPreview!.code;

    // Resend immediately triggers 429 cooldown with Retry-After
    const cooldownRes = await postOtp(
      buildReq("http://localhost:3000/api/auth/otp", {
        body: {
          action: "send",
          channel: "email",
          email: "worker.int@example.com",
          role: "worker",
          dpdpConsent: true,
        },
      })
    );
    expect(cooldownRes.status).toBe(429);
    expect(cooldownRes.headers.get("retry-after")).toBeTruthy();

    // Verify valid Email OTP
    const verifyRes = await postOtp(
      buildReq("http://localhost:3000/api/auth/otp", {
        body: {
          action: "verify",
          channel: "email",
          email: "worker.int@example.com",
          otp: realCode,
          role: "worker",
          dpdpConsent: true,
        },
      })
    );
    expect(verifyRes.status).toBe(200);
    const verifyJson = (await verifyRes.json()) as {
      isNewWorker: boolean;
      session: { email: string };
    };
    expect(verifyJson.isNewWorker).toBe(true);
    expect(verifyJson.session.email).toBe("worker.int@example.com");

    // Register ECDSA P-256 WebAuthn passkey on authenticated session
    const ch1 = (await (await getWebAuthn()).json()) as { challenge: string };
    const { publicKey, privateKey } = crypto.generateKeyPairSync("ec", {
      namedCurve: "prime256v1",
    });
    const spkiB64 = publicKey.export({ format: "der", type: "spki" }).toString("base64url");

    const regRes = await postWebAuthn(
      buildReq("http://localhost:3000/api/auth/webauthn", {
        body: {
          action: "register",
          credentialId: "cred-ec-test-1234",
          publicKeySpkiB64: spkiB64,
          challenge: ch1.challenge,
        },
      })
    );
    expect(regRes.status).toBe(200);

    // Sign out revokes session
    const signOutRes = await deleteOtp(
      buildReq("http://localhost:3000/api/auth/otp", { method: "DELETE" })
    );
    expect(signOutRes.status).toBe(200);
    expect((await getAudit()).status).toBe(401);

    // Spoofed signature login is blocked 401
    const chBad = (await (await getWebAuthn()).json()) as { challenge: string };
    const spoofRes = await postWebAuthn(
      buildReq("http://localhost:3000/api/auth/webauthn", {
        body: {
          action: "login",
          credentialId: "unknown-cred-9999",
          challenge: chBad.challenge,
          clientDataJSONB64: Buffer.from(
            JSON.stringify({ type: "webauthn.get", challenge: chBad.challenge })
          ).toString("base64url"),
          authenticatorDataB64: Buffer.from("authdata-bytes-1234").toString("base64url"),
          signatureB64: Buffer.from("invalid-signature-bytes").toString("base64url"),
        },
      })
    );
    expect(spoofRes.status).toBe(401);

    // Valid cryptographic ECDSA WebAuthn login succeeds 200
    const ch2 = (await (await getWebAuthn()).json()) as { challenge: string };
    const clientDataBuf = Buffer.from(
      JSON.stringify({
        type: "webauthn.get",
        challenge: ch2.challenge,
        origin: "http://localhost:3000",
      }),
      "utf8"
    );
    const authDataBuf = Buffer.from("valid-authenticator-data-payload", "utf8");
    const clientHash = crypto.createHash("sha256").update(clientDataBuf).digest();
    const signatureBuf = crypto.sign(
      "sha256",
      Buffer.concat([authDataBuf, clientHash]),
      privateKey
    );

    const loginRes = await postWebAuthn(
      buildReq("http://localhost:3000/api/auth/webauthn", {
        body: {
          action: "login",
          credentialId: "cred-ec-test-1234",
          challenge: ch2.challenge,
          clientDataJSONB64: clientDataBuf.toString("base64url"),
          authenticatorDataB64: authDataBuf.toString("base64url"),
          signatureB64: signatureBuf.toString("base64url"),
        },
      })
    );
    expect(loginRes.status).toBe(200);
  });

  it("exercises Worker onboarding, eKYC, Portfolio XSS/reorder, AI endpoints, Credentials, OG card & Server Actions", async () => {
    await loginAsPhone("+919822990011", "worker");

    // 1. Voice AI + saveWorkerProfileAction + POST /api/workers + eKYC + Portfolio
    const voiceRes = await postVoiceAi(
      buildReq("http://localhost:3000/api/ai/voice-onboard", {
        body: { transcript: "My name is Vikas Joshi, electrician in Pune", locale: "en" },
      })
    );
    expect(voiceRes.status).toBe(200);

    const actionWorkerRes = await saveWorkerProfileAction({
      displayName: "Vikas Joshi",
      primaryTrade: "electrician",
      skills: ["MCB panel", "earthing"],
      yearsExperience: 6,
      city: "Pune",
      area: "Wakad",
      dailyRateInr: 1050,
      languages: ["en", "mr"],
      bio: "Licensed Pune wireman",
      voiceCreated: true,
    });
    expect(actionWorkerRes.ok).toBe(true);

    const workerPostRes = await postWorkers(
      buildReq("http://localhost:3000/api/workers", {
        body: {
          displayName: "Vikas Joshi",
          primaryTrade: "electrician",
          skills: ["MCB panel", "earthing"],
          yearsExperience: 6,
          city: "Pune",
          area: "Wakad",
          dailyRateInr: 1050,
          languages: ["en"],
          bio: "Updated bio",
          voiceCreated: true,
        },
      })
    );
    expect(workerPostRes.status).toBe(200);
    const { worker } = (await workerPostRes.json()) as {
      worker: { id: string; workerCode: string };
    };

    // GET /api/workers strips non-owner ekycLast4 + supports skill filters
    const listWorkers = await getWorkers(
      buildReq("http://localhost:3000/api/workers?trade=plumber&skills=waterproofing&skillMode=any")
    );
    expect(listWorkers.status).toBe(200);
    const listed = (await listWorkers.json()) as {
      workers: Array<{ ekycLast4?: string | null; email?: string }>;
    };
    expect(listed.workers.every((w) => w.ekycLast4 === null && w.email === undefined)).toBe(true);

    // Owner eKYC + IDOR check + 404 check
    expect(
      (
        await postEkyc(
          buildReq("http://localhost:3000/api/workers/ekyc", {
            body: { workerId: worker.id, last4Digits: "5678" },
          })
        )
      ).status
    ).toBe(200);
    expect(
      (
        await postEkyc(
          buildReq("http://localhost:3000/api/workers/ekyc", {
            body: { workerId: "30000000-0000-4000-8000-000000000001", last4Digits: "1111" },
          })
        )
      ).status
    ).toBe(403);
    expect(
      (
        await postEkyc(
          buildReq("http://localhost:3000/api/workers/ekyc", {
            body: { workerId: "nonexistent-999", last4Digits: "1111" },
          })
        )
      ).status
    ).toBe(404);

    // Photo AI + Portfolio XSS SVG block + Valid PNG Upload + Reorder
    const validPngB64 = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3,
    ]).toString("base64");
    const svgB64 = Buffer.from("<svg onload='alert(1)'></svg>").toString("base64");

    expect(
      (
        await postPhotoAi(
          buildReq("http://localhost:3000/api/ai/photo-portfolio", {
            body: {
              imageBase64: svgB64,
              mimeType: "image/png",
              sha256Hash: "sha-svg-111",
              perceptualHash: "phash-svg-111",
              locale: "en",
            },
          })
        )
      ).status
    ).toBe(400);

    const photoAiOk = await postPhotoAi(
      buildReq("http://localhost:3000/api/ai/photo-portfolio", {
        body: {
          imageBase64: validPngB64,
          mimeType: "image/png",
          captionHint: "MCB box setup",
          tradeHint: "electrician",
          sha256Hash: "sha-valid-111",
          perceptualHash: "phash-valid-111",
          exifGeoPresent: true,
          locale: "en",
        },
      })
    );
    expect(photoAiOk.status).toBe(200);

    expect(
      (
        await postPortfolio(
          buildReq("http://localhost:3000/api/portfolio", {
            body: {
              workerId: worker.id,
              title: "XSS SVG Upload",
              category: "electrician",
              description: "Malicious payload",
              skillsShown: ["wiring"],
              afterUrl: `data:image/png;base64,${svgB64}`,
              sha256Hash: "sha-xss-111",
              perceptualHash: "phash-xss-111",
            },
          })
        )
      ).status
    ).toBe(400);

    const portOk = await postPortfolio(
      buildReq("http://localhost:3000/api/portfolio", {
        body: {
          workerId: worker.id,
          title: "Verified Panel",
          category: "electrician",
          description: "Panel neat cabling",
          skillsShown: ["MCB wiring"],
          afterUrl: "/images/demo-work/electrical-after.svg",
          sha256Hash: "sha-panel-222",
          perceptualHash: "phash-panel-222",
          exifGeoPresent: true,
        },
      })
    );
    expect(portOk.status).toBe(200);
    const portData = (await portOk.json()) as { item: { id: string } };

    const reorderOk = await patchPortfolio(
      buildReq("http://localhost:3000/api/portfolio", {
        method: "PATCH",
        body: { workerId: worker.id, orderedIds: [portData.item.id] },
      })
    );
    expect(reorderOk.status).toBe(200);

    // Credentials Sign + Verify + Work Resume + Authenticated OG + Audit + Push + Report
    const signRes = await postCredSign(
      buildReq("http://localhost:3000/api/credentials/sign", {
        body: { workerId: worker.id },
      })
    );
    expect(signRes.status).toBe(200);
    const { token } = (await signRes.json()) as { token: string };

    const verifyOk = await postCredVerify(
      buildReq("http://localhost:3000/api/credentials/verify", {
        body: { token },
      })
    );
    expect(verifyOk.status).toBe(200);
    expect(((await verifyOk.json()) as { valid: boolean }).valid).toBe(true);

    expect(
      (
        await postCredVerify(
          buildReq("http://localhost:3000/api/credentials/verify", {
            body: { token: "invalid.token.data" },
          })
        )
      ).status
    ).toBe(400);

    expect(
      (
        await postWorkResumeAi(
          buildReq("http://localhost:3000/api/ai/work-resume", {
            body: { workerId: worker.id, locale: "mr" },
          })
        )
      ).status
    ).toBe(200);
    expect(
      (
        await postWorkResumeAi(
          buildReq("http://localhost:3000/api/ai/work-resume", {
            body: { workerId: "missing-id", locale: "en" },
          })
        )
      ).status
    ).toBe(404);

    const authOg = await getWorkerOg(
      buildReq(`http://localhost:3000/api/og/worker/${worker.workerCode}`),
      {
        params: Promise.resolve({ id: worker.workerCode }),
      }
    );
    expect(authOg.status).toBe(200);

    expect((await getAudit()).status).toBe(200);
    expect(await (await getImpact()).json()).toHaveProperty("authenticated", true);

    expect(
      (
        await postPushSub(
          buildReq("http://localhost:3000/api/push/subscribe", {
            body: {
              endpoint: "https://fcm.googleapis.com/fcm/send/demo-1",
              keys: { p256dh: "p256dh-demo", auth: "auth-demo" },
            },
          })
        )
      ).status
    ).toBe(200);

    expect(
      (
        await postReports(
          buildReq("http://localhost:3000/api/reports", {
            body: {
              targetType: "job",
              targetId: "40000000-0000-4000-8000-000000000001",
              category: "wage_dispute",
              details: "Checking rate floor warning.",
            },
          })
        )
      ).status
    ).toBe(200);
  });

  it("exercises Customer job creation, AI helpers, Smart Match, pipeline transitions, reviews, Share Target & Demo Reset", async () => {
    await loginAsPhone("+919822000001", "customer");

    // Job Helper + Dispute Summary + Match AI
    expect(
      (
        await postJobHelperAi(
          buildReq("http://localhost:3000/api/ai/job-helper", {
            body: {
              roughNeed: "Need plumber in Kothrud Pune for 2 days",
              city: "Pune",
              locale: "en",
            },
          })
        )
      ).status
    ).toBe(200);

    expect(
      (
        await postDisputeAi(
          buildReq("http://localhost:3000/api/ai/dispute-summary", {
            body: {
              jobTitle: "Fix overhead tank pipe",
              jobDescription: "Replace valve and solvent cement joint.",
              rateInr: 950,
              durationDays: 2,
              locale: "en",
            },
          })
        )
      ).status
    ).toBe(200);

    const matchRes = await postMatch(
      buildReq("http://localhost:3000/api/workers/match", {
        body: { query: "plumber Hadapsar", trade: "plumber", limit: 5 },
      })
    );
    expect(matchRes.status).toBe(200);

    // createJobAction + POST /api/jobs + GET /api/jobs
    const actionJobRes = await createJobAction({
      title: "Fix Society Tank Line",
      description: "Seal valve joints and install bypass cock.",
      trade: "plumber",
      requiredSkills: ["pipe fitting"],
      city: "Pune",
      area: "Hadapsar",
      budgetMinInr: 1800,
      budgetMaxInr: 2200,
      durationDays: 2,
    });
    expect(actionJobRes.ok).toBe(true);

    const postJobRes = await postJobs(
      buildReq("http://localhost:3000/api/jobs", {
        body: {
          title: "Bathroom Valve Replacement",
          description: "Replace concealed wall mixer cartridge and pressure test.",
          trade: "plumber",
          requiredSkills: ["pipe fitting"],
          city: "Pune",
          area: "Hadapsar",
          budgetMinInr: 1800,
          budgetMaxInr: 2200,
          durationDays: 2,
        },
      })
    );
    expect(postJobRes.status).toBe(200);
    const { job } = (await postJobRes.json()) as { job: { id: string } };

    expect((await getJobs(buildReq(`http://localhost:3000/api/jobs?jobId=${job.id}`))).status).toBe(
      200
    );
    expect(
      (await getJobs(buildReq("http://localhost:3000/api/jobs?jobId=missing-job"))).status
    ).toBe(404);

    // Customer invites worker -> apply
    const workerId = "30000000-0000-4000-8000-000000000001";
    const applyRes = await postJobApply(
      buildReq("http://localhost:3000/api/jobs/apply", {
        body: { jobId: job.id, workerId },
      })
    );
    expect(applyRes.status).toBe(200);
    const { application } = (await applyRes.json()) as { application: { id: string } };

    // Hire requires checklist -> then succeeds with Dispute Summary + Escrow
    expect(
      (
        await postJobTransition(
          buildReq(`http://localhost:3000/api/jobs/${job.id}/transition`, {
            body: {
              applicationId: application.id,
              nextStatus: "hired",
              fairChecklistConfirmed: false,
            },
          }),
          { params: Promise.resolve({ id: job.id }) }
        )
      ).status
    ).toBe(400);

    const hiredRes = await postJobTransition(
      buildReq(`http://localhost:3000/api/jobs/${job.id}/transition`, {
        body: {
          applicationId: application.id,
          nextStatus: "hired",
          fairChecklistConfirmed: true,
          locale: "mr",
        },
      }),
      { params: Promise.resolve({ id: job.id }) }
    );
    expect(hiredRes.status).toBe(200);
    const hiredJson = (await hiredRes.json()) as { unlockedPhone?: string };
    expect(hiredJson.unlockedPhone).toBeTruthy();

    // Invalid state transition rejected 400
    expect(
      (
        await postJobTransition(
          buildReq(`http://localhost:3000/api/jobs/${job.id}/transition`, {
            body: { applicationId: application.id, nextStatus: "shortlisted" },
          }),
          { params: Promise.resolve({ id: job.id }) }
        )
      ).status
    ).toBe(400);

    // Complete -> Review succeeds 200
    expect(
      (
        await postJobTransition(
          buildReq(`http://localhost:3000/api/jobs/${job.id}/transition`, {
            body: {
              applicationId: application.id,
              nextStatus: "completed",
              confirmCompleteBy: "customer",
            },
          }),
          { params: Promise.resolve({ id: job.id }) }
        )
      ).status
    ).toBe(200);

    const revRes = await postReviews(
      buildReq("http://localhost:3000/api/reviews", {
        body: {
          jobId: job.id,
          applicationId: application.id,
          workerId,
          rating: 5,
          comment: "Zero leakage and spotless finish.",
          tags: ["clean_work", "punctual"],
        },
      })
    );
    expect(revRes.status).toBe(200);

    // Different customer receives 403 IDOR on job transition and review
    await loginAsPhone("+919820000002", "customer");
    expect(
      (
        await postReviews(
          buildReq("http://localhost:3000/api/reviews", {
            body: {
              jobId: job.id,
              applicationId: application.id,
              workerId,
              rating: 5,
              comment: "IDOR attempt",
              tags: [],
            },
          })
        )
      ).status
    ).toBe(403);

    // Share target & Demo Reset
    const fd = new FormData();
    fd.set("title", "Site Tile Job");
    fd.set("text", "Finished flooring");
    const shareRes = await postShareTarget(
      new Request("http://localhost:3000/api/share-target", { method: "POST", body: fd })
    );
    expect(shareRes.status).toBe(303);

    const resetRes = await postDemoReset(
      buildReq("http://localhost:3000/api/demo/reset", { method: "POST" })
    );
    expect(resetRes.status).toBe(200);

    vi.stubEnv("NEXT_PUBLIC_DEMO_MODE", "false");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-key-long-enough-1234567890");
    expect(
      (await postDemoReset(buildReq("http://localhost:3000/api/demo/reset", { method: "POST" })))
        .status
    ).toBe(403);

    // Upstream email provider failure returns clean 502 without leaking internal stack traces
    vi.unstubAllEnvs();
    vi.stubEnv("RESEND_API_KEY", "re_mocked_upstream_failure");
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response("Service Unavailable", { status: 503 }));
    const upstreamFail = await postOtp(
      buildReq("http://localhost:3000/api/auth/otp", {
        body: {
          action: "send",
          channel: "email",
          email: "upstream.fail@example.com",
          role: "worker",
          locale: "en",
          dpdpConsent: true,
        },
      })
    );
    expect(upstreamFail.status).toBe(500);
    expect(await upstreamFail.json()).toHaveProperty("error");
    fetchSpy.mockRestore();

    // User-bound AI rate limit enforces 429 with Retry-After header
    vi.unstubAllEnvs();
    await loginAsPhone("+919820000099", "customer");
    vi.stubEnv("AI_RATE_LIMIT_PER_MIN", "2");
    for (let i = 0; i < 2; i += 1) {
      const okAi = await postJobHelperAi(
        buildReq("http://localhost:3000/api/ai/job-helper", {
          body: { roughNeed: "Plumber needed for bathroom tap", locale: "en" },
        })
      );
      expect(okAi.status).toBe(200);
    }
    const throttledAi = await postJobHelperAi(
      buildReq("http://localhost:3000/api/ai/job-helper", {
        body: { roughNeed: "Plumber needed for bathroom tap", locale: "en" },
      })
    );
    expect(throttledAi.status).toBe(429);
    expect(throttledAi.headers.get("retry-after")).toBeTruthy();
  });
});
