import { ImageResponse } from "next/og";
import { getActiveSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getActiveSession();
  const { id } = await context.params;
  const worker = session ? demoStore.getWorkerByIdOrCode(id) : null;

  if (!worker) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "1200px",
            height: "630px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "56px",
            background: "linear-gradient(135deg, #14212B 0%, #0D6E6E 100%)",
            color: "#FFFFFF",
            fontFamily: "sans-serif",
          }}
        >
          <div style={{ fontSize: "30px", fontWeight: 800, color: "#FFD166" }}>
            KAAM-SETU · VERIFIED WORK PASSPORT
          </div>
          <div style={{ fontSize: "54px", fontWeight: 800 }}>
            Har Hunar Ki Pehchaan. Har Worker Ko Kaam.
          </div>
          <div style={{ fontSize: "28px", color: "#D6ECEC" }}>
            Sign in with Mobile OTP to inspect verified worker passports, Trust Scores & portfolios.
          </div>
        </div>
      ),
      { width: 1200, height: 630 }
    );
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px",
          background: "linear-gradient(135deg, #14212B 0%, #0D6E6E 100%)",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: "28px", fontWeight: 800, color: "#FFD166" }}>
            KAAM-SETU · VERIFIED WORK PASSPORT
          </div>
          <div
            style={{
              background: "#D95D00",
              padding: "10px 24px",
              borderRadius: "999px",
              fontSize: "24px",
              fontWeight: 700,
            }}
          >
            {worker.workerCode}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ fontSize: "64px", fontWeight: 800 }}>{worker.displayName}</div>
          <div style={{ fontSize: "34px", color: "#D6ECEC", textTransform: "capitalize" }}>
            {worker.primaryTrade} · {worker.area}, {worker.city} · {worker.yearsExperience} yrs exp
          </div>
        </div>

        <div style={{ display: "flex", gap: "24px", fontSize: "28px", fontWeight: 700 }}>
          <div
            style={{
              background: "#FFD166",
              color: "#14212B",
              padding: "14px 28px",
              borderRadius: "16px",
            }}
          >
            Trust Score: {worker.trustScore}/100
          </div>
          <div
            style={{
              background: "rgba(255,255,255,0.14)",
              padding: "14px 28px",
              borderRadius: "16px",
            }}
          >
            {worker.completedJobsCount} Confirmed Jobs · {worker.avgRating.toFixed(1)}★
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
