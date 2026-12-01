/**
 * Averages a long day-by-day series into at most `max` buckets, so a small sparkline shows the
 * direction rather than daily noise. Empty days are skipped; a bucket with no data stays null.
 */
export function smoothSeries(
  values: (number | null)[],
  max = 14,
): (number | null)[] {
  if (values.length <= max) return values;
  const size = Math.ceil(values.length / max);
  const out: (number | null)[] = [];
  for (let i = 0; i < values.length; i += size) {
    const known = values
      .slice(i, i + size)
      .filter((v): v is number => v !== null);
    out.push(
      known.length ? known.reduce((a, b) => a + b, 0) / known.length : null,
    );
  }
  return out;
}
