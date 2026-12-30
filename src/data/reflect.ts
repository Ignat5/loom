import { addDays, DAYS, dow, iso, weekDays, weekLabel, weekStart, type Day } from '../lib/dates'
import { fmtMin } from '../lib/format'
import { CATS, SPHERES, type SphereId } from '../lib/spheres'
import { progress } from './plan'
import { all, get, snapshot } from './store'
import type { Evening, Week } from './types'

export const BANK = { plus: 'Что сегодня дало мне силы и радость?', minus: 'Что сегодня забрало энергию или вызвало суету?' }
export const EVENING_Q = ['Что мне сегодня больше всего понравилось?', 'Чему бы я хотела уделять больше времени?', 'Чему бы я хотела уделять меньше времени?', 'Как я могу это сделать?']
export const WEEK_Q = [
  'Главные победы и моменты радости этой недели (за что я себя хвалю)?',
  'Где на этой неделе было больше всего суеты и потери фокуса, а где — настоящего штиля?',
  'Какие задачи или дела тянули энергию, и как я могу от них отказаться или делегировать?',
  'Какой главный урок или вывод я забираю из этой недели?',
]
export const PRIORITY_Q = 'Мои 3 главных приоритета на следующую неделю (что сделает её успешной)?'

/** Штиль перед сном: до 4 утра ещё идёт прошлый вечер. */
export const eveningDay = (now: number): Day => iso(new Date(now - 4 * 36e5))

export const evening = (d: Day) => get('evening', `evening:${d}`)
export const week = (d: Day) => get('week', `week:${d}`)
export const text = (r: Evening | Week | undefined, k: string) => (r?.f[k] ?? '').trim()
export const filled = (r: Evening | Week | undefined) => !!r && Object.values(r.f).some((v) => v.trim())
export const score = (r: Week | undefined, s: SphereId) => Number(r?.f[`s_${s}`]) || 0
export const priorities = (start: Day) => [1, 2, 3].map((i) => text(week(addDays(start, -7)), `p${i}`)).filter(Boolean)

/** День первой записи: раньше него пропусков в архиве нет. */
export const firstDay = (today: Day): Day => {
  let d = today
  for (const r of snapshot().values()) if (r.c) { const x = iso(new Date(r.c)); if (x < d) d = x }
  for (const t of ['evening', 'week'] as const) for (const r of all(t)) if (r.date < d) d = r.date
  return d
}

export function weekData(start: Day) {
  const days = weekDays(start)
  const has = new Set(days)
  const entries = all('entry').filter((e) => has.has(e.date))
  const hours = CATS.map((cat) => ({ cat, min: entries.filter((e) => e.cat === cat.id).reduce((s, e) => s + e.min, 0) })).filter((x) => x.min).sort((a, b) => b.min - a.min)
  const fuss = entries.filter((e) => e.cat === 'fuss').sort((a, b) => a.date.localeCompare(b.date) || a.at.localeCompare(b.at))
  const steps = all('step').filter((s) => s.done && s.doneOn && has.has(s.doneOn)).sort((a, b) => a.doneOn!.localeCompare(b.doneOn!)).flatMap((s) => { const g = get('goal', s.parent); return g ? [{ step: s, goal: g }] : [] })
  const bank = days.flatMap((d) => (['plus', 'minus'] as const).flatMap((k) => { const t = text(evening(d), k); return t ? [{ date: d, k, text: t }] : [] }))
  return { hours, total: hours.reduce((s, h) => s + h.min, 0), fuss, steps, bank }
}

export const PARTS = [['hrs', 'Часы за неделю'], ['sph', 'Оценки сфер'], ['gol', 'Прогресс целей'], ['eng', 'Банк энергии'], ['ans', 'Ответы на вопросы']] as const
export type PartId = (typeof PARTS)[number][0]

export function report(start: Day, on: Record<PartId, boolean>): string {
  const d = weekData(start)
  const w = week(start)
  const prev = week(addDays(start, -7))
  const none = 'Записей нет'
  const list = (a: string[]) => a.join('\n') || none
  const goals = all('goal').filter((g) => !g.archivedOn || (g.archivedOn >= start && g.archivedOn <= addDays(start, 6)))
  const T: Record<PartId, () => string> = {
    hrs: () => 'ЧАСЫ ЗА НЕДЕЛЮ\n' + list(d.hours.map((h) => `${h.cat.name}: ${fmtMin(h.min)}`)) + (d.fuss.some((e) => e.note) ? '\nНа что ушла суета: ' + [...new Set(d.fuss.map((e) => e.note).filter(Boolean))].join('; ') : ''),
    sph: () => 'ОЦЕНКИ СФЕР ОТ 1 ДО 10 (прошлая неделя → эта)\n' + list(SPHERES.filter((s) => score(w, s.id)).map((s) => {
      const note = text(w, `n_${s.id}`)
      return `${s.name}: ${score(prev, s.id) || 'нет оценки'} → ${score(w, s.id)}${note ? `. ${note}` : ''}`
    })),
    gol: () => 'ПРОГРЕСС ЦЕЛЕЙ\n' + list(goals.map((g) => { const p = progress(g); return `${g.title}: ${p.done} из ${p.all}${g.archivedOn ? ', достигнута' : ''}` }))
      + (d.steps.length ? '\nЗакрыто за неделю: ' + d.steps.map((s) => s.step.title).join('; ') : ''),
    eng: () => 'БАНК ЭНЕРГИИ\n' + list(d.bank.map((b) => `${b.k === 'plus' ? '+' : '−'} ${DAYS[dow(b.date)]}: ${b.text}`)),
    ans: () => 'ОТВЕТЫ НА ВОПРОСЫ\n' + list([
      ...WEEK_Q.map((q, i) => [q, text(w, `a${i + 1}`)]).filter(([, a]) => a).map(([q, a]) => `${q}\n${a}\n`),
      ...([1, 2, 3].some((i) => text(w, `p${i}`)) ? [`${PRIORITY_Q}\n` + [1, 2, 3].map((i) => text(w, `p${i}`)).filter(Boolean).map((p, i) => `${i + 1}. ${p}`).join('\n')] : []),
    ]).trim(),
  }
  return [`Разбери мою неделю ${weekLabel(start)} и подскажи, как скорректировать курс.`, ...PARTS.filter(([k]) => on[k]).map(([k]) => T[k]())].join('\n\n')
}
export { weekStart }
