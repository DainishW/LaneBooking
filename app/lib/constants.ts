// Pool configuration — all bookings are exactly one hour long.

export const LANE_COUNT = 8
export const LANES: number[] = Array.from({ length: LANE_COUNT }, (_, i) => i + 1)

// Operating hours: 6AM (06:00) to 8PM (20:00).
// A booking starts on the hour; the last bookable start is 7PM (19:00),
// which ends at 8PM. That gives 14 one-hour slots per lane per day.
export const OPEN_HOUR = 6
export const CLOSE_HOUR = 20

export const START_HOURS: number[] = Array.from(
  { length: CLOSE_HOUR - OPEN_HOUR },
  (_, i) => OPEN_HOUR + i,
)

export function isValidSlot(hour: number, lane: number): boolean {
  return START_HOURS.includes(hour) && lane >= 1 && lane <= LANE_COUNT
}
