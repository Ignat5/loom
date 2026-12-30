// Дела дня: обычные задачи, повторы и шаги целей в одном виде.
import { DAYS, dow, EVERY, addDays, type Day } from '../lib/dates'
import type { SphereId } from '../lib/spheres'
import { add, all, edit, get, remove } from './store'
import type { Goal, Mark, Step, Task } from './types'

export interface Item {
  key: string
  title: string
  sphere: SphereId | null
  date: Day
  time: string | null
  dur: number | null
  done: boolean
  entryId: string | null
  rec: Task | Step
  repeat: string
}

export const repeatText = (days: number[]) => (days.length === 7 ? 'каждый день' : days.length === 1 ? EVERY[days[0]] : days.map((d) => DAYS[d].toLowerCase()).join(', '))

const fromTask = (t: Task): Item => ({ key: t.id, title: t.title, sphere: t.sphere, date: t.date, time: t.time, dur: t.dur, done: t.done, entryId: t.entryId, rec: t, repeat: '' })
const fromStep = (s: Step, g: Goal): Item => ({ key: s.id, title: s.title, sphere: g.sphere, date: s.date!, time: s.time, dur: s.dur, done: s.done, entryId: s.entryId, rec: s, repeat: '' })

export const occursOn = (t: Task, d: Day) => !!t.repeat && d >= t.date && (!t.until || d <= t.until) && t.repeat.includes(dow(d))

const byTime = (a: Item, b: Item) => (a.time ?? '99').localeCompare(b.time ?? '99') || a.rec.c - b.rec.c

export function itemsFor(d: Day): Item[] {
  const out: Item[] = []
  for (const t of all('task')) {
    if (!t.repeat) { if (t.date === d) out.push(fromTask(t)) }
    else if (occursOn(t, d)) {
      const m = get('mark', `${t.id}:${d}`)
      if (!m?.skip) out.push({ ...fromTask(t), key: `${t.id}:${d}`, date: d, done: !!m?.done, entryId: m?.entryId ?? null, repeat: repeatText(t.repeat) })
    }
  }
  for (const s of all('step')) {
    const g = s.date === d && get('goal', s.parent)
    if (g) out.push(fromStep(s, g))
  }
  return out.sort(byTime)
}

/** Невыполненное из прошлых дней. Повторы не спрашиваем: они и так появятся снова. */
export function overdue(today: Day): Item[] {
  const late = (x: Task | Step) => !x.done && !x.left && !!x.date && x.date < today
  return [
    ...all('task').filter((t) => !t.repeat && late(t)).map(fromTask),
    ...all('step').filter(late).flatMap((s) => { const g = get('goal', s.parent); return g && !g.archivedOn ? [fromStep(s, g)] : [] }),
  ].sort((a, b) => a.date.localeCompare(b.date) || byTime(a, b))
}

function mark(it: Item, patch: Partial<Mark>) {
  const id = `${it.rec.id}:${it.date}`
  const m = get('mark', id)
  if (m) edit(m, patch)
  else add('mark', { id, parent: it.rec.id, date: it.date, done: false, doneOn: null, entryId: null, skip: false, ...patch })
}
const patchItem = (it: Item, p: { done?: boolean; doneOn?: Day | null; entryId?: string | null }) =>
  it.repeat ? mark(it, p) : it.rec.type === 'task' ? edit(it.rec, p) : edit(it.rec, p)

export const setDone = (it: Item, done: boolean, today: Day) => patchItem(it, { done, doneOn: done ? today : null })
export const setEntry = (it: Item, entryId: string) => patchItem(it, { entryId })
export const skipDay = (it: Item) => mark(it, { skip: true })
export const unskipDay = (it: Item) => mark(it, { skip: false })
/** Завершает повтор накануне дня. Прошлые дни остаются как были. */
export const stopRepeat = (t: Task, d: Day) => { if (d <= t.date) return remove(t); edit(t, { until: addDays(d, -1) }); return () => edit(t, { until: t.until }) }

export const moveTo = (it: Item, date: Day) => (it.rec.type === 'task' ? edit(it.rec, { date, left: false }) : edit(it.rec, { date, left: false }))
export const leave = (it: Item) => (it.rec.type === 'task' ? edit(it.rec, { left: true }) : edit(it.rec, { left: true }))
/** Задача становится мыслью, шаг цели возвращается в запас. */
export const unplan = (it: Item) => {
  if (it.rec.type === 'step') return edit(it.rec, { date: null, time: null, left: false })
  add('idea', { text: it.title })
  remove(it.rec)
}

export const isFree = (s: Step) => !s.done && (!s.date || s.left)
/** Шаги целей, которым ещё не назначен день. */
export const stock = () => all('step').flatMap((s) => { const g = get('goal', s.parent); return g && !g.archivedOn && isFree(s) ? [{ step: s, goal: g }] : [] })

export const stepsOf = (g: Goal) => all('step').filter((s) => s.parent === g.id)
export const progress = (g: Goal) => {
  const s = stepsOf(g)
  const done = s.filter((x) => x.done).length
  return { done, all: s.length, pct: s.length ? Math.round((done / s.length) * 100) : 0 }
}
export const newStep = (parent: string, title: string) =>
  add('step', { parent, title, date: null, time: null, dur: null, left: false, done: false, doneOn: null, entryId: null })
