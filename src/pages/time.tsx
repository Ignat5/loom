import { Pencil, Trash2 } from 'lucide-preact'
import { useRef, useState } from 'preact/hooks'
import { add, all, edit, get, remove, today } from '../data/store'
import type { Entry } from '../data/types'
import { hhmm } from '../lib/dates'
import { fmtMin } from '../lib/format'
import { CATS, catOf, type CatId } from '../lib/spheres'
import { Badge, Btn, Head, IBtn, Ic, phone, toast } from '../ui/kit'

const DURS = [[15, '15 мин'], [30, '30 мин'], [45, '45 мин'], [60, '1 ч'], [90, '1,5 ч'], [120, '2 ч']] as const
const KINDS = [['good', 'Полезное'], ['mid', 'Нейтральное'], ['bad', 'Пожиратели времени']] as const

export function Time() {
  const [cat, setCat] = useState<CatId | null>(null)
  const [min, setMin] = useState(0)
  const [own, setOwn] = useState(false)
  const [note, setNote] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const top = useRef<HTMLDivElement>(null)
  const list = all('entry').filter((e) => e.date === today.value).sort((a, b) => b.at.localeCompare(a.at) || b.c - a.c)
  const total = list.reduce((s, e) => s + e.min, 0)

  const reset = () => { setCat(null); setMin(0); setOwn(false); setNote(''); setEditing(null) }
  const save = () => {
    if (!cat) return toast('Выберите, на что ушло время')
    if (!min) return toast('Выберите, сколько времени ушло')
    const old = get('entry', editing)
    if (old) edit(old, { cat, min, note: note.trim() })
    else add('entry', { cat, min, note: note.trim(), date: today.value, at: hhmm(new Date()) })
    toast(`${old ? 'Исправлено' : 'Записано'}: ${catOf(cat).name}, ${fmtMin(min)}`)
    reset()
  }
  const start = (e: Entry) => {
    setCat(e.cat); setMin(e.min); setNote(e.note); setEditing(e.id); setOwn(!DURS.some(([m]) => m === e.min))
    top.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }
  const segs = KINDS.flatMap(([k]) => CATS.filter((c) => c.kind === k)).map((c) => ({ c, m: list.filter((e) => e.cat === c.id).reduce((s, e) => s + e.min, 0) })).filter((x) => x.m)

  const form = <div class="stack28" ref={top}>
    <section class="stack14"><h2 class="step"><i>1</i>На что ушло время?</h2>
      <div class="tiles">{CATS.map((c) => <button type="button" aria-pressed={c.id === cat} class={c.id === 'fuss' ? 'two' : ''} style={c.id === cat ? { background: c.tint, boxShadow: `inset 0 0 0 2px ${c.color}` } : undefined} onClick={() => setCat(c.id)}><Badge cat={c} s={42} /><span>{c.id === 'fuss' ? 'Суета / Пожиратели времени' : c.name}</span></button>)}</div>
    </section>
    <section class="stack14"><h2 class="step"><i>2</i>Сколько?</h2>
      <div class="durs">{DURS.map(([m, n]) => <button type="button" class="opt" aria-pressed={!own && min === m} onClick={() => { setMin(m); setOwn(false) }}>{n}</button>)}<button type="button" class="opt two" aria-pressed={own} onClick={() => setOwn(true)}>Своё</button></div>
      {own && <label class="own">Минут<input class="inp" type="number" inputMode="numeric" min={1} max={1440} value={min || ''} onInput={(e) => setMin(Math.min(1440, Math.max(0, Math.round(Number(e.currentTarget.value)) || 0)))} />{min >= 60 && <span class="sub">{fmtMin(min)}</span>}</label>}
    </section>
    <section class="stack14"><h2 class="step"><i>3</i>Комментарий, если хочется</h2>
      <input class="inp" aria-label="Комментарий" placeholder="Например: сидела в инстаграме" value={note} onInput={(e) => setNote(e.currentTarget.value)} />
    </section>
    <div class="stack8"><Btn size="l" wide onClick={save}>{editing ? 'Сохранить изменения' : 'Записать время'}</Btn>{editing && <Btn kind="soft" wide onClick={reset}>Не менять</Btn>}</div>
  </div>

  const bar = <section class="box">
    <div class="between base"><h2>Учтено сегодня</h2><span class="big">{fmtMin(total)}</span></div>
    {segs.length > 0 && <div class="segs" role="img" aria-label={segs.map((s) => `${s.c.name}: ${fmtMin(s.m)}`).join(', ')}>{segs.map((s) => <span style={{ flexGrow: s.m, background: s.c.color }}>{s.m / total > 0.09 && <Ic i={s.c.icon} s={19} w={2.5} c="#fff" />}</span>)}</div>}
    <div class="kinds">{KINDS.map(([k, n]) => <div><b>{fmtMin(list.filter((e) => catOf(e.cat).kind === k).reduce((s, e) => s + e.min, 0))}</b><span>{n}</span></div>)}</div>
  </section>

  const feed = <section class="stack12"><h2>Записи за сегодня</h2>
    {list.map((e) => { const c = catOf(e.cat); return <div class="entry" key={e.id}><Badge cat={c} /><div><b>{e.note || c.name}</b><span>{[fmtMin(e.min), e.note && c.name, e.at].filter(Boolean).join(', ')}</span></div>
      <IBtn i={Pencil} label={`Изменить запись: ${e.note || c.name}`} onClick={() => start(e)} /><IBtn i={Trash2} label={`Удалить запись: ${e.note || c.name}`} onClick={() => { if (editing === e.id) reset(); toast('Запись удалена', remove(e)) }} /></div> })}
    {!list.length && <p class="empty">Пока нет записей. Отметьте первое дело дня.</p>}
  </section>

  return <>
    <Head title="Амнистия времени" sub="Отметьте, куда ушло время. Без оценок и чувства вины." />
    {phone.value ? <>{form}{bar}{feed}</> : <div class="cols"><div class="c125">{form}</div><div class="stack28">{bar}{feed}</div></div>}
  </>
}
