import { Minus, Pencil, Plus, Trash2 } from 'lucide-preact'
import { useRef, useState } from 'preact/hooks'
import { freqText, stats, toggle } from '../data/habits'
import { add, all, edit, remove, today } from '../data/store'
import type { Habit } from '../data/types'
import { dayMonth, dayNum, DAYS, dow, monthDays, MON_NOM, shiftMonth, type Day } from '../lib/dates'
import { Btn, closeSheet, Field, Head, IBtn, Ic, NameInput, openSheet, Opts, Pager, phone, toast } from '../ui/kit'
import { guessIcon, habitIcon, HABIT_ICONS, HABIT_ICON_NAMES, type HabitIcon } from '../ui/habiticons'

const Dot = ({ h }: { h: Habit }) => <span class="badge" style={{ width: '44px', height: '44px', background: '#6CC930' }}><Ic i={habitIcon(h.icon)} s={23} w={2.4} c="#fff" /></span>

export function Habits() {
  const t = today.value
  const [ym, setYm] = useState(t.slice(0, 7))
  const form = useRef<HTMLElement>(null)
  const P = phone.value
  const habits = all('habit')
  const [y, m] = ym.split('-').map(Number)
  const days = monthDays(ym)
  const toForm = () => { form.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); form.current?.querySelector('input')?.focus({ preventScroll: true }) }
  const btn = <Btn icon={Plus} wide={P} onClick={toForm}>Новая привычка</Btn>
  const change = (h: Habit) => openSheet('Привычка', <EditHabit h={h} />)
  const cell = (h: Habit, d: Day, on: boolean, cls: string, inner?: number) => <button type="button" disabled={d > t} class={`${cls}${on ? ' on' : ''}${d === t ? ' now' : ''}`} aria-pressed={on} aria-label={`${h.name}, ${dayMonth(d)}`} onClick={() => toggle(h, d)}>{inner}</button>

  return <>
    <Head title="Привычки" sub="Пара пропусков ничего не портит">{!P && btn}</Head>
    {P && btn}
    {habits.length > 0 && <>
      <Pager label={`${MON_NOM[m - 1]} ${y}`} prev="Прошлый месяц" next="Следующий месяц" onPrev={() => setYm(shiftMonth(ym, -1))} onNext={() => setYm(shiftMonth(ym, 1))} />
      {P ? <div class="stack14">{habits.map((h) => { const s = stats(h, ym, t); return <article class="box" key={h.id}>
        <div class="row12"><Dot h={h} /><div class="hn"><h3>{h.name}</h3><span class="sub">{freqText(h.perWeek)}</span></div><IBtn i={Pencil} cls="white" label={`Изменить привычку: ${h.name}`} onClick={() => change(h)} /></div>
        <div class="hstat"><div><b>{s.streak}</b><span>подряд</span></div><div><b>{s.pct}</b><span>за месяц</span></div></div>
        <div class="cal">{DAYS.map((d) => <span>{d}</span>)}{days.map((d, i) => <div style={i ? undefined : { gridColumnStart: dow(d) + 1 }}>{cell(h, d, s.on.has(d), 'calday', dayNum(d))}</div>)}</div>
      </article> })}</div>
        : <div class="tablewrap"><table class="habits-t"><thead><tr><th scope="col" class="n">Привычка</th>{days.map((d) => <th scope="col"><span class={d === t ? 'now' : ''}>{dayNum(d)}</span></th>)}<th scope="col" class="s">Серия</th><th scope="col" class="p">За месяц</th></tr></thead>
          <tbody>{habits.map((h) => { const s = stats(h, ym, t); return <tr key={h.id}><th scope="row"><button type="button" class="hbtn" aria-label={`Изменить привычку: ${h.name}`} onClick={() => change(h)}><Dot h={h} /><span><b>{h.name}</b><small>{freqText(h.perWeek)}</small></span></button></th>{days.map((d) => <td>{cell(h, d, s.on.has(d), 'hdot')}</td>)}<td class="s">{s.streak} подряд</td><td class="p">{s.pct}</td></tr> })}</tbody></table></div>}
    </>}
    {!habits.length && <p class="empty">Привычек пока нет. Начните с одной, самой простой.</p>}
    <section class="box newhabit" ref={form}><NewHabit /></section>
  </>
}

function Freq({ n, set, white }: { n: number; set: (n: number) => void; white?: boolean }) {
  return <Field label="Как часто"><div class={white ? 'onwhite' : ''}><Opts cols={2} value={n === 7} onPick={(d) => set(d ? 7 : 3)} items={[{ v: true, n: 'Каждый день' }, { v: false, n: 'Несколько раз в неделю' }]} /></div>
    {n < 7 && <div class="stepper big"><IBtn i={Minus} label="Меньше" cls={white ? 'white' : ''} onClick={() => set(Math.max(1, n - 1))} /><span>{freqText(n)}</span><IBtn i={Plus} label="Больше" cls={white ? 'white' : ''} onClick={() => set(Math.min(6, n + 1))} /></div>}</Field>
}
function NewHabit() {
  const [name, setName] = useState('')
  const [n, setN] = useState(7)
  return <form class="form" onSubmit={(e) => { e.preventDefault(); const v = name.trim(); if (!v) return toast('Напишите название привычки'); add('habit', { name: v, perWeek: n, icon: guessIcon(v) }); setName(''); setN(7); toast(`Новая привычка: ${v}`) }}>
    <h2>Новая привычка</h2>
    <Field label="Название"><input class="inp white" aria-label="Название привычки" placeholder="Например: стакан воды утром" value={name} onInput={(e) => setName(e.currentTarget.value)} /></Field>
    <Freq n={n} set={setN} white />
    <button class="btn fit" type="submit">Добавить привычку</button>
  </form>
}
function EditHabit({ h: h0 }: { h: Habit }) {
  const h = all('habit').find((x) => x.id === h0.id)
  const [sure, setSure] = useState(false)
  if (!h) return null
  return <div class="form">
    <Field label="Название"><div class="ongrey"><NameInput label="Название привычки" value={h.name} onText={(name) => edit(h, { name })} /></div></Field>
    <Freq n={h.perWeek} set={(perWeek) => edit(h, { perWeek })} />
    <Field label="Значок"><div class="icons">{(Object.keys(HABIT_ICONS) as HabitIcon[]).map((k) => <button type="button" aria-label={HABIT_ICON_NAMES[k]} aria-pressed={h.icon === k} onClick={() => edit(h, { icon: k })}><Ic i={HABIT_ICONS[k]} s={24} /></button>)}</div></Field>
    <Btn size="l" wide onClick={closeSheet}>Готово</Btn>
    {sure ? <div class="confirm grey" role="alertdialog" aria-label="Удалить привычку?"><b>Удалить привычку и все её отметки?</b><div class="acts"><Btn size="s" onClick={() => { const undo = remove(h); closeSheet(); toast('Привычка удалена', undo) }}>Удалить</Btn><Btn kind="white" size="s" onClick={() => setSure(false)}>Оставить</Btn></div></div>
      : <Btn kind="soft" icon={Trash2} wide onClick={() => setSure(true)}>Удалить привычку</Btn>}
  </div>
}
