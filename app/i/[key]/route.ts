import { getTranslations } from "next-intl/server";
import { createSupabaseAnonClient } from "@/lib/supabase/anon";
import { reportError } from "@/lib/observability/errors";
import { IDENTIFY_SNIPPET, installSnippet, OPEN_SNIPPET, TRACK_SNIPPET, widgetOrigin } from "@/modules/widget/install";
import { WIDGET_KEY_PATTERN } from "@/modules/widget/rules";

const fence = (code: string, lang = "js") => "```" + lang + "\n" + code + "\n```";

/**
 * Install steps for AI coding tools (and developers), as plain Markdown. The team copies one line
 * pointing here into Claude Code, Cursor or similar; the tool reads these steps and does the work.
 * The install code in the address is public by design (it sits in the app's HTML anyway).
 */
export async function GET(request: Request, { params }: RouteContext<"/i/[key]">) {
  const { key } = await params;
  const notFound = () => new Response("Not found\n", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  if (!WIDGET_KEY_PATTERN.test(key)) return notFound();
  const supabase = createSupabaseAnonClient();
  if (!supabase) return new Response(null, { status: 503 });
  const { data, error } = await supabase.rpc("get_widget_config", { p_key: key });
  if (error) reportError(error, { area: "widget", action: "guide" });
  if (!data) return notFound();

  const locale = new URL(request.url).searchParams.get("lang") === "ar" ? "ar" : "en";
  const t = await getTranslations({ locale, namespace: "install.guide" });
  const body = [
    `# ${t("title")}`,
    t("intro"),
    `## 1\n${t("step1")}\n\n${fence(installSnippet(key), "html")}`,
    `## 2\n${t("step2")}\n\n${fence(IDENTIFY_SNIPPET)}\n\n**${t("step2Rule")}**`,
    `## 3\n${t("step3")}\n\n${fence(TRACK_SNIPPET)}`,
    `## 4\n${t("step4")}\n\n${fence(OPEN_SNIPPET)}`,
    `## 5\n${t("step5", { origin: widgetOrigin() })}`,
    `## 6\n${t("step6")}`,
    t("finish"),
  ].join("\n\n");

  return new Response(body + "\n", {
    headers: { "Content-Type": "text/markdown; charset=utf-8", "Cache-Control": "public, s-maxage=300", "X-Robots-Tag": "noindex" },
  });
}
