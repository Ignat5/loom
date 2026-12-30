import { batch, signal } from '@preact/signals'
import { iso, type Day } from '../lib/dates'
import * as idb from './idb'
import { tomb, type Recs } from './merge'
import { isTomb, type Evening, type Live, type Of, type Rec, type Type, type Week } from './types'

export interface Meta { lastDownload: number | null; lastUpload: number | null; snooze: Day | null; installSeen: boolean }

const recs: { map: Recs } = { map: new Map() }
const version = signal(0)
export const meta = signal<Meta>({ lastDownload: null, lastUpload: null, snooze: null, installSeen: false })
export const saveFailed = signal(false)
export const now = signal(Date.now())
export const today = signal<Day>(iso(new Date()))

let cache = new Map<Type, Live[]>()
const bump = () => { cache = new Map(); version.value++ }

// ---- Сохранение. Память — главное, база догоняет сразу после правки.
let dirty = new Set<string>()
let dirtyMeta = false
let clear = false
let timer: ReturnType<typeof setTimeout> | undefined
let writing: Promise<void> = Promise.resolve()
const tabs = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('loom')

export function flush(): Promise<void> {
  clearTimeout(timer)
  timer = undefined
  writing = writing.then(async () => {
    if (!dirty.size && !dirtyMeta && !clear) return
    const ids = dirty
    const [wasMeta, wasClear] = [dirtyMeta, clear]
    const list = (wasClear ? [...recs.map.values()] : [...ids].map((id) => recs.map.get(id)!)).filter(Boolean)
    dirty = new Set()
    dirtyMeta = clear = false
    try {
      await idb.save(list, wasMeta ? meta.value : null, wasClear)
      saveFailed.value = false
      tabs?.postMessage({ recs: list, meta: wasMeta ? meta.value : null, clear: wasClear })
    } catch (e) {
      console.error('Loom: не удалось сохранить', e)
      ids.forEach((id) => dirty.add(id))
      dirtyMeta ||= wasMeta
      clear ||= wasClear
      saveFailed.value = true
      timer ??= setTimeout(flush, 5000)
    }
  })
  return writing
}
const later = () => { timer ??= setTimeout(flush, 60) }

export async function start() {
  try {
    const d = await idb.load()
    recs.map = new Map(d.recs.map((r) => [r.id, r]))
    meta.value = { ...meta.value, ...d.meta }
  } catch (e) {
    console.error('Loom: база недоступна', e)
    saveFailed.value = true
  }
  bump()
  if (tabs) tabs.onmessage = (e) => batch(() => {
    if (e.data.clear) recs.map = new Map()
    for (const r of e.data.recs as Rec[]) recs.map.set(r.id, r)
    if (e.data.meta) meta.value = e.data.meta
    bump()
  })
  const tick = () => { now.value = Date.now(); today.value = iso(new Date()) }
  setInterval(tick, 20000)
  addEventListener('visibilitychange', () => (document.hidden ? flush() : tick()))
  addEventListener('pagehide', () => flush())
}

// ---- Чтение
export const all = <T extends Type>(type: T): Of<T>[] => {
  version.value
  let list = cache.get(type)
  if (!list) {
    list = [...recs.map.values()].filter((r): r is Live => r.type === type && !isTomb(r)).sort((a, b) => a.c - b.c)
    cache.set(type, list)
  }
  return list as Of<T>[]
}
export const get = <T extends Type>(type: T, id: string | null | undefined): Of<T> | undefined => {
  version.value
  const r = id ? recs.map.get(id) : undefined
  return r && !isTomb(r) && r.type === type ? (r as Of<T>) : undefined
}
export const snapshot = (): Recs => { version.value; return new Map(recs.map) }

// ---- Запись
export const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('')
const stampFor = (id: string) => Math.max(Date.now(), (recs.map.get(id)?.u ?? 0) + 1)
const write = (r: Rec) => { recs.map.set(r.id, r); dirty.add(r.id); bump(); later() }

type New<T extends Type> = Omit<Of<T>, 'id' | 'c' | 'u' | 'type'> & { id?: string }
let lastC = 0
export function add<T extends Type>(type: T, data: New<T>): Of<T> {
  const id = data.id ?? uid()
  lastC = Math.max(Date.now(), lastC + 1)
  const r = { ...data, id, type, c: lastC, u: stampFor(id) } as unknown as Of<T>
  write(r)
  return r
}
export function edit<T extends Type>(r: Of<T>, patch: Partial<Of<T>>) {
  const cur = get(r.type, r.id)
  if (cur) write({ ...cur, ...patch, u: stampFor(r.id) } as Rec)
}
/** Удаляет запись вместе с дочерними. Возвращает отмену. */
export function remove(r: Live): () => void {
  const kids = [...recs.map.values()].filter((k): k is Live => k.parent === r.id && !isTomb(k))
  const u = Math.max(...[r, ...kids].map((x) => stampFor(x.id)))
  batch(() => { write(tomb(r, u)); kids.forEach((k) => write(tomb(k, u, true))) })
  return () => batch(() => [r, ...kids].forEach((x) => write({ ...x, u: stampFor(x.id) })))
}
export function setField(type: 'evening' | 'week', date: Day, key: string, value: string) {
  const id = `${type}:${date}`
  const cur = get(type, id) ?? ({ id, type, c: Date.now(), u: 0, date, f: {}, ft: {} } as unknown as Evening | Week)
  if ((cur.f[key] ?? '') === value) return
  const t = Math.max(Date.now(), (cur.ft[key] ?? 0) + 1)
  write({ ...cur, u: Math.max(cur.u, t), f: { ...cur.f, [key]: value }, ft: { ...cur.ft, [key]: t } } as Rec)
}
export const setMeta = (m: Partial<Meta>) => { meta.value = { ...meta.value, ...m }; dirtyMeta = true; later() }
/** Меняет все записи разом: после объединения, замены или их отмены. */
export function replaceAll(m: Recs) {
  recs.map = new Map(m)
  clear = true
  bump()
  return flush()
}
