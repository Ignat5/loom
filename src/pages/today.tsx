import { ChevronDown, Hourglass, Minus, Plus } from 'lucide-preact'
import { useState } from 'preact/hooks'
import { toggle, isOn } from '../data/habits'
import { itemsFor, overdue, setDone, setEntry, type Item } from '../data/plan'
import { add, all, get, meta, now, setMeta, snapshot, today } from '../data/store'
import { summary } from '../data/merge'
import { download } from '../data/transfer'
import { dayMonth, DAYS_FULL, diffDays, dow, hhmm, iso, parse } from '../lib/dates'
import { count, fmtMin } from '../lib/format'
import { CATS, catOf, type CatId } from '../lib/spheres'
import { habitIcon } from '../ui/habiticons'
import { Badge, Btn, Head, IBtn, Ic, LinkBtn, Tick, toast } from '../ui/kit'
import { lateActions, openItem, openMove, openTask } from '../ui/sheets'

const CALM = ['Фокус на главном, без суеты', 'Одно дело за раз', 'Достаточно сделать важное', 'Спокойно, шаг за шагом', 'Сегодня можно не успеть всё', 'Меньше спешки, больше внимания', 'Паузы тоже часть дня']

export function Today() {
  const t = today.value
  const [asking, setAsking] = useState<string | null>(null)
  const items = itemsFor(t)
  const timed = items.filter((i) => i.time)
  const free = items.filter((i) => !i.time)
  const habits = all('habit')
  const late = overdue(t)[0]
  const row = (i: Item) => <Row key={i.key} it={i} asking={asking === i.key} ask={(on) => setAsking(on ? i.key : null)} />
  return <>
    <Head title={`${DAYS_FULL[dow(t)]}, ${dayMonth(t)}`} sub={CALM[Math.floor(parse(t).getTime() / 864e5) % CALM.length]}><IBtn i={Plus} label="Новая задача" cls="acc xl" onClick={() => openTask(t)} /></Head>
    <CopyTip />
    {late && <Late key={late.key} it={late} />}
    <section class="stack14">
      <h2>Привычки</h2>
      {habits.length ? <div class="habits">{habits.map((h) => { const on = isOn(h, t); return <button type="button" class={on ? 'on' : ''} aria-pressed={on} onClick={() => toggle(h, t)}><span><Ic i={habitIcon(h.icon)} s={24} /></span>{h.name}</button> })}</div>
        : <div class="emptybox"><span>Привычек пока нет</span><LinkBtn to="habits" kind="white" size="s" icon={Plus}>Новая привычка</LinkBtn></div>}
    </section>
    <section class="stack14">
      <h2>Задачи на сегодня</h2>
      {timed.length > 0 && <div class="tline">{timed.map(row)}</div>}
      {!timed.length && <div class="emptybox"><span>{free.length ? 'Дел с точным временем нет' : 'На сегодня ничего не запланировано'}</span><Btn kind="white" size="s" icon={Plus} onClick={() => openTask(t)}>Добавить задачу</Btn></div>}
    </section>
    {free.length > 0 && <section class="stack14"><h2>Без точного времени</h2><div class="stack12">{free.map(row)}</div></section>}
  </>
}

function CopyTip() {
  const { n, last } = summary(snapshot())
  const m = meta.value
  const t = today.value
  if (!n || m.snooze === t || last <= (m.lastDownload ?? 0)) return null
  const from = m.lastDownload ?? Math.min(...[...snapshot().values()].map((r) => r.c || Infinity))
  const days = diffDays(t, iso(new Date(from)))
  if (now.value - from < 7 * 864e5) return null
  return (
    <section class="tip" aria-label="Копия данных">
      <span><b>Сохраните копию данных</b>{m.lastDownload ? `Последний раз вы скачивали файл ${count(days, 'день', 'дня', 'дней')} назад` : 'Вы ещё ни разу не скачивали файл с записями'}</span>
      <div><Btn size="s" onClick={async () => { if (await download()) toast('Файл с записями готов') }}>Скачать</Btn><Btn kind="white" size="s" onClick={() => setMeta({ snooze: t })}>Позже</Btn></div>
    </section>
  )
}

