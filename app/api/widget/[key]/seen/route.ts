import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAnonClient } from "@/lib/supabase/anon";
import { reportError } from "@/lib/observability/errors";
import { WIDGET_KEY_PATTERN } from "@/modules/widget/rules";

const HEADERS = { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" };

// Names only: the widget never sends values here.
const Seen = z.object({
  host: z.string().max(253).default(""),
  events: z.array(z.string().regex(/^[a-z][a-z0-9_]{0,39}$/)).max(40).default([]),
  details: z.array(z.string().regex(/^[a-z][a-z0-9_]{0,31}$/)).max(20).default([]),
});

/**
 * The widget reports that it runs, on which site, and the names of the actions and details it
 * received, for the "Connected" check. Sent as text/plain so browsers skip the preflight request.
 */
export async function POST(request: Request, { params }: RouteContext<"/api/widget/[key]/seen">) {
  const { key } = await params;
  if (!WIDGET_KEY_PATTERN.test(key)) return new NextResponse(null, { status: 404, headers: HEADERS });
  let body: unknown;
  try {
    body = JSON.parse((await request.text()).slice(0, 8000));
  } catch {
    return new NextResponse(null, { status: 400, headers: HEADERS });
  }
  const parsed = Seen.safeParse(body);
  if (!parsed.success) return new NextResponse(null, { status: 400, headers: HEADERS });
  const supabase = createSupabaseAnonClient();
  if (!supabase) return new NextResponse(null, { status: 503, headers: HEADERS });
  const { error } = await supabase.rpc("record_widget_seen", { p_key: key, p_host: parsed.data.host, p_events: parsed.data.events, p_details: parsed.data.details });
  if (error) reportError(error, { area: "widget", action: "seen" });
  return new NextResponse(null, { status: 204, headers: HEADERS });
}
