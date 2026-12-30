import { CircleCheck, Minus, Plus, RotateCcw } from 'lucide-preact'
import { useState } from 'preact/hooks'
import { progress } from '../data/plan'
import { evening, eveningDay, filled, firstDay, score, text, week } from '../data/reflect'
import { all, edit, now, today } from '../data/store'
import { addDays, dayMonth, DAYS_FULL, dow, weekLabel, weekStart, type Day } from '../lib/dates'
import { count } from '../lib/format'
import { catOf, SPHERES } from '../lib/spheres'
import { Badge, Btn, go, Head, IBtn, Ic, LinkBtn, Opts, route, toast } from '../ui/kit'
import { HZ } from './goals'

export function Archives() {
  const tab = ['evenings', 'weeks', 'goals'].includes(route.value[1]) ? route.value[1] : 'evenings'
  return <>
    <Head title="Архив" sub="Прошлые записи можно перечитать и дополнить" />
    <Opts cols={3} value={tab} onPick={(v) => go(`archive/${v}`)} items={[{ v: 'evenings', n: 'Вечера' }, { v: 'weeks', n: 'Недели' }, { v: 'goals', n: 'Цели' }]} />
    {tab === 'evenings' ? <Evenings /> : tab === 'weeks' ? <Weeks /> : <Done />}
  </>
}

/** Список от свежего к старому, по 14 штук. */
function Long({ list, row }: { list: Day[]; row: (d: Day) => preact.JSX.Element }) {
  const [n, setN] = useState(14)
  return <div class="stack14">{list.slice(0, n).map(row)}{list.length > n && <Btn kind="soft" onClick={() => setN(n + 14)}>Показать ещё</Btn>}</div>
}
const back = (from: Day, to: Day, step: number) => { const out: Day[] = []; for (let d = from; d >= to; d = addDays(d, -step)) out.push(d); return out }

function Evenings() {
  const cur = eveningDay(now.value)
  const list = back(cur, firstDay(today.value), 1).filter((d) => d !== cur || filled(evening(d)))
  if (!list.length) return <p class="empty">Здесь появятся вечера, которые вы завершите в «Вечернем штиле».</p>
  return <Long list={list} row={(d) => {
    const e = evening(d)
    const title = `${dayMonth(d)}, ${DAYS_FULL[dow(d)].toLowerCase()}`
    if (!filled(e)) return <div class="miss" key={d}><span><b>{title}</b>Этот вечер не заполнен</span><LinkBtn to={`calm/${d}`} size="s">Заполнить</LinkBtn></div>
    return <article class="arch" key={d}><h3>{title}</h3>{(['plus', 'minus'] as const).map((k) => text(e, k) && <p class={k}><Ic i={k === 'plus' ? Plus : Minus} s={20} w={3} />{text(e, k)}</p>)}{!text(e, 'plus') && !text(e, 'minus') && <p>{['q1', 'q2', 'q3', 'q4'].map((k) => text(e, k)).find(Boolean)}</p>}<LinkBtn to={`calm/${d}`} kind="white" size="s">Перечитать</LinkBtn></article>
  }} />
}

function Weeks() {
  const cur = weekStart(today.value)
  const list = back(cur, weekStart(firstDay(today.value)), 7).filter((d) => d !== cur || filled(week(d)))
  if (!list.length) return <p class="empty">Здесь появятся недели из «Воскресной рефлексии».</p>
  return <Long list={list} row={(d) => {
    const w = week(d)
    if (!filled(w)) return <div class="miss" key={d}><span><b>{weekLabel(d)}</b>Эта неделя не заполнена</span><LinkBtn to={`sunday/${d}`} size="s">Заполнить</LinkBtn></div>
    const moves = SPHERES.map((s) => ({ s, a: score(week(addDays(d, -7)), s.id), b: score(w, s.id) })).filter((x) => x.a && x.b && x.a !== x.b).sort((x, y) => Math.abs(y.b - y.a) - Math.abs(x.b - x.a)).slice(0, 3)
    return <article class="arch" key={d}><h3>{weekLabel(d)}</h3>{moves.length > 0 && <p>{moves.map((m) => `${m.s.name}: ${m.a} → ${m.b}`).join(', ')}</p>}{text(w, 'a4') && <p>Главный вывод: {text(w, 'a4')}</p>}<LinkBtn to={`sunday/${d}`} kind="white" size="s">Перечитать</LinkBtn></article>
  }} />
}

function Done() {
  const list = all('goal').filter((g) => g.archivedOn).sort((a, b) => b.archivedOn!.localeCompare(a.archivedOn!))
  if (!list.length) return <p class="empty">Здесь появятся достигнутые цели.</p>
  return <div class="stack14">{list.map((g) => { const c = catOf(g.sphere); const p = progress(g); return <div class="gdone" key={g.id} style={{ background: c.tint }}><Badge cat={c} s={48} /><div><h3>{g.title}</h3><span>{HZ[g.hz].n}, {p.done} из {count(p.all, 'шага', 'шагов', 'шагов')}, {dayMonth(g.archivedOn!)}</span></div><IBtn i={RotateCcw} cls="white" label={`Вернуть в «Мои цели»: ${g.title}`} onClick={() => { edit(g, { archivedOn: null }); toast('Цель снова в «Моих целях»') }} /><Ic i={CircleCheck} s={28} c="#3D7D14" /></div> })}</div>
}
