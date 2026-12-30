import { Archive, Check, ChevronDown, Copy, Minus, Plus, Sparkles, X } from 'lucide-preact'
import { useState } from 'preact/hooks'
import { PARTS, PRIORITY_Q, report, score, week, weekData, WEEK_Q, type PartId } from '../data/reflect'
import { setField, today } from '../data/store'
import { addDays, DAYS, dow, weekLabel, weekStart } from '../lib/dates'
import { fmtMin } from '../lib/format'
import { catOf, SPHERES } from '../lib/spheres'
import { Area, Badge, Btn, go, Head, IBtn, Ic, LinkBtn, phone, route, toast } from '../ui/kit'
import { isDay } from '../ui/util'

const current = () => { const w = weekStart(today.value); const p = route.value[1]; return isDay(p) && weekStart(p) <= w ? weekStart(p) : w }
const Num = ({ n, t }: { n: number; t: string }) => <h2 class="bignum"><i>{n}</i>{t}</h2>
const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })

export function Sunday() {
  const start = current()
  const P = phone.value
  const d = weekData(start)
  const w = week(start)
  const prev = week(addDays(start, -7))
  const [fuss, setFuss] = useState(false)
  const set = (k: string) => (v: string) => setField('week', start, k, v)
  const max = Math.max(1, ...d.hours.map((h) => h.min))
  const val = (k: string) => w?.f[k] ?? ''

  const chart = <section class="stack12"><div class="between base"><h2>На что ушли часы</h2><span class="cnt">всего {fmtMin(d.total)}</span></div>
    {d.hours.map(({ cat, min }) => {
      const bar = <span class="hbar"><Badge cat={cat} s={P ? 38 : 34} /><span class="hname">{cat.name}{cat.id === 'fuss' && <span class={`chev${fuss ? ' up' : ''}`}><Ic i={ChevronDown} s={16} w={2.8} /></span>}</span><span class="htrack"><i style={{ width: `${(min / max) * 100}%`, background: cat.color }} /></span><b>{fmtMin(min)}</b></span>
      return cat.id === 'fuss' ? <><button type="button" class="fuss" aria-expanded={fuss} onClick={() => setFuss(!fuss)}>{bar}</button>{fuss && <ul class="fusslist">{d.fuss.map((e) => <li><b>{DAYS[dow(e.date)]}</b><span class={e.note ? '' : 'none'}>{e.note || 'Без комментария'}</span><b>{fmtMin(e.min)}</b></li>)}</ul>}</> : bar
    })}
    {!d.hours.length && <p class="empty">За эту неделю нет записей в «Амнистии времени».</p>}</section>
  const steps = <section class="stack12"><h2>Закрытые шаги целей</h2>{d.steps.map(({ step, goal }) => <div class="row12"><Badge cat={catOf(goal.sphere)} s={36} /><span class="st">{step.title}</span></div>)}{!d.steps.length && <p class="empty">На этой неделе шагов не закрыто.</p>}</section>
  const bank = <section class="stack10"><h2>Банк энергии за неделю</h2>{d.bank.map((b) => <div class={`bankrow ${b.k}`}><Ic i={b.k === 'plus' ? Plus : Minus} s={20} w={3} /><b>{DAYS[dow(b.date)]}</b><span>{b.text}</span></div>)}{!d.bank.length && <p class="empty">Записей из «Вечернего штиля» пока нет.</p>}</section>

  const rated = SPHERES.map((s) => score(w, s.id))
  const old = SPHERES.map((s) => score(prev, s.id))
  const pt = (i: number, v: number) => [200 + 13 * v * Math.sin((Math.PI * i) / 5), 200 - 13 * v * Math.cos((Math.PI * i) / 5)]
  const poly = (v: number[]) => v.map((x, i) => pt(i, x).map((n) => n.toFixed(1)).join(',')).join(' ')
  const radar = <div class="radar"><svg role="img" aria-label="Колесо баланса: эта и прошлая неделя" viewBox="16 16 368 368">
    {[2, 4, 6, 8, 10].map((v) => <polygon points={poly(Array(10).fill(v))} fill="none" stroke="#E6E8EE" stroke-width="1.5" />)}
    {SPHERES.map((_, i) => { const [x, y] = pt(i, 10); return <line x1="200" y1="200" x2={x} y2={y} stroke="#E6E8EE" stroke-width="1.5" /> })}
    {rated.some(Boolean) && <polygon points={poly(rated)} fill="#FF7675" fill-opacity=".32" stroke="#FF7675" stroke-width="3.5" stroke-linejoin="round" />}
    {old.some(Boolean) && <polygon points={poly(old)} fill="none" stroke="#7B8290" stroke-width="2.5" stroke-dasharray="3 7" stroke-linecap="round" stroke-linejoin="round" />}
    {SPHERES.map((s, i) => { const [x, y] = pt(i, 12.4); return <g><circle cx={x} cy={y} r="19" fill={s.color} /><g transform={`translate(${x - 10} ${y - 10})`}><Ic i={s.icon} s={20} w={2.4} c="#fff" /></g></g> })}
  </svg><div class="legend"><span><i class="a" />Эта неделя</span><span><i class="b" />Прошлая неделя</span></div></div>
  const rows = <div class="stack12">{SPHERES.map((s, i) => {
    const v = rated[i]
    const pos = ((v || 5) - 1) / 9 * 100
    const put = (e: Event) => set(`s_${s.id}`)((e.currentTarget as HTMLInputElement).value)
    return <div class={`rate${v ? '' : ' unset'}`} key={s.id}><div><Badge cat={s} s={40} /><span class="rn">{s.name}</span><input type="range" min="1" max="10" step="1" value={v || 5} aria-label={`Оценка: ${s.name}`} aria-valuetext={v ? String(v) : 'нет оценки'} onInput={put} onClick={put} style={{ color: v ? s.color : '#B9BEC9', background: v ? `linear-gradient(to right,${s.color} ${pos}%,#DDE0E7 ${pos}%)` : '#DDE0E7' }} /><b>{v || '–'}</b></div>
      <Area white label={`Заметка: ${s.name}`} placeholder="Что порадовало или огорчило в этой сфере?" min={P ? 66 : 48} value={val(`n_${s.id}`)} onText={set(`n_${s.id}`)} /></div>
  })}</div>

  return <>
    <Head title="Воскресная рефлексия" sub={`Неделя ${weekLabel(start)}. Спокойно, шаг за шагом.`}><LinkBtn to="archive/weeks" kind="soft" size="s" icon={Archive}>Архив</LinkBtn></Head>
    <nav class="jump" aria-label="Шаги рефлексии">{['Сводка недели', 'Колесо баланса', 'Пять вопросов', 'Сверить курс'].map((t, i) => <button type="button" onClick={() => jump(`s${i + 1}`)}><i>{i + 1}</i>{t}</button>)}</nav>
    <section id="s1" class="stack28"><Num n={1} t="Сводка недели" />{P ? <>{chart}{steps}{bank}</> : <div class="cols"><div class="c12">{chart}</div><div class="stack30">{steps}{bank}</div></div>}</section>
    <section id="s2" class="stack28"><Num n={2} t="Колесо баланса" />{P ? <>{radar}{rows}</> : <div class="cols"><div class="c12">{rows}</div><div class="sticky">{radar}</div></div>}</section>
    <section id="s3" class="stack28"><Num n={3} t="Пять вопросов" />
      {WEEK_Q.map((q, i) => <div class="stack12"><h3 class="q">{q}</h3><Area label={q} placeholder="Можно писать сколько угодно" min={136} value={val(`a${i + 1}`)} onText={set(`a${i + 1}`)} /></div>)}
      <div class="stack12"><h3 class="q">{PRIORITY_Q}</h3>{[1, 2, 3].map((i) => <div class="prio"><i>{i}</i><input class="inp" aria-label={`Приоритет ${i}`} placeholder={`Приоритет ${i}`} value={val(`p${i}`)} onInput={(e) => set(`p${i}`)(e.currentTarget.value)} /></div>)}<span class="hint">Они появятся вверху «Плана недели»</span></div>
    </section>
    <section id="s4" class="final"><Num n={4} t="Сверить курс" /><p>Loom соберёт ответы, оценки, часы и прогресс целей в один текст. Его можно сократить, скопировать и вставить в чат с Claude.</p><Btn size="l" class="fit" icon={Sparkles} onClick={() => go(`report/${start}`)}>Сверить курс с ИИ</Btn></section>
  </>
}

