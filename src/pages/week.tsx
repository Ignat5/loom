import { ChevronDown, GripVertical, Plus, Repeat } from 'lucide-preact'
import { useState } from 'preact/hooks'
import { itemsFor, stock, type Item } from '../data/plan'
import { priorities } from '../data/reflect'
import { all, edit, get, today } from '../data/store'
import { addDays, dayNum, DAYS, DAYS_FULL, dow, weekDays, weekLabel, weekStart, type Day } from '../lib/dates'
import { catOf } from '../lib/spheres'
import { Badge, Btn, Head, IBtn, Ic, LinkBtn, Pager, phone, toast } from '../ui/kit'
import { onDay, openItem, openPlan, openTask } from '../ui/sheets'

export function Week() {
  const t = today.value
  const def = addDays(weekStart(t), dow(t) === 6 ? 7 : 0)
  const [start, setStart] = useState(def)
  const [more, setMore] = useState(false)
  const [over, setOver] = useState<Day | null>(null)
  const P = phone.value
  const pr = priorities(start)
  const steps = stock()
  const LIMIT = P ? 3 : 12

  const drop = (d: Day) => (e: DragEvent) => {
    e.preventDefault()
    setOver(null)
    const id = e.dataTransfer?.getData('text/loom')
    const rec = get('step', id) ?? get('task', id)
    if (!rec || rec.date === d) return
    if (rec.type === 'step') edit(rec, { date: d, left: false, ...(rec.date && !rec.left ? {} : { time: null }) })
    else edit(rec, { date: d, left: false })
    toast(`Поставлено на ${onDay(d)}`)
  }
  const drag = (id: string) => ({ draggable: true, onDragStart: (e: DragEvent) => { e.dataTransfer!.setData('text/loom', id); e.dataTransfer!.effectAllowed = 'move' } })
  const pager = <Pager label={weekLabel(start)} prev="Прошлая неделя" next="Следующая неделя" onPrev={() => setStart(addDays(start, -7))} onNext={() => setStart(addDays(start, 7))} />
  const label = (i: Item) => `${i.title}${i.time ? `, ${i.time}` : ''}${i.done ? ', выполнено' : ''}`

  return <>
    <Head title="План недели" sub={P ? undefined : 'В воскресенье здесь сразу откроется следующая неделя'}>{!P && pager}</Head>
    {P && pager}
    <section class="stack14"><h2>Три главных приоритета</h2>
      {pr.length ? <div class="prios">{pr.map((p, i) => <div><i>{i + 1}</i><span>{p}</span></div>)}</div>
        : <div class="emptybox"><span>Приоритеты появятся здесь из воскресной рефлексии прошлой недели</span><LinkBtn to={`sunday/${addDays(start, -7)}`} kind="white" size="s">Записать приоритеты</LinkBtn></div>}
    </section>
    <section class="box">
      <div><h2>Запас шагов из целей</h2><span class="sub">{!steps.length ? (all('step').length ? 'Все шаги целей уже в плане или выполнены' : 'Здесь появятся шаги, которые вы добавите в «Мои цели»') : P ? 'Шаги, которым ещё не назначен день' : 'Перетащите шаг на нужный день или нажмите на него'}</span></div>
      {steps.length > 0 && (P
        ? <div class="stack12">{(more ? steps : steps.slice(0, LIMIT)).map(({ step, goal }) => <div class="stockrow"><Badge cat={catOf(goal.sphere)} s={40} /><span>{step.title}</span><Btn kind="white" size="s" onClick={() => openPlan(step, start)}>Выбрать день</Btn></div>)}</div>
        : <div class="chips">{(more ? steps : steps.slice(0, LIMIT)).map(({ step, goal }) => <button type="button" {...drag(step.id)} onClick={() => openPlan(step, start)}><Ic i={GripVertical} s={18} c="#5A606C" /><Badge cat={catOf(goal.sphere)} s={34} />{step.title}</button>)}</div>)}
      {steps.length > LIMIT && <Btn kind="ghost" size="s" icon={ChevronDown} class={more ? 'flip' : ''} onClick={() => setMore(!more)}>{more ? 'Свернуть' : `Показать ещё ${steps.length - LIMIT}`}</Btn>}
    </section>
    {P ? <div class="stack28">{weekDays(start).map((d) => <section class="stack10">
      <div class="dayhead"><h3>{DAYS_FULL[dow(d)]}, {dayNum(d)}{d === t && <span class="now">сегодня</span>}</h3><IBtn i={Plus} label={`Добавить задачу на ${onDay(d)}`} onClick={() => openTask(d)} /></div>
      {itemsFor(d).map((i) => { const c = catOf(i.sphere); return <button type="button" class="wrow" style={{ background: c.tint }} aria-label={label(i)} onClick={() => openItem(i)}><Badge cat={c} s={40} /><span class={i.done ? 'done' : ''}>{i.title}</span>{i.repeat && <Ic i={Repeat} s={16} c="#5A606C" />}{i.time && <b>{i.time}</b>}</button> })}
    </section>)}</div>
      : <div class="week">{weekDays(start).map((d) => <section class={`${d === t ? 'cur' : ''}${over === d ? ' over' : ''}`} onDragOver={(e) => { e.preventDefault(); if (over !== d) setOver(d) }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null) }} onDrop={drop(d)}>
        <div class="wh"><h3>{DAYS[dow(d)]}</h3><span>{dayNum(d)}</span></div>
        {itemsFor(d).map((i) => { const c = catOf(i.sphere); return <button type="button" class="wcard" style={{ background: c.tint }} aria-label={label(i)} {...(i.repeat ? {} : drag(i.rec.id))} onClick={() => openItem(i)}><span class="wtop"><Badge cat={c} s={28} /><b>{i.time ?? ''}</b>{i.repeat && <Ic i={Repeat} s={14} c="#5A606C" />}</span><span class={i.done ? 'done' : ''}>{i.title}</span></button> })}
        <button type="button" class="addday" onClick={() => openTask(d)}><Ic i={Plus} s={17} />Задача</button>
      </section>)}</div>}
  </>
}
