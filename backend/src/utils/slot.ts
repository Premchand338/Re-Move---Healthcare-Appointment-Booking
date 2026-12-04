/**
 * Clinic times are India time (UTC+05:30, no daylight saving). The server may run in UTC
 * (Railway), so never use the server's local clock to build an appointment time.
 */
const IST_OFFSET_MIN = 330

/** "6:30 PM" / "09:00 am" / "18:30" → minutes after midnight, or null if not a valid time. */
export function parseSlot(slot: string): number | null {
  const m = slot.trim().match(/^(\d{1,2}):(\d{2})\s*(am|pm)?$/i)
  if (!m) return null
  let h = Number(m[1])
  const min = Number(m[2])
  const ampm = m[3]?.toLowerCase()
  if (min > 59) return null
  if (ampm) {
    if (h < 1 || h > 12) return null
    if (ampm === 'pm' && h !== 12) h += 12
    if (ampm === 'am' && h === 12) h = 0
  } else if (h > 23) return null
  return h * 60 + min
}

/** Today's date in India as YYYY-MM-DD. */
export function todayIST(now = new Date()): string {
  return new Date(now.getTime() + IST_OFFSET_MIN * 60_000).toISOString().slice(0, 10)
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** India date + slot → UTC ISO string. Returns null for an impossible date or time. */
export function istToUtcIso(date: string, slot: string): string | null {
  const minutes = parseSlot(slot)
  const m = date.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (minutes === null || !m) return null
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const utc = Date.UTC(y, mo - 1, d, 0, minutes - IST_OFFSET_MIN)
  const check = new Date(Date.UTC(y, mo - 1, d))
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) return null
  return new Date(utc).toISOString()
}

export const BOOKING_WINDOW_DAYS = 60
