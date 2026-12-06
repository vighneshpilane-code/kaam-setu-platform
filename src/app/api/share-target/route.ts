import { NextResponse } from "next/server";

/**
 * Web Share Target handler: receives photos/notes shared from Android gallery
 * and forwards into the Worker Dashboard portfolio uploader.
 */
export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const title = String(formData.get("title") ?? "");
    const text = String(formData.get("text") ?? "");
    const params = new URLSearchParams();
    if (title) params.set("sharedTitle", title.slice(0, 100));
    if (text) params.set("sharedText", text.slice(0, 200));
    params.set("fromShare", "1");
    return NextResponse.redirect(
      new URL(`/dashboard/worker?${params.toString()}`, request.url),
      303
    );
  } catch {
    return NextResponse.redirect(new URL("/dashboard/worker", request.url), 303);
  }
}
