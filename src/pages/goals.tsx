import { Archive, CircleCheck, ChevronUp, Pencil, Plus, Trash2 } from 'lucide-preact'
import { useState } from 'preact/hooks'
import { isFree, newStep, progress, stepsOf } from '../data/plan'
import { add, all, edit, remove, today } from '../data/store'
import type { Goal, Horizon, Step } from '../data/types'
import { dayMonthShort, DAYS, dow, weekStart, addDays } from '../lib/dates'
import { count } from '../lib/format'
import { SPHERES, type Cat } from '../lib/spheres'
import { Badge, Btn, Head, IBtn, Ic, LinkBtn, NameInput, phone, route, Tick, toast } from '../ui/kit'
import { openPlan } from '../ui/sheets'

export const HZ: Record<Horizon, { n: string; bg: string }> = { quarter: { n: 'Квартал', bg: '#FFE0CC' }, year: { n: 'Год', bg: '#DCE3FF' }, long: { n: 'Долгосрочно', bg: '#E8DDF6' } }
const goalsOf = (s: Cat) => all('goal').filter((g) => g.sphere === s.id && !g.archivedOn)

export function Goals() {
  const P = phone.value
  const [cur, setCur] = useState<string>(() => SPHERES.find((s) => s.id === route.value[1])?.id ?? (P ? '' : (SPHERES.find((s) => goalsOf(s).length) ?? SPHERES[0]).id))
  const card = (s: Cat) => {
    const g = goalsOf(s)
    const pct = g[0] ? progress(g[0]).pct : 0
    const on = s.id === cur
    return <button type="button" class="scard" aria-pressed={on} style={on ? { background: s.tint, boxShadow: `inset 0 0 0 2px ${s.color}` } : undefined} onClick={() => setCur(s.id)}>
      <span class="sname"><Badge cat={s} />{s.name}</span>
      <span class="sgoal"><span>{g.length ? g[0].title + (g.length > 1 ? ` и ещё ${count(g.length - 1, 'цель', 'цели', 'целей')}` : '') : 'Целей пока нет'}</span>{g.length > 0 && <span class="sbar"><span><i style={{ width: `${pct}%`, background: s.color }} /></span><b>{pct}%</b></span>}</span>
    </button>
  }
  const c = SPHERES.find((s) => s.id === cur)
  const arch = <LinkBtn to="archive/goals" kind="soft" size={P ? undefined : 's'} icon={Archive}>Архив целей</LinkBtn>
  if (P) return <>
    <Head title="Мои цели" sub="Большие цели маленькими шагами" />
    <div class="stack12">{SPHERES.map((s) => s.id === cur
      ? <section class="panel" key={s.id} style={{ background: s.tint }}><button type="button" class="phead" aria-expanded="true" onClick={() => setCur('')}><Badge cat={s} /><span>{s.name}</span><Ic i={ChevronUp} /></button><Panel s={s} /></section>
      : card(s))}</div>
    {arch}
  </>
  return <>
    <Head title="Мои цели" sub="Большие цели маленькими шагами">{arch}</Head>
    <div class="goalcols"><div class="sgrid">{SPHERES.map(card)}</div>
      {c && <section class="panel" key={c.id} style={{ background: c.tint }} aria-label={`Цели: ${c.name}`}><div class="phead"><Badge cat={c} s={52} /><span>{c.name}</span></div><Panel s={c} /></section>}</div>
  </>
}

function Panel({ s }: { s: Cat }) {
  const goals = goalsOf(s)
  const [id, setId] = useState('')
  const [mode, setMode] = useState<'' | 'edit' | 'del' | 'new'>(goals.length ? '' : 'new')
  const g = goals.find((x) => x.id === id) ?? goals[0]
  const form = mode === 'new' || !g
  return <>
    {!form && goals.length > 1 && <div class="switch" role="group" aria-label="Цели этой сферы">{goals.map((x) => <button type="button" aria-pressed={x === g} onClick={() => { setId(x.id); setMode('') }}>{x.title}</button>)}</div>}
    {form ? <NewGoal s={s} cancel={goals.length ? () => setMode('') : undefined} done={(n) => { setId(n.id); setMode('') }} /> : <>
      <Detail key={g.id} g={g} s={s} mode={mode} setMode={setMode} />
      <div class="addgoal"><Btn kind="white" size="s" icon={Plus} onClick={() => setMode('new')}>Новая цель</Btn></div>
    </>}
  </>
}

const HzPick = ({ value, onPick }: { value: Horizon; onPick: (h: Horizon) => void }) => <div class="hz" role="group" aria-label="Срок цели">{(Object.keys(HZ) as Horizon[]).map((h) => <button type="button" aria-pressed={h === value} onClick={() => onPick(h)}>{HZ[h].n}</button>)}</div>

