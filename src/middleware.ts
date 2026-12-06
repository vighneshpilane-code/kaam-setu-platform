import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

export default createMiddleware(routing);

export const config = {
  matcher: [
    // Skip Next internals, API routes, well-known JWKS, manifest, service worker, and static media
    "/((?!api|_next|_vercel|\\.well-known|manifest\\.webmanifest|sw\\.js|icons|images|captions|.*\\..*).*)",
  ],
};
