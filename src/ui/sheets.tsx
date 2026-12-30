import { CalendarX, ChevronLeft, ChevronRight, Trash2 } from 'lucide-preact'
import { batch } from '@preact/signals'
import { useState } from 'preact/hooks'
import { leave, moveTo, repeatText, setDone, skipDay, stopRepeat, unplan, unskipDay, type Item } from '../data/plan'
import { add, edit, get, now, remove, today } from '../data/store'
import type { Goal, Step } from '../data/types'
import { addDays, dayMonth, dayNum, DAYS, dow, weekDays, weekLabel, weekStart, type Day } from '../lib/dates'
import { catOf, SPHERES, type SphereId } from '../lib/spheres'
import { Badge, Btn, closeSheet, Field, IBtn, Opts, openSheet, Tick, toast } from './kit'

const DURS = [[null, 'Не знаю'], [15, '15 мин'], [30, '30 мин'], [45, '45 мин'], [60, '1 ч'], [90, '1,5 ч'], [120, '2 ч'], [0, 'Своё']] as const
const preset = (m: number | null) => DURS.some(([v]) => v === m)

export const onDay = (d: Day) => `${DAYS[dow(d)].toLowerCase()}, ${dayMonth(d)}`

const dayItems = (start: Day, min?: Day) => weekDays(start).map((d) => ({ v: d, n: <>{DAYS[dow(d)]}<br />{dayNum(d)}</>, label: onDay(d), off: !!min && d < min }))

/** Время и длительность: общая часть обоих окон. */
function useWhen(time: string | null, dur: number | null, defTime: string) {
  const [timed, setTimed] = useState(!!time)
  const [t, setT] = useState(time ?? defTime)
  const [d, setD] = useState(dur)
  const [own, setOwn] = useState(!preset(dur))
  const ui = <>
    <Field label="Время">
      <Opts cols={2} value={timed} onPick={setTimed} items={[{ v: true, n: 'Точное время' }, { v: false, n: 'Без времени' }]} />
      {timed && <input class="inp" type="time" aria-label="Время" value={t} onInput={(e) => setT(e.currentTarget.value)} />}
    </Field>
    <Field label="Длительность, если известна">
      <Opts<number | null> cols={4} value={own ? 0 : d} onPick={(v) => { setOwn(v === 0); if (v !== 0) setD(v) }} items={DURS.map(([v, n]) => ({ v, n }))} />
      {own && <input class="inp" type="number" inputMode="numeric" min={1} max={1440} aria-label="Своя длительность в минутах" placeholder="Сколько минут?" value={d ?? ''} onInput={(e) => setD(Math.min(1440, Math.max(0, Math.round(Number(e.currentTarget.value)))) || null)} />}
    </Field>
  </>
  return { ui, time: timed && t ? t : null, dur: d }
}
const nextHour = () => `${String(Math.min(23, new Date(now.value).getHours() + 1)).padStart(2, '0')}:00`

export const openTask = (date: Day) => openSheet('Новая задача', <TaskForm date={date} />)
export const openItem = (it: Item) => (it.rec.type === 'step' ? openPlan(it.rec) : openSheet('Задача', <TaskForm date={it.date} item={it} />))

