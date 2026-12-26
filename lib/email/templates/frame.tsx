import { Body, Button, Column, Container, Head, Html, Img, Link, Preview, Row, Section, Text } from "@react-email/components";
import { publicEnv } from "@/lib/env/public";

/** Brand colours for email. Clients don't support CSS variables, so the hex values live here. */
export const emailColors = {
  ink: "#0B0D12",
  white: "#FFFFFF",
  /** Page ground and subtle fills (quotes, code tiles). No sand. */
  fill: "#F4F5F7",
  ultramarine: "#2B3AF3",
  ember: "#FF6B4A",
  zest: "#FFCF28",
  mintGround: "#0FA968",
  muted: "#5A606E",
  border: "#ECEEF2",
  rule: "#ECEEF2",
  quote: "#F4F5F7",
  mint: "#0A6F45",
  emberText: "#A8321F",
  inkMuted: "#B9BDC8",
  inkSoft: "#D6D8DE",
  body: "#2A2E38",
} as const;

export type EmailLocale = "ar" | "en";

/**
 * Brand fonts where the client loads them (Apple Mail, iOS); Gmail and Outlook fall back to the
 * closest system font. Arabic uses Readex Pro / Tahoma, Latin Instrument Sans / Arial.
 */
export const emailFont = (locale: EmailLocale) =>
  locale === "ar" ? "'Readex Pro', Tahoma, 'Segoe UI', Arial, sans-serif" : "'Instrument Sans', -apple-system, 'Segoe UI', Arial, sans-serif";

/** Headings and numerals in Latin text use Bricolage Grotesque where the client loads it. */
export const emailDisplayFont = (locale: EmailLocale) => (locale === "ar" ? emailFont(locale) : "'Bricolage Grotesque', 'Instrument Sans', -apple-system, 'Segoe UI', Arial, sans-serif");

/** Images (the logo, the shades and the slices) are hosted on the site: email clients block inline SVG and clip-path. */
export const emailAsset = (name: string) => new URL(`/email/${name}`, publicEnv.NEXT_PUBLIC_SITE_URL).toString();

export type ShadeTone = "ink" | "mint" | "ultramarine" | "zest";

/**
 * A flat brand ground with the darker slanted shade at its end edge, the same shape as the site's
 * `shade` utility. The shade is a stretched background image, so clients that drop background
 * images (Outlook) simply show the flat colour.
 */
export function shadeGround(tone: ShadeTone, locale: EmailLocale): React.CSSProperties {
  const ground = { ink: emailColors.ink, mint: emailColors.mintGround, ultramarine: emailColors.ultramarine, zest: emailColors.zest }[tone];
  return {
    backgroundColor: ground,
    backgroundImage: `url(${emailAsset(`shade-${tone}-${locale === "ar" ? "rtl" : "ltr"}.png`)})`,
    backgroundRepeat: "no-repeat",
    backgroundSize: "100% 100%",
  };
}

/** Text colour on a ground: Ink on Zest and Mint, white on Ink and Ultramarine. */
export const onGround = (tone: ShadeTone) => (tone === "zest" || tone === "mint" ? emailColors.ink : emailColors.white);

export type EmailFrameProps = {
  locale: EmailLocale;
  appName: string;
  /** Brand line under the card ("Satisfaction, measured."). */
  tagline: string;
  preview: string;
  /** Small pill in the header, e.g. "For the team". */
  badge?: string;
  /** Why the recipient got this email, plus an optional link (settings, site). */
  footer: { text: string; link?: { label: string; url: string } };
  children: React.ReactNode;
};

/**
 * The shared Satis email: an Ink header with the logo and the slanted shade, a band of the four
 * brand colours, a white card on a light grey ground, and a footer with the colour slices and the
 * tagline. Direction is set on the content itself because Gmail and
 * Outlook drop it from <html> and <body>.
 */
