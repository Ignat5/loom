import { addDays, diffDays, iso, monthDays, weekStart, type Day } from '../lib/dates'
import { count } from '../lib/format'
import { add, all, get, remove } from './store'
import type { Habit } from './types'

export const isOn = (h: Habit, d: Day) => !!get('hlog', `${h.id}:${d}`)
export const toggle = (h: Habit, d: Day) => {
  const l = get('hlog', `${h.id}:${d}`)
  if (l) remove(l)
  else add('hlog', { id: `${h.id}:${d}`, parent: h.id, date: d })
}
export const freqText = (n: number) => (n === 7 ? 'Каждый день' : `${count(n, 'раз', 'раза', 'раз')} в неделю`)
const daysOn = (h: Habit) => new Set(all('hlog').filter((l) => l.parent === h.id).map((l) => l.date))

/** Ежедневная серия — в днях, «N раз в неделю» — в неделях. Незаконченный день или неделя серию не прерывает. */
export function streak(on: Set<Day>, perWeek: number, today: Day): number {
  let n = 0
  if (perWeek === 7) {
    for (let d = on.has(today) ? today : addDays(today, -1); on.has(d); d = addDays(d, -1)) n++
    return n
  }
  const met = (w: Day) => Array.from({ length: 7 }, (_, i) => addDays(w, i)).filter((d) => on.has(d)).length >= perWeek
  const w0 = weekStart(today)
  for (let w = met(w0) ? w0 : addDays(w0, -7); met(w); w = addDays(w, -7)) n++
  return n
}
/** Процент за месяц: от первого дня привычки до сегодня. Ещё не прожитый сегодняшний день не снижает его. */
export function monthPct(on: Set<Day>, perWeek: number, created: Day, ym: string, today: Day): number | null {
  const first = [created, ...on].reduce((a, b) => (b < a ? b : a))
  const days = monthDays(ym).filter((d) => d >= first && d <= today && (d < today || on.has(d)))
  if (!days.length) return null
  const done = days.filter((d) => on.has(d)).length
  return Math.min(100, Math.round((done / Math.max(1, (days.length * perWeek) / 7)) * 100))
}
export function stats(h: Habit, ym: string, today: Day) {
  const on = daysOn(h)
  const n = streak(on, h.perWeek, today)
  const pct = monthPct(on, h.perWeek, iso(new Date(h.c)), ym, today)
  return { on, streak: h.perWeek === 7 ? count(n, 'день', 'дня', 'дней') : count(n, 'неделя', 'недели', 'недель'), pct: pct === null ? '—' : `${pct}%` }
}
export const daysSince = (a: Day, b: Day) => diffDays(a, b)
