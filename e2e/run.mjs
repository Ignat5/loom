import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { spawn } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { seed } from './seed.mjs'
const srv = spawn('npx', ['vite', 'preview', '--port', '4179', '--strictPort'], { stdio: 'ignore', detached: true })
const URL0 = 'http://localhost:4179/'
for (let i = 0; i < 50; i++) { try { await fetch(URL0); break } catch { await new Promise((r) => setTimeout(r, 200)) } }
writeFileSync('/tmp/seed.json', JSON.stringify(seed))
const b = await chromium.launch()
let fails = 0
const ok = (c, t) => { if (!c) fails++; console.log(c ? '  ок ' : 'СБОЙ ', t) }
const errors = []
async function open(mobile, seedIt = true) {
  const ctx = await b.newContext(mobile ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: 'ru-RU' } : { viewport: { width: 1440, height: 900 }, locale: 'ru-RU' })
  const p = await ctx.newPage()
  p.on('requestfailed', (r) => errors.push(r.url() + ' ' + r.failure()?.errorText)); p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await p.clock.setFixedTime(new Date('2026-12-23T14:32:00'))
  await p.goto(URL0)
  if (seedIt) {
    await p.goto(URL0 + '#/data')
    await p.setInputFiles('input[type=file]', '/tmp/seed.json')
    await p.getByRole('button', { name: 'Объединить' }).click()
    await p.getByText('Записи объединены.').waitFor()
  }
  return p
}
const to = async (p, r) => { await p.evaluate((r) => (location.hash = '#/' + r), r); await p.waitForTimeout(120) }
const vis = (l) => l.waitFor({ timeout: 3000 }).then(() => true, () => false)
const btn = (p, n, o = {}) => p.getByRole('button', { name: n, ...o })
try {
  await Promise.all([false, true].map(async (mobile) => {
    const ok = (c, t) => { if (!c) fails++; console.log(c ? '  ок ' : 'СБОЙ ', mobile ? 'телефон  ' : 'компьютер', t) }
    const k = mobile ? 'm' : 'd'
    const e = await open(mobile, false)
    for (const r of ['inbox', 'today', 'time', 'calm', 'week', 'goals', 'habits', 'sunday', 'archive', 'data']) { await to(e, r); await e.screenshot({ path: `shots/${k}-empty-${r}.png`, fullPage: true }) }
    await e.context().close()
    const p = await open(mobile)
    await p.screenshot({ path: `shots/${k}-data-done.png`, fullPage: true })
    for (const r of ['inbox', 'today', 'time', 'calm', 'week', 'goals/health', 'habits', 'sunday', 'report', 'archive/evenings', 'archive/weeks', 'archive/goals', 'data', 'night', ...(mobile ? ['menu', 'install'] : [])]) {
      await to(p, r)
      const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      ok(over <= 0, `${r}: страница не шире экрана${over > 0 ? ` (+${over})` : ''}`)
      await p.screenshot({ path: `shots/${k}-${r.replace('/', '-')}.png`, fullPage: true })
    }
    // Коробка идей → план и цель
    await to(p, 'inbox')
    await p.getByLabel('Новая мысль').fill('Купить билеты в театр'); await btn(p, 'Сохранить').click()
    await btn(p, 'В план').first().click(); await p.screenshot({ path: `shots/${k}-inbox-plan.png` })
    await p.locator('.daygrid button').first().click()
    await to(p, 'today'); ok(await vis(p.getByText('Купить билеты в театр')), 'мысль стала задачей на сегодня')
    await to(p, 'inbox'); await btn(p, 'К цели').first().click(); await p.locator('.goalchip', { hasText: 'портфолио' }).click()
    await to(p, 'goals/career'); ok(await vis(p.locator('.steps').getByText('Записаться на керамику с Аней')), 'мысль стала шагом цели')
    // Сегодня: невыполненное, галочка, запись времени
    await to(p, 'today')
    await btn(p, 'На сегодня').click(); ok(await vis(p.locator('.trow', { hasText: 'Отдать лишние вещи' })), 'невыполненное перенесено на сегодня')
    await btn(p, 'Выполнено: Презентация проекта').click(); await p.screenshot({ path: `shots/${k}-log.png`, fullPage: true })
    await btn(p, 'Записать', { exact: true }).click(); ok(await vis(p.locator('.trow', { hasText: 'Презентация' }).getByText('В Амнистии времени, 1 ч 30 мин')), 'время по задаче записано')
    await btn(p, 'Выполнено: Купить билеты в театр').click(); await btn(p, 'Не сейчас').click(); ok(await vis(btn(p, 'Записать время')), 'после «Не сейчас» осталась кнопка «Записать время»')
    await btn(p, 'Выполнено: Выбрать жильё').click()
    await to(p, 'goals/family'); ok(await p.locator('.panel .pct').innerText() === '75%', 'шаг из «Сегодня» сдвинул цель')
    await btn(p, 'Чтение').count()
    await to(p, 'time'); ok(await vis(p.getByText('Презентация проекта')), 'запись видна в «Амнистии»')
    // Амнистия
    await p.locator('.tiles button', { hasText: 'Отдых' }).click(); await btn(p, '45 мин', { exact: true }).click(); await btn(p, 'Записать время').click()
    ok(await p.locator('.entry').count() === 7, 'запись в три касания')
    await btn(p, /Удалить запись: Отдых/).click(); await btn(p, 'Отменить').click(); ok(await p.locator('.entry').count() === 7, 'удаление отменяется')
    // Новая задача с повтором
    await to(p, 'today'); await btn(p, 'Новая задача').click(); await p.waitForTimeout(400); await p.screenshot({ path: `shots/${k}-task.png` })
    await p.getByPlaceholder('Что нужно сделать?').fill('Вынести ёлку'); await btn(p, 'Каждый день').click(); await btn(p, 'Без времени').click(); await btn(p, 'Добавить задачу').last().click()
    await to(p, 'week'); await btn(p, 'Следующая неделя').first().click(); ok(await p.getByText('Вынести ёлку').count() === 7, 'повтор есть во всех днях следующей недели')
    await p.getByText('Вынести ёлку').nth(2).click(); await btn(p, /^Убрать только/).click(); ok(await p.getByText('Вынести ёлку').count() === 6, 'один день повтора убран')
    await p.getByText('Вынести ёлку').nth(2).click(); await btn(p, /все следующие/).click(); ok(await p.getByText('Вынести ёлку').count() === 2, 'повтор остановлен')
    // Шаг в план
    if (mobile) { await btn(p, 'Выбрать день').first().click(); await p.screenshot({ path: `shots/${k}-plan.png` }); await btn(p, /^пт, 1/).click(); await btn(p, 'Поставить в план').click(); ok(await vis(p.getByText(/Шаг стоит на/)), 'шаг поставлен на день') }
    else { const n = await p.locator('.week .wcard').count(); await p.locator('.chips button').first().dragTo(p.locator('.week section').nth(4)); await p.waitForTimeout(300); ok(await p.locator('.week .wcard').count() === n + 1, 'шаг перетащен на день') }
    // Штиль
    await to(p, 'calm'); await p.getByLabel('Что сегодня дало мне силы и радость?').fill('Прогулка'); await btn(p, 'Завершить день').click(); ok(await vis(p.getByText('Спокойной ночи')), 'день завершён')
    // Рефлексия
    await to(p, 'sunday'); ok(await p.locator('.fusslist').count() === 0, '«Суета» свёрнута'); await p.locator('.fuss').click(); ok(await p.locator('.fusslist li').count() === 2, '«Суета» раскрыта')
    ok(await vis(p.locator('.bankrow', { hasText: 'Прогулка' })), 'банк энергии попал в сводку')
    await p.getByLabel('Приоритет 1').fill('Отдохнуть'); await btn(p, 'Сверить курс с ИИ').click(); const rep = await p.locator('.report').inputValue(); ok(rep.includes('1. Отдохнуть') && rep.includes('Семья: 7 → 8'), 'отчёт собран')
    await to(p, 'week'); await btn(p, 'Следующая неделя').first().click(); ok(await vis(p.locator('.prios').getByText('Отдохнуть')), 'приоритет стоит в плане следующей недели')
    // Сохранность
    await p.waitForTimeout(200); await p.reload(); await to(p, 'calm'); ok(await p.getByLabel('Что сегодня дало мне силы и радость?').inputValue() === 'Прогулка', 'после перезагрузки всё на месте')
    // Перенос: ничего нового, чужой файл, ошибка объединения, замена, отмена
    await to(p, 'data')
    const f = 'input[type=file]'
    const [dl] = await Promise.all([p.waitForEvent('download'), btn(p, 'Скачать данные').click()]); await dl.saveAs(`/tmp/out-${k}.json`); ok(dl.suggestedFilename() === 'loom-2026-12-23.json', 'файл скачан: ' + dl.suggestedFilename())
    await p.setInputFiles(f, `/tmp/out-${k}.json`); ok(await vis(p.getByText('нет ничего нового')), 'свой же файл ничего не меняет')
    await p.setInputFiles(f, '/tmp/seed.json'); ok(await vis(p.getByText('нет ничего нового')), 'старый файл ничего не возвращает')
    writeFileSync('/tmp/bad.json', '{"x":1}'); await p.setInputFiles(f, '/tmp/bad.json'); ok(await vis(p.getByText('Этот файл не подошёл')) && await btn(p, /Заменить/).count() === 0, 'чужой файл отклонён без замены'); await p.screenshot({ path: `shots/${k}-data-err.png`, fullPage: true })
    const fut = JSON.parse(readFileSync('/tmp/seed.json')); fut.records[0].u += 1e11; writeFileSync('/tmp/fut.json', JSON.stringify(fut)); await p.setInputFiles(f, '/tmp/fut.json'); ok(await vis(p.getByText('Не получилось объединить')), 'ошибка объединения'); await p.screenshot({ path: `shots/${k}-data-fail.png`, fullPage: true })
    await btn(p, 'Заменить все данные').click(); await p.screenshot({ path: `shots/${k}-data-replace.png`, fullPage: true }); await btn(p, 'Заменить все данные').click(); ok(await vis(p.getByText('Все данные заменены')), 'замена выполнена')
    await btn(p, 'Отменить замену').click(); await to(p, 'calm'); ok(await p.getByLabel('Что сегодня дало мне силы и радость?').inputValue() === 'Прогулка', 'замена отменена, записи вернулись')
    // Напоминание о копии через 8 дней
    await p.clock.setFixedTime(new Date('2026-12-31T10:00:00')); await p.reload(); await to(p, 'calm'); await p.getByLabel('Как я могу это сделать?').fill('x'); await to(p, 'today'); ok(await vis(p.getByText('8 дней назад')), 'напоминание о копии'); await p.screenshot({ path: `shots/${k}-tip.png` }); await btn(p, 'Позже').click(); ok(await p.locator('.tip').count() === 0, '«Позже» скрывает')
    // Без интернета
    await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(500); await p.context().setOffline(true); await p.reload(); ok(await vis(p.getByRole('heading', { level: 1 }).first()), 'открывается без интернета')
    await p.context().close()
  }))
  // Один файл с диска
  const c = await b.newContext(); const s = await c.newPage(); s.on('pageerror', (e) => errors.push('single: ' + e.message)); await s.goto('file://' + process.cwd() + '/single/loom.html#/inbox'); await s.getByLabel('Новая мысль').fill('с диска'); await s.getByRole('button', { name: 'Сохранить' }).click(); await s.waitForTimeout(300); await s.reload(); ok(await vis(s.getByText('с диска')), 'версия одним файлом хранит записи')
} catch (e) { fails++; console.log('СБОЙ', e.message.slice(0, 900)) }
ok(!errors.length, 'ошибок в консоли нет ' + errors.slice(0, 5).join(' | '))
console.log(fails ? `Сбоев: ${fails}` : 'Всё прошло')
await b.close(); process.kill(-srv.pid)
process.exit(fails ? 1 : 0)
