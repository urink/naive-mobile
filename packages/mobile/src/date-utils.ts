export interface DateParts {
  year: number
  month: number
  day: number
}

export function daysInMonth(year: number, month: number): number {
  if (month === 2) return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28
  return [4, 6, 9, 11].includes(month) ? 30 : 31
}

export function parseDateKey(value: string): DateParts {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error(`[Naive Mobile] Invalid date: ${value}; expected YYYY-MM-DD`)
  const [year = 0, month = 0, day = 0] = value.split('-').map(Number)
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
    throw new Error(`[Naive Mobile] Invalid calendar date: ${value}`)
  }
  return { year, month, day }
}

export function dateKey({ year, month, day }: DateParts): string {
  const value = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  parseDateKey(value)
  return value
}

export function todayKey(): string {
  const today = new Date()
  return dateKey({ year: today.getFullYear(), month: today.getMonth() + 1, day: today.getDate() })
}

export function dateRange(min: string, max: string) {
  const first = parseDateKey(min)
  const last = parseDateKey(max)
  if (min > max) throw new Error('[Naive Mobile] min date must not exceed max date')
  return { first, last }
}

export function clampDate(value: string, min: string, max: string): string {
  parseDateKey(value)
  return value < min ? min : value > max ? max : value
}

function utcDate(value: string): Date {
  const { year, month, day } = parseDateKey(value)
  const date = new Date(0)
  date.setUTCFullYear(year, month - 1, day)
  date.setUTCHours(0, 0, 0, 0)
  return date
}

export function addDays(value: string, amount: number): string {
  const date = utcDate(value)
  date.setUTCDate(date.getUTCDate() + amount)
  return dateKey({ year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() })
}

export function weekday(value: string): number {
  return utcDate(value).getUTCDay()
}

export function dateOrdinal(value: string): number {
  return utcDate(value).getTime() / 86400000
}

export function monthIndex(value: string): number {
  if (!/^\d{4}-\d{2}$/.test(value)) throw new Error(`[Naive Mobile] Invalid month: ${value}; expected YYYY-MM`)
  const { year, month } = parseDateKey(`${value}-01`)
  return year * 12 + month - 1
}

export function monthKey(index: number): string {
  const year = Math.floor(index / 12)
  const month = index % 12 + 1
  return dateKey({ year, month, day: 1 }).slice(0, 7)
}
