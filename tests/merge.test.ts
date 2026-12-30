import { describe, expect, it } from 'vitest'
import { clampTimes, FileError, parse, serialize } from '../src/data/file'
import { diff, merge, MergeError, tomb, type Recs } from '../src/data/merge'
import { monthPct, streak } from '../src/data/habits'
import { isTomb, type Rec } from '../src/data/types'
import { addDays, weekLabel, weekStart } from '../src/lib/dates'

const NOW = 1_800_000_000_000
const T = (n: number) => NOW - 1e6 + n
const m = (...r: Rec[]): Recs => new Map(r.map((x) => [x.id, x]))
const idea = (id: string, u: number, text = id): Rec => ({ id, type: 'idea', c: T(1), u: T(u), text })
const goal = (u: number, title = 'Цель'): Rec => ({ id: 'g', type: 'goal', c: T(1), u: T(u), title, sphere: 'fin', hz: 'year', archivedOn: null })
const step = (id: string, u: number, done = false): Rec => ({ id, type: 'step', parent: 'g', c: T(1), u: T(u), title: id, date: null, time: null, dur: null, left: false, done, doneOn: null, entryId: null })
const eve = (f: Record<string, [string, number]>): Rec => ({ id: 'evening:2026-12-23', type: 'evening', c: T(1), u: T(Math.max(...Object.values(f).map((x) => x[1]))), date: '2026-12-23', f: Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v[0]])), ft: Object.fromEntries(Object.entries(f).map(([k, v]) => [k, T(v[1])])) })
const eq = (a: Recs, b: Recs) => expect(Object.fromEntries(a)).toEqual(Object.fromEntries(b))
/** Каждый случай проверяем в обе стороны и на повторную загрузку. */
const both = (a: Recs, b: Recs) => {
  const r = merge(a, b, NOW)
  eq(r, merge(b, a, NOW))
  eq(merge(r, b, NOW), r)
  eq(merge(r, a, NOW), r)
  expect(diff(r, merge(r, b, NOW)).total).toBe(0)
  return r
}
const live = (r: Recs, id: string) => { const x = r.get(id); return !!x && !isTomb(x) }

describe('объединение', () => {
  it('складывает новые записи с обеих сторон', () => {
    const r = both(m(idea('a', 1)), m(idea('b', 2)))
    expect([...r.keys()].sort()).toEqual(['a', 'b'])
  })
  it('оставляет более позднюю правку', () => expect(both(m(idea('a', 5, 'новое')), m(idea('a', 2, 'старое'))).get('a')).toMatchObject({ text: 'новое' }))
  it('при равном времени обе стороны выбирают одно и то же', () => { both(m(idea('a', 5, 'x')), m(idea('a', 5, 'y'))) })
  it('сравнивает ответы «Штиля» по отдельности', () => {
    const r = both(m(eve({ plus: ['телефон', 9], q1: ['старое', 1] })), m(eve({ plus: ['компьютер', 3], q1: ['новое', 7], q2: ['ещё', 2] })))
    expect(r.get('evening:2026-12-23')).toMatchObject({ f: { plus: 'телефон', q1: 'новое', q2: 'ещё' } })
  })
  it('не возвращает удалённое из старого файла', () => expect(live(both(m(tomb(idea('a', 1), T(5))), m(idea('a', 1))), 'a')).toBe(false))
  it('оставляет запись, изменённую после удаления', () => expect(live(both(m(tomb(idea('a', 1), T(5))), m(idea('a', 8))), 'a')).toBe(true))
  it('удалённая цель забирает и шаги, о которых второе устройство не знало', () => {
    const r = both(m(tomb(goal(1), T(10)), tomb(step('s1', 1), T(10), true)), m(goal(1), step('s1', 1), step('s2', 5)))
    expect([live(r, 'g'), live(r, 's1'), live(r, 's2')]).toEqual([false, false, false])
  })
  it('возвращает цель целиком, если её шаг меняли позже удаления', () => {
    const del = m(tomb(goal(1), T(10)), tomb(step('s1', 1), T(10), true), tomb(step('s2', 1), T(10), true))
    const kept = m(goal(1), step('s1', 20, true), step('s2', 1))
    const r = both(del, kept)
    expect([live(r, 'g'), live(r, 's1'), live(r, 's2')]).toEqual([true, true, true])
  })
  it('шаг, удалённый отдельно, не возвращается вместе с целью', () => {
    const r = both(m(tomb(goal(1), T(10)), tomb(step('s1', 1), T(4)), tomb(step('s2', 1), T(10), true)), m(goal(1), step('s1', 1), step('s2', 20)))
    expect([live(r, 'g'), live(r, 's1'), live(r, 's2')]).toEqual([true, false, true])
  })
  it('отказывается, если часы спешат или запись разного вида', () => {
    expect(() => merge(m(idea('a', 1)), m({ ...idea('b', 1), u: NOW + 3 * 864e5 }), NOW)).toThrow(MergeError)
    expect(() => merge(m(idea('g', 1)), m(goal(1)), NOW)).toThrow(MergeError)
  })
  it('считает, что изменится', () => {
    const a = m(idea('a', 1), idea('b', 1), idea('c', 1))
    const d = diff(a, merge(a, m(idea('a', 2, 'нов'), tomb(idea('b', 1), T(3)), idea('d', 1), idea('e', 1)), NOW))
    expect(d).toMatchObject({ added: { n: 2, text: '2 идеи' }, changed: { n: 1, text: '1 идея' }, removed: { n: 1 } })
  })
})