type Rep = 'once' | 'daily' | 'weekly' | 'days'
function TaskForm({ date, item }: { date: Day; item?: Item }) {
  const task = item?.rec.type === 'task' ? item.rec : undefined
  const [title, setTitle] = useState(task?.title ?? '')
  const [sphere, setSphere] = useState<SphereId | null>(task?.sphere ?? null)
  const [day, setDay] = useState(date)
  const [start, setStart] = useState(weekStart(date))
  const r0 = task?.repeat
  const [rep, setRep] = useState<Rep>(!r0 ? 'once' : r0.length === 7 ? 'daily' : r0.length === 1 ? 'weekly' : 'days')
  const [days, setDays] = useState<number[]>(r0 ?? [dow(date)])
  const [done, setDoneUi] = useState(!!item?.done)
  const [err, setErr] = useState(false)
  const when = useWhen(task?.time ?? null, task?.dur ?? null, nextHour())

  const submit = (e: Event) => {
    e.preventDefault()
    if (!title.trim()) return setErr(true)
    const repeat = rep === 'once' ? null : rep === 'daily' ? [0, 1, 2, 3, 4, 5, 6] : rep === 'weekly' ? [dow(day)] : [...days].sort()
    const data = { title: title.trim(), sphere, time: when.time, dur: when.dur, repeat }
    if (task) {
      // У повтора дата — это начало. Меняем её, только если выбрали другой день.
      const keep = task.repeat && repeat && day === date
      const cur = get('task', task.id) ?? task
      batch(() => {
        edit(task, { ...data, date: keep ? task.date : day, left: day === date ? cur.left : false, ...(repeat ? { done: false, doneOn: null, entryId: null } : { until: null }) })
        // Повтор стал разовой задачей: отметка этого дня переходит на неё, и наоборот.
        if (task.repeat && !repeat) edit(task, { done, doneOn: done ? today.value : null, entryId: item!.entryId })
        if (!task.repeat && repeat && done) add('mark', { id: `${task.id}:${day}`, parent: task.id, date: day, done: true, doneOn: cur.doneOn, entryId: cur.entryId, skip: false })
      })
    } else {
      add('task', { ...data, date: day, left: false, until: null, done: false, doneOn: null, entryId: null })
      toast(`Добавлено на ${onDay(day)}`)
    }
    closeSheet()
  }
  const del = (f: () => () => void, text: string) => { const undo = f(); closeSheet(); toast(text, undo) }

  return (
    <form class="form" onSubmit={submit}>
      {item && <div class="donerow" style={{ background: catOf(sphere).tint }}><span>{done ? 'Выполнено' : 'Ещё не выполнено'}</span><Tick on={done} color={catOf(sphere).color} label={title} onClick={() => { setDone(item, !done, today.value); setDoneUi(!done) }} /></div>}
      <div><input class={`inp big${err ? ' bad' : ''}`} aria-label="Название задачи" aria-invalid={err} placeholder="Что нужно сделать?" value={title} onInput={(e) => { setTitle(e.currentTarget.value); setErr(false) }} />{err && <p class="err">Напишите, что нужно сделать</p>}</div>
      <Field label="Сфера жизни">
        <div class="spheres">{SPHERES.map((c) => <button type="button" aria-pressed={c.id === sphere} aria-label={c.name} style={c.id === sphere ? { background: c.tint, boxShadow: `inset 0 0 0 2px ${c.color}` } : undefined} onClick={() => setSphere(c.id === sphere ? null : c.id)}><Badge cat={c} s={42} /><span>{c.short}</span></button>)}</div>
      </Field>
      <div class="field" role="group" aria-label="День">
        <div class="between"><span class="lab">{rep === 'once' ? 'День' : 'Начиная с'}</span><span class="mini"><button type="button" aria-label="Прошлая неделя" onClick={() => setStart(addDays(start, -7))}><ChevronLeft size={20} /></button>{weekLabel(start)}<button type="button" aria-label="Следующая неделя" onClick={() => setStart(addDays(start, 7))}><ChevronRight size={20} /></button></span></div>
        <Opts tall cols={7} value={day} onPick={setDay} items={dayItems(start)} />
      </div>
      {when.ui}
      <Field label="Повтор">
        <div class="rep"><Opts<Rep> cols={4} value={rep} onPick={(v) => { setRep(v); if (v === 'days') setDays([dow(day)]) }} items={[{ v: 'once', n: 'Один раз' }, { v: 'daily', n: 'Каждый день' }, { v: 'weekly', n: 'Каждую неделю' }, { v: 'days', n: 'По дням' }]} /></div>
        {rep === 'days' && <Opts cols={7} value={days} onPick={(d) => setDays(days.includes(d) ? (days.length > 1 ? days.filter((x) => x !== d) : days) : [...days, d])} items={DAYS.map((n, v) => ({ v, n }))} />}
        {rep === 'weekly' && <span class="hint">Будет повторяться {repeatText([dow(day)])}</span>}
      </Field>
      <button class="btn l wide" type="submit">{task ? 'Сохранить' : 'Добавить задачу'}</button>
      {task && item && <div class="stack8">
        {task.repeat ? <>
          <Btn kind="soft" icon={CalendarX} wide onClick={() => del(() => { skipDay(item); return () => unskipDay(item) }, 'Убрано только с этого дня')}>Убрать только {onDay(item.date)}</Btn>
          <Btn kind="soft" icon={Trash2} wide onClick={() => del(() => stopRepeat(task, item.date), 'Повтор остановлен')}>Убрать этот день и все следующие</Btn>
        </> : <Btn kind="soft" icon={Trash2} wide onClick={() => del(() => remove(get('task', task.id) ?? task), 'Задача удалена')}>Удалить задачу</Btn>}
      </div>}
    </form>
  )
}