function NewGoal({ s, cancel, done }: { s: Cat; cancel?: () => void; done: (g: Goal) => void }) {
  const [title, setTitle] = useState('')
  const [hz, setHz] = useState<Horizon>('quarter')
  return <form class="stack12" onSubmit={(e) => { e.preventDefault(); if (title.trim()) done(add('goal', { title: title.trim(), sphere: s.id as Goal['sphere'], hz, archivedOn: null })); else toast('Напишите название цели') }}>
    <h3 class="gt">Новая цель</h3>
    <input class="inp white" aria-label="Название цели" placeholder="Чего хочется достичь?" value={title} onInput={(e) => setTitle(e.currentTarget.value)} />
    <HzPick value={hz} onPick={setHz} />
    <div class="acts"><button class="btn s" type="submit">Создать цель</button>{cancel && <Btn kind="white" size="s" onClick={cancel}>Отмена</Btn>}</div>
  </form>
}

function Detail({ g, s, mode, setMode }: { g: Goal; s: Cat; mode: string; setMode: (m: '' | 'edit' | 'del') => void }) {
  const steps = stepsOf(g)
  const p = progress(g)
  const editing = mode === 'edit'
  const [adding, setAdding] = useState(!steps.length)
  const [draft, setDraft] = useState('')
  const addStep = (e: Event) => { e.preventDefault(); if (draft.trim()) { newStep(g.id, draft.trim()); setDraft('') } }
  return <article class="stack18">
    {editing ? <div class="stack12"><NameInput label="Название цели" value={g.title} onText={(title) => edit(g, { title })} /><HzPick value={g.hz} onPick={(hz) => edit(g, { hz })} /></div>
      : <div class="stack10"><div class="gtop"><span class="hzb" style={{ background: HZ[g.hz].bg }}>{HZ[g.hz].n}</span><IBtn i={Pencil} label="Изменить цель" cls="white" onClick={() => setMode('edit')} /><IBtn i={Trash2} label="Удалить цель" cls="white" onClick={() => setMode('del')} /></div><h3 class="gt">{g.title}</h3></div>}
    {mode === 'del' && <div class="confirm" role="alertdialog" aria-label="Удалить цель?"><b>Удалить цель и все её шаги?</b><div class="acts"><Btn size="s" onClick={() => { const undo = remove(g); setMode(''); toast('Цель удалена', undo) }}>Удалить</Btn><Btn kind="soft" size="s" onClick={() => setMode('')}>Оставить</Btn></div></div>}
    <div class="stack8"><div class="between base"><span class="pct">{p.pct}%</span><span class="cnt">{p.all ? `${p.done} из ${count(p.all, 'шага', 'шагов', 'шагов')}` : 'Шагов пока нет'}</span></div><div class="gbar" role="img" aria-label={`Прогресс цели ${p.pct}%`}><i style={{ width: `${p.pct}%`, background: s.color }} /></div></div>
    {p.all > 0 && p.done === p.all && !editing && <div class="confirm"><b class="row10"><Ic i={CircleCheck} c="#3D7D14" />Цель достигнута!</b><Btn size="s" icon={Archive} onClick={() => { edit(g, { archivedOn: today.value }); toast('Цель теперь в архиве', () => edit(g, { archivedOn: null })) }}>Перенести в архив</Btn></div>}
    {steps.length > 0 && <div class="steps">{steps.map((x) => editing
      ? <div key={x.id}><NameInput label="Шаг" value={x.title} onText={(title) => edit(x, { title })} /><IBtn i={Trash2} label={`Удалить шаг: ${x.title}`} cls="white" onClick={() => toast('Шаг удалён', remove(x))} /></div>
      : <StepRow key={x.id} x={x} s={s} />)}</div>}
    {adding ? <form class="stack8" onSubmit={addStep}><input class="inp white" aria-label="Новый шаг" placeholder={steps.length ? 'Какой следующий маленький шаг?' : 'Какой первый маленький шаг?'} value={draft} onInput={(e) => setDraft(e.currentTarget.value)} /><div class="acts"><button class="btn s" type="submit">Добавить шаг</button>{steps.length > 0 && <Btn kind="white" size="s" onClick={() => { setAdding(false); setDraft('') }}>{draft ? 'Отмена' : 'Готово'}</Btn>}</div></form>
      : <button type="button" class="dash" style={{ borderColor: s.color }} onClick={() => setAdding(true)}><Ic i={Plus} s={19} w={2.6} />Добавить шаг</button>}
    {editing && <Btn wide onClick={() => setMode('')}>Готово</Btn>}
  </article>
}

function StepRow({ x, s }: { x: Step; s: Cat }) {
  const w = weekStart(today.value)
  const near = x.date && x.date >= w && x.date <= addDays(w, 6)
  const day = x.date && `${near ? DAYS[dow(x.date)] : dayMonthShort(x.date)}${x.time ? `, ${x.time}` : ''}`
  return <div><Tick on={x.done} color={s.color} label={x.title} onClick={() => edit(x, x.done ? { done: false, doneOn: null } : { done: true, doneOn: today.value })} /><span class={x.done ? 'done' : ''}>{x.title}</span>
    {!x.done && (isFree(x) ? <Btn kind="white" size="s" onClick={() => openPlan(x)}>На неделю</Btn> : <button type="button" class="when" aria-label={`Изменить день: ${day}`} onClick={() => openPlan(x)}>{day}</button>)}</div>
}
