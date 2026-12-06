function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  for (const part of document.cookie.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

export async function getClientCsrfToken(): Promise<string> {
  const existing = readCookie("kaamsetu_csrf");
  if (existing && existing.includes(".")) return existing;
  const res = await fetch("/api/auth/csrf", { method: "GET", credentials: "same-origin" });
  const json = (await res.json()) as { csrfToken?: string };
  return json.csrfToken || readCookie("kaamsetu_csrf") || "";
}

/**
 * Wrapper around fetch() that automatically ensures and attaches the Double-Submit
 * CSRF header on state-changing requests.
 */
export async function secureFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const method = (init.method || "GET").toUpperCase();
  const headers = new Headers(init.headers || {});

  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    const token = await getClientCsrfToken();
    if (token) headers.set("x-kaamsetu-csrf", token);
  }

  return fetch(input, {
    ...init,
    credentials: "same-origin",
    headers,
  });
}
