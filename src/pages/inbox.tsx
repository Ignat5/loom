import { batch, signal } from '@preact/signals'
import { CalendarPlus, Check, Target } from 'lucide-preact'
import { useState } from 'preact/hooks'
import { newStep } from '../data/plan'
import { add, all, remove, today } from '../data/store'
import type { Idea } from '../data/types'
import { addDays, dayMonthShort, DAYS, dow, stamp } from '../lib/dates'
import { catOf } from '../lib/spheres'
import { Area, Badge, Btn, Head, LinkBtn, toast } from '../ui/kit'
import { onDay } from '../ui/sheets'

/** Недописанная мысль не пропадает, если заглянуть в другой раздел. */
const park = signal('')
export function Inbox() {
  const draft = park.value
  const setDraft = (v: string) => { park.value = v }
  const save = () => { if (draft.trim()) { add('idea', { text: draft.trim() }); setDraft('') } }
  const ideas = [...all('idea')].reverse()
  return <>
    <Head title="Коробка идей" sub="Быстрая парковка мыслей. Разобрать можно потом." />
    <form class="park" onSubmit={(e) => { e.preventDefault(); save() }} onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) save() }}>
      <Area label="Новая мысль" placeholder="Что пришло в голову? Запиши и отпусти..." value={draft} onText={setDraft} min={100} />
      <button class="btn" type="submit">Сохранить</button>
    </form>
    <div class="stack14">
      {ideas.map((i) => <Card key={i.id} idea={i} />)}
      {!ideas.length && <p class="empty">Здесь пусто. Все мысли разобраны.</p>}
    </div>
  </>
}

function Card({ idea }: { idea: Idea }) {
  const [open, setOpen] = useState<'' | 'plan' | 'goal'>('')
  const flip = (o: 'plan' | 'goal') => setOpen(open === o ? '' : o)
  const goals = all('goal').filter((g) => !g.archivedOn)
  const turn = (text: string, make: () => () => void) => {
    let undo = () => {}
    batch(() => { const back = make(); const un = remove(idea); undo = () => batch(() => { back(); un() }) })
    toast(text, undo)
  }
  return (
    <article class="card">
      <div><p class="idea-t">{idea.text}</p><span class="sub">{stamp(idea.c, today.value)}</span></div>
      <div class="acts">
        <Btn kind="soft" size="s" icon={CalendarPlus} class={open === 'plan' ? 'on' : ''} aria-expanded={open === 'plan'} onClick={() => flip('plan')}>В план</Btn>
        <Btn kind="soft" size="s" icon={Target} class={open === 'goal' ? 'on' : ''} aria-expanded={open === 'goal'} onClick={() => flip('goal')}>К цели</Btn>
        <Btn kind="soft" size="s" icon={Check} onClick={() => turn('Убрано из «Коробки идей»', () => () => {})}>Готово / Удалить</Btn>
      </div>
      {open === 'plan' && <div class="field"><span class="lab">На какой день поставить?</span><div class="daygrid">{Array.from({ length: 7 }, (_, n) => addDays(today.value, n)).map((d) => (
        <button type="button" class="opt tall" onClick={() => turn(`Поставлено на ${onDay(d)}`, () => { const t = add('task', { title: idea.text, sphere: null, date: d, time: null, dur: null, left: false, repeat: null, until: null, done: false, doneOn: null, entryId: null }); return () => remove(t) })}>{DAYS[dow(d)]}<small>{dayMonthShort(d)}</small></button>
      ))}</div></div>}
      {open === 'goal' && <div class="field"><span class="lab">К какой цели добавить шаг?</span>
        {goals.length ? <div class="acts left">{goals.map((g) => { const c = catOf(g.sphere); return <button type="button" class="goalchip" style={{ background: c.tint }} onClick={() => turn(`Новый шаг цели «${g.title}»`, () => { const s = newStep(g.id, idea.text); return () => remove(s) })}><Badge cat={c} s={36} />{g.title}</button> })}</div>
          : <div class="acts left"><span class="sub">Целей пока нет.</span><LinkBtn to="goals" kind="soft" size="s">Поставить цель</LinkBtn></div>}
      </div>}
    </article>
  )
}
