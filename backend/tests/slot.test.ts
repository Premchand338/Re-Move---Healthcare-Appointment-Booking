import { describe, expect, it } from 'vitest'
import { addDays, istToUtcIso, parseSlot, todayIST } from '../src/utils/slot'

describe('India-time slots', () => {
  it('parses 12- and 24-hour times', () => {
    expect(parseSlot('6:30 PM')).toBe(18 * 60 + 30)
    expect(parseSlot('12:00 am')).toBe(0)
    expect(parseSlot('12:15 PM')).toBe(12 * 60 + 15)
    expect(parseSlot('09:00')).toBe(9 * 60)
    for (const bad of ['13:00 PM', '9:60 AM', 'noon', '24:00', '']) expect(parseSlot(bad), bad).toBeNull()
  })
  it('stores 6:30 PM in India as 13:00 UTC, independent of the server timezone', () => {
    expect(istToUtcIso('2030-01-10', '6:30 PM')).toBe('2030-01-10T13:00:00.000Z')
    expect(istToUtcIso('2030-01-10', '2:00 AM')).toBe('2030-01-09T20:30:00.000Z')
  })
  it('rejects impossible dates', () => {
    expect(istToUtcIso('2030-02-30', '10:00 AM')).toBeNull()
    expect(istToUtcIso('10/01/2030', '10:00 AM')).toBeNull()
  })
  it('knows the India date near midnight', () => {
    expect(todayIST(new Date('2030-01-10T19:00:00Z'))).toBe('2030-01-11') // 00:30 IST next day
    expect(todayIST(new Date('2030-01-10T18:00:00Z'))).toBe('2030-01-10') // 23:30 IST
    expect(addDays('2030-12-31', 1)).toBe('2031-01-01')
  })
})
