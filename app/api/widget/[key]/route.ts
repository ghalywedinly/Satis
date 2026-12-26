import { NextResponse } from "next/server";
import { createSupabaseAnonClient } from "@/lib/supabase/anon";
import { reportError } from "@/lib/observability/errors";
import { WIDGET_KEY_PATTERN } from "@/modules/widget/rules";

// Read by public/widget.js inside businesses' web apps: any origin. Cached for a minute, so a
// rule change reaches every customer within about a minute.
const HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "public, s-maxage=60, stale-while-revalidate=60",
};

/** The in-app rules for one install code. */
export async function GET(_request: Request, { params }: RouteContext<"/api/widget/[key]">) {
  const { key } = await params;
  if (!WIDGET_KEY_PATTERN.test(key)) return NextResponse.json({ error: "not_found" }, { status: 404, headers: HEADERS });
  const supabase = createSupabaseAnonClient();
  if (!supabase) return NextResponse.json({ error: "unavailable" }, { status: 503, headers: HEADERS });
  const { data, error } = await supabase.rpc("get_widget_config", { p_key: key });
  if (error) reportError(error, { area: "widget", action: "config" });
  if (!data) return NextResponse.json({ error: "not_found" }, { status: 404, headers: HEADERS });
  return NextResponse.json(data, { headers: HEADERS });
}
