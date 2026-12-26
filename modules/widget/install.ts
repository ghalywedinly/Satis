import "server-only";
import { publicEnv } from "@/lib/env/public";

// Code shown to developers and AI coding tools; never translated.

/** Where widget.js, the survey pages and the install guide are served from. */
export const widgetOrigin = () => new URL(process.env.NEXT_PUBLIC_SURVEY_BASE_URL || publicEnv.NEXT_PUBLIC_SITE_URL).origin;

export const installSnippet = (key: string) => `<script src="${widgetOrigin()}/widget.js" data-key="${key}" async></script>`;

export const IDENTIFY_SNIPPET = `window.Satis = window.Satis || [];
Satis.push(["identify", {
  user: "u_1842",     // your internal user ID
  plan: "pro",
  version: "4.2.0"
}]);`;

export const TRACK_SNIPPET = `Satis.push(["track", "exported_report"]);`;

export const OPEN_SNIPPET = `Satis.push(["open"]);`;

/** The AI-readable install steps for one business: satis-app.com/i/{key}. */
export const guideUrl = (key: string) => `${widgetOrigin()}/i/${key}`;
