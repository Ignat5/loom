import { iso } from '../lib/dates'
import { SPHERE_IDS } from '../lib/spheres'
import type { Recs } from './merge'
import { isTomb, TYPES, type Rec } from './types'

/** Растёт, только когда старый Loom уже не сможет прочитать новый файл. */
export const FORMAT = 1
export type Device = 'phone' | 'computer'
export interface Parsed { recs: Recs; at: number; device: Device }
export class FileError extends Error {
  constructor(public kind: 'broken' | 'newer') { super(kind) }
}

export const fileName = (d: Date, copy = false) => `loom-${iso(d)}${copy ? '-kopiya' : ''}.json`

export const serialize = (recs: Recs, device: Device, now: number) =>
  JSON.stringify({ app: 'loom', format: FORMAT, exportedAt: now, device, records: [...recs.values()] })

const str = (v: unknown): v is string => typeof v === 'string'
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0
const bool = (v: unknown) => typeof v === 'boolean'
const day = (v: unknown) => str(v) && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v)
const clock = (v: unknown) => str(v) && /^([01]\d|2[0-3]):[0-5]\d$/.test(v)
const or = (f: (v: unknown) => boolean) => (v: unknown) => v === null || f(v)
const sphere = (v: unknown) => (SPHERE_IDS as readonly unknown[]).includes(v)
const mins = (v: unknown) => num(v) && v > 0 && v <= 1440
const map = (f: (v: unknown) => boolean) => (v: unknown) => !!v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).every(f)
const week = (v: unknown) => Array.isArray(v) && v.length > 0 && v.every((d) => Number.isInteger(d) && d >= 0 && d <= 6)

const plan = { time: or(clock), dur: or(mins), done: bool, doneOn: or(day), entryId: or(str), left: bool }
const sheet = { date: day, f: map(str), ft: map(num) }
const SHAPE: Record<string, Record<string, (v: unknown) => boolean>> = {
  idea: { text: str },
  task: { ...plan, title: str, sphere: or(sphere), date: day, repeat: or(week), until: or(day) },
  mark: { parent: str, date: day, done: bool, doneOn: or(day), entryId: or(str), skip: bool },
  goal: { title: str, sphere, hz: (v) => v === 'quarter' || v === 'year' || v === 'long', archivedOn: or(day) },
  step: { ...plan, parent: str, title: str, date: or(day) },
  habit: { name: str, icon: str, perWeek: (v) => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= 7 },
  hlog: { parent: str, date: day },
  entry: { cat: (v) => v === 'fuss' || sphere(v), min: mins, note: str, date: day, at: clock },
  evening: sheet,
  week: sheet,
}
const valid = (r: unknown): r is Rec => {
  if (!r || typeof r !== 'object') return false
  const o = r as Record<string, unknown>
  if (!str(o.id) || !o.id || !num(o.c) || !num(o.u) || !TYPES.includes(o.type as never)) return false
  if (o.parent !== undefined && !str(o.parent)) return false
  return isTomb(r as Rec) || Object.entries(SHAPE[o.type as string]).every(([k, f]) => f(o[k]))
}

export function parse(text: string): Parsed {
  let o: any
  try { o = JSON.parse(text.replace(/^\uFEFF/, '')) } catch { throw new FileError('broken') }
  if (!o || o.app !== 'loom' || !num(o.format)) throw new FileError('broken')
  if (o.format > FORMAT) throw new FileError('newer')
  if (!Array.isArray(o.records) || !num(o.exportedAt) || !o.records.every(valid)) throw new FileError('broken')
  const recs: Recs = new Map(o.records.map((r: Rec) => [r.id, r]))
  if (recs.size !== o.records.length) throw new FileError('broken')
  return { recs, at: o.exportedAt, device: o.device === 'phone' ? 'phone' : 'computer' }
}

/** Для полной замены: время правок из будущего прижимаем к текущему, иначе новые правки проигрывали бы старым. */
export const clampTimes = (recs: Recs, now: number): Recs =>
  new Map([...recs].map(([id, r]) => {
    const x = { ...r, u: Math.min(r.u, now), c: Math.min(r.c, now) }
    if ('ft' in x) x.ft = Object.fromEntries(Object.entries(x.ft).map(([k, t]) => [k, Math.min(t, now)]))
    return [id, x as Rec]
  }))