describe('файл', () => {
  const kind = (s: string) => { try { parse(s) } catch (e) { return (e as FileError).kind } return 'ok' }
  it('читается обратно без потерь', () => { const a = m(goal(1), step('s1', 2), eve({ plus: ['x', 1] }), tomb(idea('z', 1), T(2))); eq(parse(serialize(a, 'phone', NOW)).recs, a) })
  it('чужой, испорченный и новый файл отличаются', () => {
    const ok = serialize(m(goal(1)), 'phone', NOW)
    expect(kind(ok)).toBe('ok')
    expect(kind('{"a":1}')).toBe('broken')
    expect(kind(ok.slice(0, -9))).toBe('broken')
    expect(kind(ok.replace('"fin"', '"zzz"'))).toBe('broken')
    expect(kind(ok.replace('"format":1', '"format":2'))).toBe('newer')
  })
  it('в памяти об удалении нет текста', () => expect(serialize(m(tomb(idea('a', 1, 'тайна'), T(2))), 'phone', NOW)).not.toContain('тайна'))
  it('замена убирает время из будущего', () => expect(clampTimes(m({ ...idea('a', 1), u: NOW + 1e10 }), NOW).get('a')!.u).toBe(NOW))
})

describe('привычки и даты', () => {
  const t = '2026-12-23' // среда
  const set = (...n: number[]) => new Set(n.map((x) => addDays(t, -x)))
  it('дневная серия не рвётся, пока день не кончился', () => { expect(streak(set(1, 2, 3), 7, t)).toBe(3); expect(streak(set(0, 1, 3), 7, t)).toBe(2); expect(streak(set(2), 7, t)).toBe(0) })
  it('недельная серия считается неделями', () => expect(streak(set(0, 3, 5, 7, 10, 12, 14), 3, t)).toBe(2))
  it('процент считается с первого дня привычки', () => { expect(monthPct(set(1, 2), 7, addDays(t, -4), '2026-12', t)).toBe(50); expect(monthPct(set(), 7, t, '2026-11', t)).toBe(null) })
  it('недели на стыке месяцев и лет', () => { expect(weekStart('2027-01-03')).toBe('2026-12-28'); expect(weekLabel('2026-12-28')).toBe('28 декабря – 3 января'); expect(weekLabel('2026-12-21')).toBe('21–27 декабря') })
})