function Late({ it }: { it: Item }) {
  const t = today.value
  const y = diffDays(t, it.date) === 1
  const step = it.rec.type === 'step'
  return (
    <section class="late" aria-label="Невыполненная задача">
      <div class="row14"><Badge cat={catOf(it.sphere)} /><div><span>{y ? 'Вчера осталось несделанным' : `Осталось несделанным ${dayMonth(it.date)}`}</span><b>{it.title}</b></div></div>
      <div class="acts">
        <Btn size="s" onClick={() => lateActions.move(it, t)}>На сегодня</Btn>
        <Btn kind="white" size="s" onClick={() => openMove(it)}>На другой день</Btn>
        <Btn kind="white" size="s" onClick={() => { lateActions.unplan(it); toast(step ? 'Шаг вернулся в запас шагов' : 'Задача теперь в «Коробке идей»') }}>{step ? 'В запас шагов' : 'В Коробку идей'}</Btn>
        <Btn kind="white" size="s" onClick={() => lateActions.leave(it)}>{y ? 'Оставить во вчера' : 'Оставить в том дне'}</Btn>
      </div>
    </section>
  )
}

function Row({ it, asking, ask }: { it: Item; asking: boolean; ask: (on: boolean) => void }) {
  const cat = catOf(it.sphere)
  const entry = get('entry', it.entryId)
  const sub = [it.sphere && cat.name, it.dur && fmtMin(it.dur), it.rec.type === 'step' && 'шаг цели', it.repeat].filter(Boolean).join(', ')
  return (
    <div class={`trow${it.time ? ' timed' : ''}`}>
      {it.time ? <>
        <span class="tm">{it.time}</span>
        <div class="rail"><span style={{ background: cat.color, height: `${Math.min(150, Math.max(66, 34 + (it.dur ?? 0)))}px` }}><Ic i={cat.icon} s={25} w={2.4} c="#fff" /></span></div>
      </> : <div class="lead"><Badge cat={cat} /></div>}
      <div class="tbody">
        <div class="plate" style={{ background: cat.tint }}>
          <div class="ptext">
            <button type="button" class={`ptitle${it.done ? ' done' : ''}`} aria-label={`Изменить: ${it.title}`} onClick={() => openItem(it)}>{it.title}</button>
            {sub && <span class="psub">{sub}</span>}
            {entry && <span class="logged"><Ic i={Hourglass} s={15} w={2.6} />В Амнистии времени, {fmtMin(entry.min)}</span>}
            {it.done && !entry && !asking && <button type="button" class="logbtn" onClick={() => ask(true)}><Ic i={Hourglass} s={16} w={2.6} />Записать время</button>}
          </div>
          <Tick on={it.done} color={cat.color} label={it.title} onClick={() => { setDone(it, !it.done, today.value); ask(!it.done && !entry) }} />
        </div>
        {asking && it.done && !entry && <LogTime it={it} close={() => ask(false)} />}
      </div>
    </div>
  )
}

function LogTime({ it, close }: { it: Item; close: () => void }) {
  const [name, setName] = useState(it.title)
  const [cat, setCat] = useState<CatId | null>(it.sphere)
  const [min, setMin] = useState(it.dur ?? 0)
  const [pick, setPick] = useState(!it.sphere)
  const c = catOf(cat)
  const save = () => {
    if (!cat) { setPick(true); return toast('Выберите сферу') }
    if (!min) return toast('Укажите, сколько времени ушло')
    const e = add('entry', { cat, min, note: name.trim(), date: today.value, at: hhmm(new Date()) })
    setEntry(it, e.id)
    close()
  }
  return (
    <section class="log" aria-label="Записать в Амнистию времени">
      <div class="row10"><Ic i={Hourglass} c="#FF7675" /><b>Записать в Амнистию времени?</b></div>
      <input class="inp" aria-label="Название записи" value={name} onInput={(e) => setName(e.currentTarget.value)} />
      <div class="between wrap">
        <button type="button" class="catpick" style={{ background: c.tint }} aria-expanded={pick} onClick={() => setPick(!pick)}><Badge cat={c} s={34} />{cat ? c.name : 'Какая сфера?'}<Ic i={ChevronDown} s={16} /></button>
        <div class="stepper"><IBtn i={Minus} label="Меньше времени" onClick={() => setMin(Math.max(15, min - 15))} /><span>{min ? fmtMin(min) : 'Сколько?'}</span><IBtn i={Plus} label="Больше времени" onClick={() => setMin(Math.min(1440, min + 15))} /></div>
      </div>
      {pick && <div class="catrow">{CATS.map((x) => <button type="button" aria-label={x.name} title={x.name} aria-pressed={x.id === cat} onClick={() => { setCat(x.id); setPick(false) }}><Badge cat={x} /></button>)}</div>}
      <div class="acts"><Btn size="s" onClick={save}>Записать</Btn><Btn kind="soft" size="s" onClick={close}>Не сейчас</Btn></div>
    </section>
  )
}
