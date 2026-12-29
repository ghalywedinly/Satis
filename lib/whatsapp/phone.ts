/**
 * Mobile numbers typed by a team member, in the forms people write them in Saudi Arabia:
 * 05XXXXXXXX, 5XXXXXXXX, 9665XXXXXXXX, +966 5X XXX XXXX, 00966..., and international numbers
 * with + or 00. Arabic-Indic digits are accepted. Returns digits only in international form
 * (966501234567), or null when it isn't a mobile number we can message.
 */
export function normalizePhone(input: string): string | null {
  const western = input.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
  const compact = western.replace(/[\s\-().]/g, "");
  if (!/^\+?\d+$/.test(compact)) return null;
  let digits = compact.startsWith("+") ? compact.slice(1) : compact.startsWith("00") ? compact.slice(2) : compact;
  const international = compact.startsWith("+") || compact.startsWith("00");

  if (!international) {
    // Saudi mobile numbers written locally.
    if (/^05\d{8}$/.test(digits)) digits = `966${digits.slice(1)}`;
    else if (/^5\d{8}$/.test(digits)) digits = `966${digits}`;
    else if (!/^9665\d{8}$/.test(digits)) return null;
  }
  // Saudi numbers must be mobiles (9665 + 8 digits); others: E.164 length, no leading zero.
  if (digits.startsWith("966")) return /^9665\d{8}$/.test(digits) ? digits : null;
  return /^[1-9]\d{7,14}$/.test(digits) ? digits : null;
}

/** The last 4 digits, so the team can tell requests apart without the number being stored. */
export const lastFour = (phone: string) => phone.slice(-4);
