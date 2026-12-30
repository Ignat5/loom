import { Archive, Minus, Moon, Plus } from 'lucide-preact'
import { BANK, evening, EVENING_Q, eveningDay } from '../data/reflect'
import { now, setField } from '../data/store'
import { DAYS_FULL, dayMonth, dow } from '../lib/dates'
import { Area, Btn, go, Head, Ic, LinkBtn, route } from '../ui/kit'
import { isDay } from '../ui/util'

export function Calm() {
  const cur = eveningDay(now.value)
  const p = route.value[1]
  const day = isDay(p) && p <= cur ? p : cur
  const e = evening(day)
  const set = (k: string) => (v: string) => setField('evening', day, k, v)
  return <>
    <Head title="Вечерний штиль" sub={day === cur ? '5–10 минут для себя перед сном' : `${dayMonth(day)}, ${DAYS_FULL[dow(day)].toLowerCase()}`}><LinkBtn to="archive/evenings" kind="soft" size="s" icon={Archive}>Архив</LinkBtn></Head>
    <section class="stack14"><h2>Банк энергии</h2>
      <div class="bank">
        <section class="plus"><span class="sign"><Ic i={Plus} s={24} w={3} c="#fff" /></span><h3>{BANK.plus}</h3><Area white label={BANK.plus} placeholder="Напишите пару слов" min={130} value={e?.f.plus ?? ''} onText={set('plus')} /></section>
        <section class="minus"><span class="sign"><Ic i={Minus} s={24} w={3} c="#fff" /></span><h3>{BANK.minus}</h3><Area white label={BANK.minus} placeholder="Напишите пару слов" min={130} value={e?.f.minus ?? ''} onText={set('minus')} /></section>
      </div>
    </section>
    <div class="stack30">{EVENING_Q.map((q, i) => <div class="stack12"><h3 class="q">{q}</h3><Area label={q} placeholder="Не торопитесь" min={128} value={e?.f[`q${i + 1}`] ?? ''} onText={set(`q${i + 1}`)} /></div>)}</div>
    <Btn size="l" class="fit" icon={day === cur ? Moon : undefined} onClick={() => go(day === cur ? 'night' : 'archive/evenings')}>{day === cur ? 'Завершить день' : 'Готово'}</Btn>
  </>
}

const STARS = [[40, 60, 2, 0.7], [300, 40, 2.5, 0.8], [350, 150, 2, 0.5], [70, 190, 2.5, 0.6], [330, 260, 2, 0.7], [24, 280, 2, 0.5], [180, 20, 2, 0.6]]
export const Night = () => (
  <main class="night">
    <svg aria-hidden="true" viewBox="0 0 380 320">{STARS.map(([x, y, r, o]) => <circle cx={x} cy={y} r={r} fill="#fff" opacity={o} />)}<path d="M236 205A88 88 0 1 1 150 84a70 70 0 0 0 86 121z" fill="#FFD014" /><path d="M30 262q20-14 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0" fill="none" stroke="#4DA8FF" stroke-width="8" stroke-linecap="round" /><path d="M70 294q20-14 40 0t40 0 40 0 40 0 40 0 40 0" fill="none" stroke="#8854D0" stroke-width="8" stroke-linecap="round" /></svg>
    <h1>Спокойной ночи</h1><p>День записан в архив. Остальное подождёт до завтра.</p><a href="#/today">Вернуться в Loom</a>
  </main>
)
