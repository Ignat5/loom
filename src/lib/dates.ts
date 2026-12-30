// Все даты — строки ГГГГ-ММ-ДД по местному времени. Неделя начинается в понедельник.
export type Day = string

const p2 = (n: number) => String(n).padStart(2, '0')
export const iso = (d: Date): Day => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`
export const hhmm = (d: Date) => `${p2(d.getHours())}:${p2(d.getMinutes())}`
/** Полдень, чтобы перевод часов не сдвигал дату. */
export const parse = (s: Day) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d, 12)
}
export const addDays = (s: Day, n: number): Day => {
  const d = parse(s)
  d.setDate(d.getDate() + n)
  return iso(d)
}
export const dow = (s: Day) => (parse(s).getDay() + 6) % 7
export const weekStart = (s: Day) => addDays(s, -dow(s))
export const weekDays = (start: Day) => Array.from({ length: 7 }, (_, i) => addDays(start, i))
export const diffDays = (a: Day, b: Day) => Math.round((parse(a).getTime() - parse(b).getTime()) / 864e5)

export const DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
export const DAYS_FULL = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье']
export const EVERY = ['каждый понедельник', 'каждый вторник', 'каждую среду', 'каждый четверг', 'каждую пятницу', 'каждую субботу', 'каждое воскресенье']
const MON = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']
const MON3 = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']
export const MON_NOM = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь']

export const dayNum = (s: Day) => parse(s).getDate()
export const dayMonth = (s: Day) => `${dayNum(s)} ${MON[parse(s).getMonth()]}`
export const dayMonthShort = (s: Day) => `${dayNum(s)} ${MON3[parse(s).getMonth()]}`
export const weekLabel = (start: Day) => {
  const end = addDays(start, 6)
  return start.slice(0, 7) === end.slice(0, 7) ? `${dayNum(start)}–${dayMonth(end)}` : `${dayMonth(start)} – ${dayMonth(end)}`
}
export const monthDays = (ym: string) => {
  const [y, m] = ym.split('-').map(Number)
  return Array.from({ length: new Date(y, m, 0).getDate() }, (_, i) => `${ym}-${p2(i + 1)}`)
}
export const shiftMonth = (ym: string, n: number) => {
  const [y, m] = ym.split('-').map(Number)
  return iso(new Date(y, m - 1 + n, 1, 12)).slice(0, 7)
}

/** «Сегодня, 12:40», «Вчера, 22:18», «Понедельник, 19:47», «15 декабря, 21:40» */
export const stamp = (ts: number, today: Day) => {
  const d = new Date(ts)
  const day = iso(d)
  const n = diffDays(today, day)
  const name = n === 0 ? 'Сегодня' : n === 1 ? 'Вчера' : n > 1 && n < 7 ? DAYS_FULL[dow(day)] : dayMonth(day)
  return `${name}, ${hhmm(d)}`
}
/** То же внутри фразы: «сегодня в 14:20» */
export const stampIn = (ts: number, today: Day) => {
  const d = new Date(ts)
  const day = iso(d)
  const n = diffDays(today, day)
  return `${n === 0 ? 'сегодня' : n === 1 ? 'вчера' : dayMonth(day)} в ${hhmm(d)}`
}
