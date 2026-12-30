import type { Rec } from './types'

const open = () =>
  new Promise<IDBDatabase>((ok, no) => {
    const q = indexedDB.open('loom', 1)
    q.onupgradeneeded = () => {
      q.result.createObjectStore('records', { keyPath: 'id' })
      q.result.createObjectStore('meta')
    }
    q.onsuccess = () => ok(q.result)
    q.onerror = () => no(q.error)
    q.onblocked = () => no(new Error('blocked'))
  })
let conn: Promise<IDBDatabase> | null = null
const db = () => {
  conn ??= open().then((d) => {
    d.onclose = () => (conn = null)
    d.onversionchange = () => { d.close(); conn = null }
    return d
  }).catch((e) => { conn = null; throw e })
  return conn
}
const finish = (t: IDBTransaction) =>
  new Promise<void>((ok, no) => {
    t.oncomplete = () => ok()
    t.onabort = t.onerror = () => no(t.error)
  })

export async function load(): Promise<{ recs: Rec[]; meta: Record<string, unknown> }> {
  const t = (await db()).transaction(['records', 'meta'])
  const r = t.objectStore('records').getAll()
  const m = t.objectStore('meta').get('meta')
  await finish(t)
  return { recs: r.result, meta: m.result ?? {} }
}
const run = async (stores: string[], f: (t: IDBTransaction) => void) => {
  let d = await db()
  let t: IDBTransaction
  try { t = d.transaction(stores, 'readwrite') } catch {
    // iPhone может закрыть базу, пока Loom в фоне: открываем заново.
    conn = null
    d = await db()
    t = d.transaction(stores, 'readwrite')
  }
  f(t)
  await finish(t)
}
export const save = (recs: Rec[], meta: unknown | null, clear: boolean) =>
  run(['records', 'meta'], (t) => {
    const s = t.objectStore('records')
    if (clear) s.clear()
    recs.forEach((r) => s.put(r))
    if (meta) t.objectStore('meta').put(meta, 'meta')
  })
