import { count } from '../lib/format'
import { isTomb, TYPES, type Evening, type Live, type Rec, type Tomb, type Type, type Week } from './types'

export type Recs = Map<string, Rec>
export class MergeError extends Error {}

const DAY = 864e5
const canon = (v: unknown): string =>
  JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x))
/** Содержимое без служебных времён: по нему решаем, изменилась ли запись для человека. */
const content = (r: Rec) => canon({ ...r, u: 0, c: 0, ft: 0 })

const isSheet = (r: Rec): r is Evening | Week => !isTomb(r) && (r.type === 'evening' || r.type === 'week')

function mergeSheet<T extends Evening | Week>(a: T, b: T): T {
  const f: Record<string, string> = {}
  const ft: Record<string, number> = {}
  for (const k of [...new Set([...Object.keys(a.f), ...Object.keys(b.f)])].sort()) {
    const ta = k in a.f ? a.ft[k] ?? 0 : -1
    const tb = k in b.f ? b.ft[k] ?? 0 : -1
    const useA = ta !== tb ? ta > tb : a.f[k] >= b.f[k]
    f[k] = useA ? a.f[k] : b.f[k]
    ft[k] = Math.max(ta, tb)
  }
  return { ...a, c: Math.min(a.c, b.c), u: Math.max(a.u, b.u), f, ft }
}

function pick(a: Rec, b: Rec): Rec {
  if (a.type !== b.type) throw new MergeError('Одна запись имеет разный вид')
  if (isSheet(a) && isSheet(b)) return mergeSheet(a, b as typeof a)
  if (a.u !== b.u) return a.u > b.u ? a : b
  if (isTomb(a) !== isTomb(b)) return isTomb(a) ? a : b
  return canon(a) >= canon(b) ? a : b
}

/** Сводит записи устройства и файла. Порядок сторон на результат не влияет. */
export function merge(local: Recs, file: Recs, now: number): Recs {
  // «Что было позже» решают часы. Если время правки из будущего, честно свести нельзя.
  for (const m of [local, file]) for (const r of m.values()) if (r.u > now + DAY) throw new MergeError('Время правки в будущем')

  const out: Recs = new Map(local)
  for (const [id, r] of file) {
    const mine = local.get(id)
    out.set(id, mine ? pick(mine, r) : r)
  }

  const kids = new Map<string, Rec[]>()
  for (const r of out.values()) if (r.parent) kids.set(r.parent, [...(kids.get(r.parent) ?? []), r])
  const live = (id: string) => [local.get(id), file.get(id)].find((r): r is Live => !!r && !isTomb(r))

  for (const [pid, children] of kids) {
    const parent = out.get(pid)
    if (!parent || !isTomb(parent)) continue
    const later = Math.max(0, ...children.filter((r) => !isTomb(r) && r.u > parent.u).map((r) => r.u))
    const back = later ? live(pid) : undefined
    if (back) {
      // Цель удалили, но позже на другом устройстве меняли её шаги: возвращаем цель целиком.
      out.set(pid, { ...back, u: later })
      for (const r of children) {
        const old = isTomb(r) && r.casc && r.u === parent.u ? live(r.id) : undefined
        if (old) out.set(r.id, { ...old, u: later })
      }
    } else {
      for (const r of children) if (!isTomb(r)) out.set(r.id, tomb(r, Math.max(r.u, parent.u), true))
    }
  }
  return out
}

export const tomb = (r: Rec, u: number, casc = false): Tomb => ({
  id: r.id, type: r.type, c: r.c, u, del: true, ...(r.parent ? { parent: r.parent } : {}), ...(casc ? { casc: true } : {}),
})

const LABEL: Record<Type, (n: number) => string> = {
  entry: (n) => `${n} в «Амнистии»`,
  task: (n) => count(n, 'задача', 'задачи', 'задач'),
  idea: (n) => count(n, 'идея', 'идеи', 'идей'),
  goal: (n) => count(n, 'цель', 'цели', 'целей'),
  step: (n) => count(n, 'шаг цели', 'шага целей', 'шагов целей'),
  habit: (n) => count(n, 'привычка', 'привычки', 'привычек'),
  hlog: (n) => count(n, 'отметка привычки', 'отметки привычек', 'отметок привычек'),
  mark: (n) => count(n, 'отметка повтора', 'отметки повторов', 'отметок повторов'),
  evening: (n) => count(n, 'вечер', 'вечера', 'вечеров'),
  week: (n) => count(n, 'рефлексия', 'рефлексии', 'рефлексий'),
}
export interface Part { n: number; text: string }
export interface Diff { added: Part; changed: Part; removed: Part; total: number }

export function diff(before: Recs, after: Recs): Diff {
  const n = { added: {} as Record<string, number>, changed: {} as Record<string, number>, removed: {} as Record<string, number> }
  for (const [id, r] of after) {
    const old = before.get(id)
    const was = !!old && !isTomb(old)
    const now = !isTomb(r)
    const k = !was && now ? 'added' : was && !now ? 'removed' : was && now && content(old) !== content(r) ? 'changed' : null
    if (k) n[k][r.type] = (n[k][r.type] ?? 0) + 1
  }
  const part = (m: Record<string, number>): Part => {
    const list = TYPES.filter((t) => m[t])
    return { n: list.reduce((s, t) => s + m[t], 0), text: list.map((t) => LABEL[t](m[t])).join(', ') || 'Ничего' }
  }
  const [added, changed, removed] = [part(n.added), part(n.changed), part(n.removed)]
  return { added, changed, removed, total: added.n + changed.n + removed.n }
}

export const summary = (m: Recs) => {
  const all = [...m.values()]
  return { n: all.filter((r) => !isTomb(r)).length, last: all.reduce((x, r) => Math.max(x, r.u), 0) }
}
