import { signal } from '@preact/signals'
import { Check, ChevronLeft, ChevronRight, X } from 'lucide-preact'
import type { ButtonHTMLAttributes, ComponentChildren } from 'preact'
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import type { catOf } from '../lib/spheres'

export type Icon = typeof Check
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement>
type Cat = Pick<ReturnType<typeof catOf>, 'color' | 'icon'>
export const Ic = ({ i: I, s = 22, w = 2.2, c }: { i: Icon; s?: number; w?: number; c?: string }) => <I size={s} strokeWidth={w} color={c ?? 'currentColor'} aria-hidden="true" class="ic" />

// ---- Адреса внутри сайта: #/раздел/уточнение
const read = () => location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent)
export const route = signal<string[]>(read())
addEventListener('hashchange', () => { closeSheet(); route.value = read(); scrollTo(0, 0) })
export const go = (path: string) => { location.hash = `#/${path}` }

const mq = matchMedia('(max-width: 899px)')
export const phone = signal(mq.matches)
mq.addEventListener('change', () => (phone.value = mq.matches))

// ---- Окно поверх экрана
const sheet = signal<{ title: string; body: ComponentChildren } | null>(null)
export const openSheet = (title: string, body: ComponentChildren) => { sheet.value = { title, body } }
export const closeSheet = () => { sheet.value = null }
export function SheetHost() {
  const ref = useRef<HTMLDialogElement>(null)
  const s = sheet.value
  useLayoutEffect(() => {
    const d = ref.current!
    if (s && !d.open) d.showModal()
    if (!s && d.open) d.close()
    document.documentElement.classList.toggle('locked', !!s)
  }, [s])
  return (
    <dialog ref={ref} class="sheet" aria-label={s?.title} onClose={closeSheet} onMouseDown={(e) => e.target === ref.current && closeSheet()}>
      {s && <div class="sheet-in">
        <div class="between"><h1 class="sheet-t" tabIndex={-1} autofocus>{s.title}</h1><IBtn i={X} label="Закрыть" onClick={closeSheet} /></div>
        {s.body}
      </div>}
    </dialog>
  )
}

// ---- Короткое сообщение внизу, при удалении — с отменой
const note = signal<{ text: string; undo?: () => void } | null>(null)
let hide: ReturnType<typeof setTimeout>
export const toast = (text: string, undo?: () => void) => {
  clearTimeout(hide)
  note.value = { text, undo }
  hide = setTimeout(() => (note.value = null), undo ? 7000 : 3500)
}
export const ToastHost = () => (
  <div class="toast-wrap" role="status">{note.value && <div class="toast"><span>{note.value.text}</span>{note.value.undo && <button type="button" onClick={() => { note.value?.undo?.(); note.value = null }}>Отменить</button>}</div>}</div>
)

// ---- Кнопки
interface BtnP extends Omit<ButtonProps, 'icon'> { kind?: 'soft' | 'white' | 'line' | 'ghost'; icon?: Icon; size?: 's' | 'l'; wide?: boolean }
export const Btn = ({ kind, icon, size, wide, children, class: c, ...p }: BtnP) => (
  <button type="button" {...p} class={['btn', kind, size, wide && 'wide', c].filter(Boolean).join(' ')}>{icon && <Ic i={icon} s={20} />}{children}</button>
)
export const LinkBtn = ({ to, kind, icon, size, wide, children }: { to: string; kind?: BtnP['kind']; icon?: Icon; size?: 's' | 'l'; wide?: boolean; children: ComponentChildren }) => (
  <a href={`#/${to}`} class={['btn', kind, size, wide && 'wide'].filter(Boolean).join(' ')}>{icon && <Ic i={icon} s={20} />}{children}</a>
)
export const IBtn = ({ i, label, cls = '', ...p }: { i: Icon; label: string; cls?: string } & ButtonProps) => (
  <button type="button" aria-label={label} title={label} {...p} class={`ibtn ${cls}`}><Ic i={i} s={19} w={2.4} /></button>
)
export const Badge = ({ cat, s = 44 }: { cat: Cat; s?: number }) => <span class="badge" style={{ width: `${s}px`, height: `${s}px`, background: cat.color }}><Ic i={cat.icon} s={Math.round(s * 0.52)} w={2.4} c="#fff" /></span>
export const Tick = ({ on, color, label, onClick }: { on: boolean; color: string; label: string; onClick: () => void }) => (
  <button type="button" class="tick" aria-pressed={on} aria-label={`Выполнено: ${label}`} onClick={onClick}><span style={{ borderColor: color, background: on ? color : '#fff' }}><Ic i={Check} s={16} w={3.4} c="#fff" /></span></button>
)

// ---- Блоки
export const Head = ({ title, sub, children }: { title: string; sub?: string; children?: ComponentChildren }) => (
  <header class="head"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{children}</header>
)
export const Field = ({ label, children }: { label: string; children: ComponentChildren }) => <div class="field" role="group" aria-label={label}><span class="lab">{label}</span>{children}</div>
export function Opts<T>({ items, value, onPick, cols, tall }: { items: { v: T; n: ComponentChildren; off?: boolean; label?: string }[]; value: T | T[]; onPick: (v: T) => void; cols: number; tall?: boolean }) {
  const on = (v: T) => (Array.isArray(value) ? value.includes(v) : value === v)
  return <div class="opts" style={{ gridTemplateColumns: `repeat(${cols},minmax(0,1fr))` }}>{items.map((o) => <button type="button" disabled={o.off} aria-label={o.label} aria-pressed={on(o.v)} class={`opt${tall ? ' tall' : ''}`} onClick={() => onPick(o.v)}>{o.n}</button>)}</div>
}
export const Pager = ({ label, prev, next, onPrev, onNext }: { label: string; prev: string; next: string; onPrev: () => void; onNext: () => void }) => (
  <div class="pager"><IBtn i={ChevronLeft} label={prev} onClick={onPrev} /><span aria-live="polite">{label}</span><IBtn i={ChevronRight} label={next} onClick={onNext} /></div>
)

type AreaP = { label: string; value: string; onText: (v: string) => void; placeholder?: string; min?: number; white?: boolean }
/** Поле растёт вместе с текстом. */
export function Area({ label, value, onText, placeholder, min = 112, white }: AreaP) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!
    el.style.height = 'auto'
    el.style.height = `${Math.max(min, el.scrollHeight)}px`
  }, [value, phone.value])
  return <textarea ref={ref} class={`area${white ? ' white' : ''}`} aria-label={label} placeholder={placeholder} value={value} onInput={(e) => onText(e.currentTarget.value)} />
}
/** Название, которое нельзя стереть до пустого: пустое не сохраняется и возвращается. */
export function NameInput({ value, label, onText }: { value: string; label: string; onText: (v: string) => void }) {
  const [t, set] = useState(value)
  useEffect(() => { if (t.trim() !== value) set(value) }, [value])
  return <input class="inp white" aria-label={label} value={t} onInput={(e) => { const v = e.currentTarget.value; set(v); if (v.trim()) onText(v.trim()) }} onBlur={() => set(value)} />
}
