import { Column, Heading, Row, Section, Text } from "@react-email/components";
import { EmailButton, emailColors, emailDisplayFont, EmailFrame, onGround, shadeGround, type ShadeTone } from "./frame";

export type Stat = { label: string; value: string; /** For emails, phone numbers and codes inside Arabic. */ ltr?: boolean; change?: { text: string; tone: "good" | "bad" | "neutral" } };

export type NotificationEmailProps = {
  locale: "ar" | "en";
  appName: string;
  /** Brand line in the footer ("Satisfaction, measured."). */
  tagline: string;
  /** Small label above the heading, e.g. the business name. */
  eyebrow: string;
  heading: string;
  /** Alerts colour the eyebrow Ember; reports use Ultramarine. */
  tone: "alert" | "report";
  lines: string[];
  /** Pill in the header, e.g. "For the team". */
  badge?: string;
  /** The one thing that matters most (a meeting time), on a brand ground with the slanted shade. Defaults to Ink. */
  highlight?: { label: string; value: string; detail?: string; tone?: Exclude<ShadeTone, "zest"> };
  /** A headline score on a Zest ground (top scores only: Zest is the delight colour). */
  score?: { value: string; label: string; change?: Stat["change"] };
  stats?: Stat[];
  /** A customer's words or an AI summary, shown as a quote block. */
  quote?: { label: string; text: string };
  action: { label: string; url: string };
  secondaryAction?: { label: string; url: string };
  footer: { text: string; linkLabel: string; url: string };
};

const changeColor = (tone: "good" | "bad" | "neutral") =>
  tone === "good" ? emailColors.mint : tone === "bad" ? emailColors.emberText : emailColors.muted;

/** Alerts and reports for business teams and the Satis team. Direction follows the recipient's language. */
export function NotificationEmail(props: NotificationEmailProps) {
  const { locale, appName, tagline, eyebrow, heading, tone, lines, badge, highlight, score, stats, quote, action, secondaryAction, footer } = props;
  const rtl = locale === "ar";
  const dir = rtl ? "rtl" : "ltr";
  const start = rtl ? "right" : "left";
  const highlightTone = highlight?.tone ?? "ink";

  return (
    <EmailFrame
      locale={locale}
      appName={appName}
      tagline={tagline}
      preview={heading}
      badge={badge}
      footer={{ text: footer.text, link: { label: footer.linkLabel, url: footer.url } }}
    >
      <Text
        style={{
          fontSize: rtl ? 13 : 12,
          fontWeight: 600,
          letterSpacing: rtl ? 0 : "0.1em",
          textTransform: rtl ? "none" : "uppercase",
          color: tone === "alert" ? emailColors.emberText : emailColors.muted,
          margin: "0 0 8px",
        }}
      >
        {eyebrow}
      </Text>
      <Heading
        as="h1"
        style={{ fontFamily: emailDisplayFont(locale), fontSize: rtl ? 28 : 32, lineHeight: rtl ? "1.4" : "1.15", fontWeight: rtl ? 700 : 800, letterSpacing: rtl ? 0 : "-0.03em", color: emailColors.ink, margin: "0 0 14px" }}
      >
        {heading}
      </Heading>
      {lines.map((line) => (
        <Text key={line} style={{ fontSize: 16, lineHeight: "1.75", color: emailColors.body, margin: "0 0 8px" }}>
          {line}
        </Text>
      ))}

      {score && (
        <Section style={{ ...shadeGround("zest", locale), borderRadius: 20, padding: "20px 22px", margin: "20px 0 4px" }}>
          <Row dir={dir}>
            <Column style={{ width: 1, whiteSpace: "nowrap", verticalAlign: "middle" }}>
              <span dir="ltr" style={{ fontFamily: emailDisplayFont("en"), color: emailColors.ink, fontSize: 52, lineHeight: "1", fontWeight: 800, letterSpacing: "-0.05em" }}>
                {score.value}
              </span>
            </Column>
            <Column style={{ verticalAlign: "middle", padding: "0 16px", textAlign: start }}>
              <Text style={{ fontSize: 15, fontWeight: 600, color: emailColors.ink, margin: 0 }}>{score.label}</Text>
              {/* On Zest the change stays Ink: Mint or Ember text would fail contrast there. */}
              {score.change && <Text style={{ fontSize: 14, fontWeight: 500, color: emailColors.ink, margin: "2px 0 0" }}>{score.change.text}</Text>}
            </Column>
          </Row>
        </Section>
      )}

      {highlight && (
        <Section style={{ ...shadeGround(highlightTone, locale), borderRadius: 20, padding: "20px 22px", margin: "20px 0 4px" }}>
          <Text style={{ fontSize: 13, fontWeight: 600, color: onGround(highlightTone), margin: "0 0 2px" }}>{highlight.label}</Text>
          <Text style={{ fontFamily: emailDisplayFont(locale), fontSize: 24, lineHeight: "1.4", fontWeight: 700, color: onGround(highlightTone), margin: 0 }}>{highlight.value}</Text>
          {highlight.detail && <Text style={{ fontSize: 15, fontWeight: 500, color: onGround(highlightTone), margin: "4px 0 0" }}>{highlight.detail}</Text>}
        </Section>
      )}

      {stats && stats.length > 0 && (
        <Section style={{ margin: "16px 0 4px" }}>
          {stats.map((stat) => (
            <Row key={stat.label} dir={dir} style={{ borderBottom: `1px solid ${emailColors.rule}` }}>
              {/* Fixed widths and inner spacing keep label and value apart even where a client ignores direction. */}
              <Column
                width="38%"
                style={{ width: "38%", padding: "12px 0", ...(rtl ? { paddingLeft: 12 } : { paddingRight: 12 }), fontSize: 14, color: emailColors.muted, textAlign: start }}
              >
                {stat.label}
              </Column>
              <Column width="62%" style={{ width: "62%", padding: "12px 0", fontSize: 15, fontWeight: 600, color: emailColors.ink, textAlign: start }}>
                {stat.ltr ? <span dir="ltr">{stat.value}</span> : stat.value}
                {stat.change && (
                  <span style={{ fontSize: 12, fontWeight: 600, padding: "0 8px", color: changeColor(stat.change.tone) }}>{stat.change.text}</span>
                )}
              </Column>
            </Row>
          ))}
        </Section>
      )}

      {quote && (
        <Section style={{ backgroundColor: emailColors.quote, borderRadius: 14, padding: "14px 16px", margin: "20px 0 4px" }}>
          <Text style={{ fontSize: 13, fontWeight: 700, color: emailColors.ink, margin: "0 0 4px" }}>{quote.label}</Text>
          <Text dir="auto" style={{ fontSize: 15, lineHeight: "1.7", color: emailColors.body, margin: 0 }}>
            {quote.text}
          </Text>
        </Section>
      )}

      <Section style={{ marginTop: 24 }}>
        <EmailButton href={action.url} label={action.label} />
        {secondaryAction && (
          <Section style={{ marginTop: 10 }}>
            <EmailButton href={secondaryAction.url} label={secondaryAction.label} variant="secondary" />
          </Section>
        )}
      </Section>
    </EmailFrame>
  );
}