export function EmailFrame({ locale, appName, tagline, preview, badge, footer, children }: EmailFrameProps) {
  const rtl = locale === "ar";
  const dir = rtl ? "rtl" : "ltr";
  const start = rtl ? "right" : "left";
  const end = rtl ? "left" : "right";

  return (
    <Html lang={locale} dir={dir}>
      <Head>
        {/* Apple Mail and iOS load the brand fonts; other clients fall back to the stacks above. This is an email, not a Next.js page. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=Instrument+Sans:wght@400;600&family=Readex+Pro:wght@400;600;700&display=swap"
        />
      </Head>
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: emailColors.fill, fontFamily: emailFont(locale), margin: 0, padding: "32px 0" }}>
        <Container dir={dir} style={{ maxWidth: 560, margin: "0 auto", padding: "0 16px", direction: dir }}>
          <Section style={{ ...shadeGround("ink", locale), borderRadius: "20px 20px 0 0", padding: "20px 24px" }}>
            <Row dir={dir}>
              <Column style={{ textAlign: start, verticalAlign: "middle" }}>
                {/* The logo is the Latin lockup in both languages: never retyped as text. */}
                <Img src={emailAsset("lockup-on-ink.png")} width="116" height="28" alt={appName} style={{ display: "inline-block", verticalAlign: "middle" }} />
              </Column>
              {badge ? (
                <Column style={{ textAlign: end, verticalAlign: "middle" }}>
                  <span style={{ backgroundColor: emailColors.zest, color: emailColors.ink, borderRadius: 999, padding: "5px 12px", fontSize: 12, fontWeight: 600 }}>{badge}</span>
                </Column>
              ) : null}
            </Row>
          </Section>
          {/* The four brand colours at equal weight, as a thin band under the header. */}
          <Section>
            <Row>
              {[emailColors.zest, emailColors.ember, emailColors.mintGround, emailColors.ultramarine].map((color) => (
                <Column key={color} width="25%" style={{ width: "25%", height: 6, lineHeight: "6px", fontSize: 0, backgroundColor: color }}>
                  &nbsp;
                </Column>
              ))}
            </Row>
          </Section>

          <Section
            style={{
              backgroundColor: emailColors.white,
              border: `1px solid ${emailColors.border}`,
              borderTop: "0",
              borderRadius: "0 0 20px 20px",
              padding: "34px 28px 30px",
              textAlign: start,
            }}
          >
            {children}
          </Section>

          <Section style={{ padding: "26px 8px 0", textAlign: start }}>
            <Img src={emailAsset("slices.png")} width="108" height="6" alt="" />
            <Text style={{ fontFamily: emailDisplayFont(locale), fontSize: 15, fontWeight: 700, letterSpacing: rtl ? 0 : "-0.02em", color: emailColors.ink, margin: "12px 0 4px" }}>
              {tagline}
            </Text>
            <Text style={{ fontSize: 12, lineHeight: "1.7", color: emailColors.muted, margin: 0 }}>
              {footer.text}
              {footer.link ? (
                <>
                  {" "}
                  <Link href={footer.link.url} style={{ color: emailColors.ink, textDecoration: "underline", textDecorationColor: emailColors.zest }}>
                    {footer.link.label}
                  </Link>
                </>
              ) : null}
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

/** Primary (Ink) or secondary (outlined) button. Buttons are full width on phones by nature of the card. */
export function EmailButton({ href, label, variant = "primary" }: { href: string; label: string; variant?: "primary" | "secondary" }) {
  const primary = variant === "primary";
  return (
    <Button
      href={href}
      style={{
        backgroundColor: primary ? emailColors.ink : emailColors.white,
        color: primary ? emailColors.white : emailColors.ink,
        border: primary ? "0" : `1px solid ${emailColors.ink}`,
        borderRadius: 10,
        padding: "15px 24px",
        fontSize: 16,
        fontWeight: 600,
        textDecoration: "none",
        display: "block",
        textAlign: "center",
      }}
    >
      {label}
    </Button>
  );
}
