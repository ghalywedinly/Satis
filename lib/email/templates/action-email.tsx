import { Heading, Link, Section, Text } from "@react-email/components";
import { EmailButton, emailColors, emailDisplayFont, EmailFrame } from "./frame";

export type ActionEmailProps = {
  locale: "ar" | "en";
  appName: string;
  /** Brand line in the footer ("Satisfaction, measured."). */
  tagline: string;
  heading: string;
  body: string;
  /** Either a button with a link, or a one-time code. */
  action: { kind: "link"; label: string; url: string; fallbackLabel: string } | { kind: "code"; code: string };
  footer: string;
};

/** Single-action transactional email (verify, reset, confirm, invite). Direction follows the locale. */
export function ActionEmail({ locale, appName, tagline, heading, body, action, footer }: ActionEmailProps) {
  const rtl = locale === "ar";
  return (
    <EmailFrame locale={locale} appName={appName} tagline={tagline} preview={heading} footer={{ text: footer }}>
      <Heading
        as="h1"
        style={{ fontFamily: emailDisplayFont(locale), fontSize: rtl ? 28 : 32, lineHeight: rtl ? "1.4" : "1.15", fontWeight: rtl ? 700 : 800, letterSpacing: rtl ? 0 : "-0.03em", color: emailColors.ink, margin: "0 0 14px" }}
      >
        {heading}
      </Heading>
      <Text style={{ fontSize: 16, lineHeight: "1.75", color: emailColors.body, margin: "0 0 24px" }}>{body}</Text>

      {action.kind === "link" ? (
        <>
          <EmailButton href={action.url} label={action.label} />
          <Section style={{ backgroundColor: emailColors.quote, borderRadius: 14, padding: "14px 16px", marginTop: 20 }}>
            <Text style={{ fontSize: 13, color: emailColors.muted, margin: "0 0 4px" }}>{action.fallbackLabel}</Text>
            <Link href={action.url} dir="ltr" style={{ fontSize: 13, color: emailColors.ultramarine, wordBreak: "break-all" }}>
              {action.url}
            </Link>
          </Section>
        </>
      ) : (
        // One tile per digit, read left to right in both languages.
        <Section dir="ltr" style={{ textAlign: "center" }}>
          {action.code.split("").map((digit, i) => (
            <span
              key={i}
              style={{
                display: "inline-block",
                width: 44,
                lineHeight: "58px",
                margin: "0 3px",
                borderRadius: 10,
                backgroundColor: emailColors.fill,
                border: `1px solid ${emailColors.border}`,
                fontFamily: emailDisplayFont("en"),
                fontSize: 28,
                fontWeight: 800,
                color: emailColors.ink,
                textAlign: "center",
              }}
            >
              {digit}
            </span>
          ))}
        </Section>
      )}
    </EmailFrame>
  );
}
