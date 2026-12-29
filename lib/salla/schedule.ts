/** Riyadh is UTC+3 all year. */
const RIYADH_OFFSET_MS = 3 * 3600_000;
const DAY_MS = 86_400_000;
/** Messages go out between 10:00 and 21:00 Riyadh time, never at night. */
export const SEND_FROM_HOUR = 10;
export const SEND_UNTIL_HOUR = 21;

const riyadhHour = (date: Date) => new Date(date.getTime() + RIYADH_OFFSET_MS).getUTCHours();

/** Whether a message may go out now. */
export const withinSendingHours = (now: Date) => {
  const hour = riyadhHour(now);
  return hour >= SEND_FROM_HOUR && hour < SEND_UNTIL_HOUR;
};

/** When to send for an order delivered at `delivered`: `delayDays` later, moved into sending hours. */
export function sendTimeFor(delivered: Date, delayDays: number): Date {
  const target = new Date(delivered.getTime() + delayDays * DAY_MS);
  if (withinSendingHours(target)) return target;
  // Next 10:00 in Riyadh: today's if it's early morning, else tomorrow's.
  const local = new Date(target.getTime() + RIYADH_OFFSET_MS);
  const day = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
  const nextDay = riyadhHour(target) < SEND_FROM_HOUR ? day : day + DAY_MS;
  return new Date(nextDay + SEND_FROM_HOUR * 3600_000 - RIYADH_OFFSET_MS);
}
