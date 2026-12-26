import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./lib/i18n/request.ts");

const isDev = process.env.NODE_ENV === "development";
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseWs = supabaseUrl.replace(/^http/, "ws");

/** Google Tag Manager and Google Analytics, loaded on marketing pages only (see GoogleTagManager). */
// Hosts from Google's CSP guide for Tag Manager + GA4 (GA4 also sends hits to www.google.com/g/collect).
const GOOGLE_TAGS = {
  script: "https://*.googletagmanager.com",
  connect: "https://*.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://www.google.com https://stats.g.doubleclick.net",
};

/**
 * Static CSP (no nonces) so marketing pages and the public survey can stay statically
 * rendered and CDN-cached. Analytics and error reporting are proxied through our own
 * origin (/ingest, /monitoring), so 'self' covers them.
 */
const policy = (frameAncestors: string) => [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${GOOGLE_TAGS.script}${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabaseUrl} ${GOOGLE_TAGS.connect}`,
  "font-src 'self'",
  `connect-src 'self' ${supabaseUrl} ${supabaseWs} ${GOOGLE_TAGS.connect}`,
  `frame-ancestors ${frameAncestors}`,
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const baseHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
];

/** Every page refuses to be shown inside another site's frame... */
const securityHeaders = [...baseHeaders, { key: "Content-Security-Policy", value: policy("'none'") }, { key: "X-Frame-Options", value: "DENY" }];
/**
 * ...except public surveys, which software companies show inside their own apps with the Satis widget
 * (any https site, plus localhost while they try it). Answering a survey changes nothing else, so
 * framing it carries no clickjacking risk to an account.
 */
const embeddableHeaders = [...baseHeaders, { key: "Content-Security-Policy", value: policy("https: http://localhost:*") }];

const posthogHost = process.env.POSTHOG_HOST ?? "https://eu.i.posthog.com";
const posthogAssets = posthogHost.replace("://eu.i.", "://eu-assets.i.").replace("://us.i.", "://us-assets.i.");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // PostHog's API paths end with a slash; don't redirect them through /ingest.
  skipTrailingSlashRedirect: true,
  async headers() {
    return [
      { source: "/((?!s/).*)", headers: securityHeaders },
      { source: "/s/:path*", headers: embeddableHeaders },
    ];
  },
  async rewrites() {
    return [
      { source: "/ingest/static/:path*", destination: `${posthogAssets}/static/:path*` },
      { source: "/ingest/:path*", destination: `${posthogHost}/:path*` },
    ];
  },
};

export default withSentryConfig(withNextIntl(nextConfig), {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  // Browser errors are sent through our own domain (keeps CSP at 'self' and avoids ad blockers).
  tunnelRoute: "/monitoring",
  silent: !process.env.CI,
  widenClientFileUpload: true,
  sourcemaps: { deleteSourcemapsAfterUpload: true },
});
