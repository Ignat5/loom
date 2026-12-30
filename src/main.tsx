import '@fontsource-variable/nunito/wght.css'
import './styles.css'
import { Archive, ArrowDownUp, CalendarRange, ChevronRight, Compass, Hourglass, Inbox as InboxIcon, Menu as MenuIcon, Moon, Repeat, Share, Smartphone, SquarePlus, Sun, Target } from 'lucide-preact'
import { render, type FunctionComponent } from 'preact'
import { useEffect } from 'preact/hooks'
import { meta, saveFailed, setMeta, start } from './data/store'
import { isIOS, isSafari, standalone } from './data/transfer'
import { Archives } from './pages/archive'
import { Calm, Night } from './pages/calm'
import { Data } from './pages/data'
import { Goals } from './pages/goals'
import { Habits } from './pages/habits'
import { Inbox } from './pages/inbox'
import { Report, Sunday } from './pages/sunday'
import { Time } from './pages/time'
import { Today } from './pages/today'
import { Week } from './pages/week'
import { go, Ic, phone, route, SheetHost, ToastHost, type Icon } from './ui/kit'

const NAV: [string, string, Icon][] = [
  ['inbox', 'Коробка идей', InboxIcon], ['today', 'Сегодня', Sun], ['time', 'Амнистия времени', Hourglass], ['calm', 'Вечерний штиль', Moon],
  ['week', 'План недели', CalendarRange], ['goals', 'Мои цели', Target], ['habits', 'Привычки', Repeat], ['sunday', 'Воскресная рефлексия', Compass],
]
const TABS: [string, string, Icon][] = [['today', 'Сегодня', Sun], ['time', 'Амнистия', Hourglass], ['inbox', 'Коробка идей', InboxIcon], ['calm', 'Штиль', Moon], ['menu', 'Меню', MenuIcon]]
const PAGES: Record<string, [FunctionComponent, number, string]> = {
  inbox: [Inbox, 860, 'Коробка идей'], today: [Today, 800, 'Сегодня'], time: [Time, 1160, 'Амнистия времени'], calm: [Calm, 960, 'Вечерний штиль'], week: [Week, 1160, 'План недели'],
  goals: [Goals, 1160, 'Мои цели'], habits: [Habits, 1160, 'Привычки'], sunday: [Sunday, 1160, 'Воскресная рефлексия'], report: [Report, 1160, 'Отчёт для Claude'], archive: [Archives, 760, 'Архив'], data: [Data, 900, 'Мои данные'], menu: [Menu, 600, 'Меню'],
}
const Logo = ({ s = 34 }) => <svg aria-hidden="true" width={s} height={s} viewBox="0 0 36 36"><rect x="3" y="2" width="8" height="32" rx="4" fill="#FF7675" /><rect x="14" y="8" width="8" height="20" rx="4" fill="#4B6EFF" /><rect x="25" y="2" width="8" height="32" rx="4" fill="#8CE052" /></svg>

function Menu() {
  return <><h1 class="logo"><Logo />Loom</h1><div class="stack10">{[...NAV.slice(4), ['archive', 'Архив', Archive] as const, ['data', 'Мои данные', ArrowDownUp] as const].map(([k, n, i]) => <a class="mlink" href={`#/${k}`}><Ic i={i} s={25} c="#FF7675" /><span>{n}</span><Ic i={ChevronRight} s={20} c="#5A606C" /></a>)}</div></>
}

function Install() {
  const steps: [Icon, string][] = [
    ...(isIOS && !isSafari ? [[Compass, 'Откройте этот сайт в Safari: из другого браузера значок работает иначе'] as [Icon, string]] : []),
    [Share, 'Нажмите «Поделиться» в Safari. На новых iPhone эта кнопка спрятана под «•••»'], [SquarePlus, 'Выберите «На экран „Домой“»'], [Smartphone, 'Дальше открывайте Loom только через значок'],
  ]
  return <main class="install"><Logo s={64} /><h1>Добавьте Loom на экран «Домой»</h1><p>Записи хранятся на телефоне. Во вкладке Safari они могут стереться, если не заходить 7 дней. У значка такого ограничения нет.</p><div class="stack10">{steps.map(([i, t]) => <div class="istep"><span><Ic i={i} s={25} /></span>{t}</div>)}</div><p class="sub">У вкладки и у значка разные данные, поэтому лучше начать сразу со значка.</p><button type="button" class="btn soft wide" onClick={() => { setMeta({ installSeen: true }); go('today') }}>Продолжить во вкладке</button></main>
}

function App() {
  const r = route.value[0]
  const ios = isIOS && !standalone()
  const key = r === 'menu' && !phone.value ? 'today' : PAGES[r] ? r : 'today'
  const [Page, max, title] = PAGES[key]
  useEffect(() => { document.title = r === 'night' ? 'Loom' : `${title} · Loom` }, [title, r])
  useEffect(() => { document.documentElement.classList.toggle('dark', r === 'night') }, [r])
  if (r === 'install' || (ios && !meta.value.installSeen)) return <Install />
  if (r === 'night') return <Night />
  const section = key === 'report' ? 'sunday' : key
  const page = <main style={{ maxWidth: phone.value ? undefined : `${max}px` }} key={route.value.join('/')}>
    {saveFailed.value && <div class="alarm" role="alert">Записи сейчас не сохраняются. Не закрывайте Loom и скачайте файл в разделе «Мои данные». Возможно, браузер открыт в приватном режиме или на устройстве кончилось место.</div>}
    <Page />
  </main>
  const P = phone.value
  const tab = TABS.some(([k]) => k === section) ? section : 'menu'
  const link = ([k, n, i]: [string, string, Icon]) => <a href={`#/${k}`} aria-current={k === section ? 'page' : undefined}><Ic i={i} s={23} />{n}</a>
  // Раздел стоит в одном и том же месте для обеих раскладок: поворот телефона не сбрасывает начатое.
  return <div class={P ? 'phone' : 'desk'}>
    {!P && <nav key="side" class="side" aria-label="Разделы"><div class="logo"><Logo />Loom</div>{NAV.map(link)}<div class="gap" />{link(['data', 'Мои данные', ArrowDownUp])}</nav>}
    <div key="work" class="work">{page}</div>
    {P && <nav key="tabs" class="tabs" aria-label="Быстрый доступ">{TABS.map(([k, n, i]) => <a href={`#/${k}`} aria-current={k === tab ? 'page' : undefined}><span><Ic i={i} s={23} w={2.4} /></span>{n}</a>)}</nav>}
  </div>
}

start().then(() => {
  render(<><App /><SheetHost /><ToastHost /></>, document.getElementById('app')!)
  // Просим браузер не стирать записи при нехватке места.
  navigator.storage?.persist?.().catch(() => {})
})
if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('Loom:', e))
