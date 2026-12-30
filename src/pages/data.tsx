import { ArrowDownUp, CircleCheck, Download, FileCheck, Merge, ReplaceAll, Save, Smartphone, TriangleAlert, Undo2, Upload } from 'lucide-preact'
import type { ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { clampTimes, fileName, FileError, parse, type Parsed } from '../data/file'
import { diff, merge, summary, type Diff, type Recs } from '../data/merge'
import { meta, replaceAll, setMeta, snapshot, today } from '../data/store'
import { device, download, isIOS } from '../data/transfer'
import { stamp, stampIn } from '../lib/dates'
import { count } from '../lib/format'
import { Btn, Head, Ic, LinkBtn, toast, type Icon } from '../ui/kit'

const PH = device === 'phone'
const HERE = PH ? 'телефоне' : 'компьютере'
const FROM_HERE = PH ? 'телефона' : 'компьютера'
const THERE = PH ? 'компьютере' : 'телефоне'
const recsN = (n: number) => count(n, 'запись', 'записи', 'записей')

interface Load { name: string; file: Parsed }
interface Undo { recs: Recs; lastUpload: number | null }
type View =
  | { v: 'home'; msg?: string }
  | { v: 'check'; load: Load; diff: Diff }
  | { v: 'done'; diff: Diff; undo: Undo }
  | { v: 'err'; name: string; newer: boolean }
  | { v: 'fail' | 'replace'; load: Load }
  | { v: 'replaced'; n: number; was: number; undo: Undo }
const HEAD: Record<View['v'], [string, string]> = {
  home: ['Мои данные', 'Перенос записей между телефоном и компьютером'], check: ['Проверьте файл', 'Пока ничего не изменилось'], done: ['Готово', 'Файл загружен'],
  err: ['Мои данные', 'Загрузка не началась'], fail: ['Мои данные', 'Объединение не выполнено'], replace: ['Заменить все данные?', 'Пока ничего не изменилось'], replaced: ['Готово', 'Файл загружен'],
}

const Note = ({ i, bg, children }: { i: Icon; bg: string; children: ComponentChildren }) => <div class="note" role="status" style={{ background: bg }}><Ic i={i} /><span>{children}</span></div>
const [GREEN, YELLOW] = ['#E9F9DD', '#FFF6D1']
const Nums = ({ d, w }: { d: Diff; w: string[] }) => <div class="nums">{[d.added, d.changed, d.removed].map((p, i) => <div class={`n${i}`}><b>{p.n}</b><span>{w[i]}<small>{p.text}</small></span></div>)}</div>

export function Data() {
  const [s, setS] = useState<View>({ v: 'home' })
  const input = useRef<HTMLInputElement>(null)
  const m = meta.value
  const t = today.value
  useEffect(() => scrollTo(0, 0), [s.v])
  const home = () => setS({ v: 'home' })
  const choose = () => { input.current!.value = ''; input.current!.click() }

  const read = async (f: File | undefined) => {
    if (!f) return
    let load: Load
    try { load = { name: f.name, file: parse(await f.text()) } } catch (e) { return setS({ v: 'err', name: f.name, newer: e instanceof FileError && e.kind === 'newer' }) }
    try { setS({ v: 'check', load, diff: diff(snapshot(), merge(snapshot(), load.file.recs, Date.now())) }) } catch (e) { console.warn('Loom:', e); setS({ v: 'fail', load }) }
  }
  const apply = (load: Load) => {
    // Считаем заново: пока экран был открыт, записи могли измениться в другой вкладке.
    try {
      const before = snapshot()
      const after = merge(before, load.file.recs, Date.now())
      const undo = { recs: before, lastUpload: m.lastUpload }
      const d = diff(before, after)
      replaceAll(after)
      setMeta({ lastUpload: Date.now() })
      setS({ v: 'done', diff: d, undo })
    } catch (e) { console.warn('Loom:', e); setS({ v: 'fail', load }) }
  }
  const swap = (load: Load) => {
    const before = snapshot()
    const undo = { recs: before, lastUpload: m.lastUpload }
    const recs = clampTimes(load.file.recs, Date.now())
    replaceAll(recs)
    setMeta({ lastUpload: Date.now() })
    setS({ v: 'replaced', n: summary(recs).n, was: summary(before).n, undo })
  }
  const back = (u: Undo, msg: string) => { replaceAll(u.recs); setMeta({ lastUpload: u.lastUpload }); setS({ v: 'home', msg }) }
  const get = async () => { if (await download()) setS({ v: 'home', msg: `Файл ${fileName(new Date())} готов.` }) }
  const [title, sub] = HEAD[s.v]

  return <>
    <Head title={title} sub={sub} />
    <input ref={input} type="file" accept=".json,application/json" hidden onChange={(e) => read(e.currentTarget.files?.[0])} />
    {body()}
  </>

  function body() {
    switch (s.v) {
      case 'home': return <>
        {s.msg && <Note i={CircleCheck} bg={GREEN}>{s.msg}</Note>}
        <div class="two-cards">
          <section class="box"><h2 class="ih"><Ic i={Download} s={26} c="#B23230" />Скачать данные</h2><p class="p">Все записи Loom в одном файле. {isIOS ? 'Откроется окно «Поделиться»: выберите AirDrop, «Файлы» или почту.' : 'Он появится в папке «Загрузки».'}</p><p class="sub">{m.lastDownload ? `Последний раз: ${stamp(m.lastDownload, t).toLowerCase()}` : 'Ещё не скачивали'}</p><Btn icon={Download} wide onClick={get}>Скачать данные</Btn></section>
          <section class="box"><h2 class="ih"><Ic i={Upload} s={26} c="#B23230" />Загрузить данные</h2><p class="p">Выберите файл, который скачали на {THERE}. Записи объединятся: то, что уже есть здесь, не пропадёт.</p><p class="sub">{m.lastUpload ? `Последний раз: ${stamp(m.lastUpload, t).toLowerCase()}` : 'Ещё не загружали'}</p><Btn kind="white" icon={Upload} wide onClick={choose}>Выбрать файл</Btn></section>
        </div>
        <Note i={TriangleAlert} bg={YELLOW}>Файл не защищён паролем. Его прочитает любой, кто его получит.</Note>
        <section class="stack14"><h2>Как перенести записи</h2>{['Скачайте данные на одном устройстве.', 'Передайте файл на другое: AirDrop, iCloud Drive или почта.', 'Загрузите его там. Чтобы записи совпали на обоих, повторите в обратную сторону.'].map((x, i) => <div class="how"><i>{i + 1}</i><span>{x}</span></div>)}</section>
        <section class="stack12"><h2>Где хранятся записи</h2><p class="p">{PH ? 'Только на этом телефоне. Открывайте Loom через значок на экране «Домой»: у вкладки в Safari свои, отдельные данные.' : 'Только в этом браузере. Открывайте Loom всегда в нём: у другого браузера свои, отдельные данные.'} Интернет для работы не нужен.</p>{isIOS && <LinkBtn to="install" kind="soft" size="s" icon={Smartphone}>Как добавить значок</LinkBtn>}</section>
      </>
      case 'check': return <>
        <FileCard load={s.load} />
        {s.diff.total ? <>
          <section class="stack14"><h2>Что изменится на этом {HERE}</h2><Nums d={s.diff} w={['Добавится', 'Изменится', 'Удалится']} /></section>
          <p class="p">Если запись меняли на обоих устройствах, останется более поздняя правка. Удалится только то, что вы сами удалили на другом устройстве.</p>
          <CopyBox />
          <div class="acts2"><Btn size="l" icon={Merge} onClick={() => apply(s.load)}>Объединить</Btn><Btn size="l" kind="soft" onClick={home}>Отмена</Btn></div>
        </> : <><Note i={CircleCheck} bg={GREEN}>В этом файле нет ничего нового. Все записи из него здесь уже есть.</Note><div class="acts2"><Btn onClick={choose}>Выбрать другой файл</Btn><Btn kind="soft" onClick={home}>Готово</Btn></div></>}
      </>
      case 'done': return <>
        <Note i={CircleCheck} bg={GREEN}>Записи объединены.</Note>
        <Nums d={s.diff} w={['Добавлено', 'Изменено', 'Удалено']} />
        <section class="box"><h2>Обновите записи и на {THERE}</h2><p class="p">Здесь теперь всё вместе. Чтобы на {THERE} было так же, скачайте новый файл и загрузите его там.</p><Btn icon={Download} class="fit" onClick={async () => { if (await download()) toast('Файл с записями готов') }}>Скачать данные</Btn></section>
        <div class="acts2"><Btn kind="soft" onClick={home}>Готово</Btn><Btn kind="line" icon={Undo2} onClick={() => back(s.undo, 'Загрузка отменена. Записи такие же, как до неё.')}>Отменить загрузку</Btn></div>
        <p class="sub">Отменить загрузку можно, пока открыт этот экран.</p>
      </>
      case 'err': return <>
        <section class="box red"><h2 class="ih"><Ic i={TriangleAlert} s={28} c="#B23230" />Этот файл не подошёл</h2>
          {s.newer ? <><p class="p">{s.name} скачан из более новой версии Loom. Ваши записи не изменились.</p><p class="p">Подключитесь к интернету, обновите страницу и загрузите файл ещё раз.</p></>
            : <><p class="p">{s.name} не похож на файл Loom или повреждён. Ваши записи не изменились.</p><p class="p">Нужен файл с именем вида {fileName(new Date())}. Если он не открывается, скачайте его ещё раз на {THERE}. Заменить данные таким файлом нельзя.</p></>}</section>
        <div class="acts2">{s.newer ? <Btn onClick={() => location.reload()}>Обновить страницу</Btn> : <Btn icon={Upload} onClick={choose}>Выбрать другой файл</Btn>}<Btn kind="soft" onClick={home}>Отмена</Btn></div>
      </>
      case 'fail': return <>
        <section class="box red"><h2 class="ih"><Ic i={TriangleAlert} s={28} c="#B23230" />Не получилось объединить записи</h2><p class="p">Файл прочитан, но соединить его с записями на этом {HERE} не удалось. Здесь ничего не изменилось.</p><p class="p">Проверьте, что на обоих устройствах дата и время стоят автоматически: по ним Loom узнаёт, какая правка позже.</p></section>
        <div class="acts2"><Btn icon={Upload} onClick={choose}>Выбрать другой файл</Btn></div>
        <section class="outline"><h2>Можно заменить всё</h2><p class="p">Loom удалит записи на этом {HERE} и возьмёт вместо них все записи из файла. Перед заменой вы увидите, что пропадёт.</p><Btn kind="soft" icon={ReplaceAll} class="fit" onClick={() => setS({ v: 'replace', load: s.load })}>Заменить все данные</Btn></section>
        <Btn kind="ghost" class="fit" onClick={home}>Отмена</Btn>
      </>
      case 'replace': {
        const [a, b] = [summary(snapshot()), summary(s.load.file.recs)]
        const last = (x: number) => (x ? `Последняя правка ${stampIn(x, t)}` : 'Записей нет')
        return <>
          <FileCard load={s.load} />
          <div class="nums sides"><div class="n2"><span>Сейчас на этом {HERE}, удалится</span><b>{recsN(a.n)}</b><small>{last(a.last)}</small></div><div class="n0"><span>В файле, появится здесь</span><b>{recsN(b.n)}</b><small>{last(b.last)}</small></div></div>
          <Note i={TriangleAlert} bg={YELLOW}>Записи, которых нет в файле, пропадут с этого {FROM_HERE}. Сначала сохраните копию: её можно будет загрузить обратно.</Note>
          <SaveCopy big />
          <div class="acts2"><Btn size="l" kind="soft" onClick={() => swap(s.load)}>Заменить все данные</Btn><Btn size="l" kind="ghost" onClick={home}>Отмена</Btn></div>
        </>
      }
      case 'replaced': return <>
        <Note i={CircleCheck} bg={GREEN}>Все данные заменены. Теперь на этом {HERE} {recsN(s.n)} из файла.</Note>
        <p class="p">На {THERE} ничего не поменялось. Если потом объединить данные с ним, его записи появятся и здесь.</p>
        <div class="acts2"><Btn onClick={home}>Готово</Btn><Btn kind="line" icon={Undo2} onClick={() => back(s.undo, 'Замена отменена. Записи такие же, как до неё.')}>Отменить замену</Btn></div>
        <p class="sub">После отмены вернутся прежние записи, их было {s.was}. Отменить замену можно, пока открыт этот экран.</p>
      </>
    }
  }
}
const FileCard = ({ load }: { load: Load }) => <div class="filecard"><span><Ic i={FileCheck} s={26} /></span><div><b>{load.name}</b><small>Скачан с {load.file.device === 'phone' ? 'телефона' : 'компьютера'} {stampIn(load.file.at, today.value)}</small></div></div>
function SaveCopy({ big }: { big?: boolean }) {
  const [ok, setOk] = useState(false)
  return <Btn size={big ? 'l' : 's'} kind={big ? undefined : 'soft'} class="fit" icon={ok ? CircleCheck : Save} onClick={async () => { if (await download(true)) setOk(true) }}>{ok ? 'Копия сохранена' : big ? 'Сохранить копию текущих данных' : 'Сохранить копию'}</Btn>
}
const CopyBox = () => <div class="outline copy"><span><b>Копия записей на этом устройстве</b><small>На случай, если захотите к ним вернуться</small></span><SaveCopy /></div>
export { ArrowDownUp }