export const openPlan = (s: Step, week?: Day) => { const g = get('goal', s.parent); if (g) openSheet('На какой день?', <PlanForm step={s} goal={g} week={week} />) }
function PlanForm({ step, goal, week }: { step: Step; goal: Goal; week?: Day }) {
  const t = today.value
  const w0 = weekStart(t)
  const was = step.date && !step.left ? step.date : null
  const [start, setStart] = useState(was && was >= w0 ? weekStart(was) : week && week > w0 ? week : w0)
  const [day, setDay] = useState<Day | null>(was)
  const when = useWhen(was ? step.time : null, step.dur, nextHour())
  const cat = catOf(goal.sphere)
  const weeks = [{ v: w0, n: 'Эта неделя' }, { v: addDays(w0, 7), n: 'Следующая' }]
  if (!weeks.some((w) => w.v === start)) weeks.push({ v: start, n: weekLabel(start) })
  return (
    <div class="form">
      <div class="stepcard" style={{ background: cat.tint }}><Badge cat={cat} s={48} /><div><b>{step.title}</b><span>Шаг цели «{goal.title}»</span></div></div>
      <Field label="Неделя"><Opts cols={weeks.length} value={start} onPick={(w) => { setStart(w); setDay(null) }} items={weeks} /></Field>
      <Field label="День"><Opts tall cols={7} value={day ?? ''} onPick={setDay} items={dayItems(start, step.done ? undefined : t)} /></Field>
      {when.ui}
      <Btn size="l" wide onClick={() => { if (!day) return toast('Выберите день'); edit(step, { date: day, time: when.time, dur: when.dur, left: false }); closeSheet(); toast(`Шаг стоит на ${onDay(day)}`) }}>Поставить в план</Btn>
      {was && !step.done && <Btn kind="soft" icon={CalendarX} wide onClick={() => { edit(step, { date: null, time: null }); closeSheet(); toast('Шаг вернулся в запас') }}>Убрать из плана</Btn>}
    </div>
  )
}

/** Перенос невыполненного на другой день: только день, без остального. */
export const openMove = (it: Item) => openSheet('На какой день?', <MoveForm it={it} />)
function MoveForm({ it }: { it: Item }) {
  const w0 = weekStart(today.value)
  const [start, setStart] = useState(dow(today.value) === 6 ? addDays(w0, 7) : w0)
  const cat = catOf(it.sphere)
  return (
    <div class="form">
      <div class="stepcard" style={{ background: cat.tint }}><Badge cat={cat} s={48} /><div><b>{it.title}</b></div></div>
      <Field label="Неделя"><Opts cols={2} value={start} onPick={setStart} items={[{ v: w0, n: 'Эта неделя' }, { v: addDays(w0, 7), n: 'Следующая' }]} /></Field>
      <Field label="День"><Opts tall cols={7} value="" onPick={(d) => { moveTo(it, d); closeSheet(); toast(`Перенесено на ${onDay(d)}`) }} items={dayItems(start, today.value)} /></Field>
    </div>
  )
}
export const lateActions = { move: moveTo, unplan, leave }
export { IBtn }