export function Report() {
  const start = current()
  const [on, setOn] = useState<Record<PartId, boolean>>({ hrs: true, sph: true, gol: true, eng: true, ans: true })
  const [own, setOwn] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const text = own ?? report(start, on)
  const copy = async () => {
    try { await navigator.clipboard.writeText(text) } catch {
      const el = document.querySelector<HTMLTextAreaElement>('.report')!
      el.focus(); el.select()
      if (!document.execCommand('copy')) return toast('Не получилось скопировать. Выделите текст и скопируйте вручную.')
    }
    setCopied(true)
  }
  const parts = <div class="parts">{PARTS.map(([k, n]) => <button type="button" aria-pressed={on[k]} onClick={() => { setOn({ ...on, [k]: !on[k] }); setOwn(null); setCopied(false) }}><span><Ic i={Check} s={16} w={3.4} c="#fff" /></span>{n}</button>)}</div>
  const box = <textarea class="report" aria-label="Текст отчёта" value={text} onInput={(e) => { setOwn(e.currentTarget.value); setCopied(false) }} />
  const act = <div class="stack12"><Btn size="l" wide icon={copied ? Check : Copy} onClick={copy}>{copied ? 'Скопировано' : 'Скопировать отчёт'}</Btn><span class="hint">Затем откройте чат с Claude и вставьте текст.</span></div>
  return <>
    <Head title="Отчёт для Claude" sub="Проверьте текст и уберите то, чем не хотите делиться"><IBtn i={X} label="Закрыть" onClick={() => go(`sunday/${start}`)} /></Head>
    {phone.value ? <>{parts}{box}{act}</> : <div class="cols"><div class="c2">{box}</div><div class="stack28"><div class="stack14"><h2>Что включить</h2>{parts}</div>{act}</div></div>}
  </>
}
