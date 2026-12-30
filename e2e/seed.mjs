// Правдоподобная неделя из макетов. Используется только для проверки.
const at = (d, h = 9) => new Date(`2026-12-${String(d).padStart(2, '0')}T${String(h).padStart(2, '0')}:00:00`).getTime()
const day = (d) => `2026-12-${String(d).padStart(2, '0')}`
let n = 0
const R = []
const add = (type, o, t = at(21)) => { const r = { id: o.id ?? `r${++n}`, type, c: t + ++n, u: t + n, ...o }; R.push(r); return r }
const P = { time: null, dur: null, left: false, done: false, doneOn: null, entryId: null }
const G = { family: ['Летний отпуск всей семьёй', 'year', ['+Выбрать даты', '+Обсудить бюджет', 'Выбрать жильё', 'Купить билеты']], health: ['Пробежать 5 км без остановки', 'quarter', ['+Купить беговые кроссовки', '+Пробежка 1 км', 'Пробежка 2 км']], fin: ['Подушка безопасности на 3 месяца', 'year', ['+Посчитать расходы', '+Выбрать банк', '+Открыть счёт', 'Сравнить ставки по вкладам', 'Проверить итоги квартала']], career: ['Собрать портфолио', 'quarter', ['+Описать первый проект', 'Описать второй проект']], growth: ['Английский до уровня B2', 'year', ['+Пройти тест', 'Пройти 20 уроков']] }
for (const [s, [title, hz, steps]] of Object.entries(G)) { const g = add('goal', { title, hz, sphere: s, archivedOn: null }); steps.forEach((t, i) => add('step', { ...P, parent: g.id, title: t.replace('+', ''), date: null, done: t[0] === '+', doneOn: t[0] === '+' ? day(20 + i) : null })) }
add('goal', { title: 'Наладить сон', hz: 'quarter', sphere: 'health', archivedOn: null })
add('goal', { title: 'Обновить рабочее место', hz: 'quarter', sphere: 'home', archivedOn: day(20) })
const jil = R.find((r) => r.title === 'Выбрать жильё'); Object.assign(jil, { date: day(23), time: '20:00', dur: 45 })
const task = (d, time, sphere, title, o = {}) => add('task', { ...P, date: day(d), time, sphere, title, repeat: null, until: null, ...o })
task(23, '09:30', 'fin', 'Составить бюджет на месяц', { dur: 45, done: true, doneOn: day(23), entryId: 'e1' })
task(23, '14:00', 'career', 'Презентация проекта', { dur: 90 })
task(23, '18:00', 'health', 'Прогулка в парке', { dur: 60 })
task(16, null, 'home', 'Полить цветы', { repeat: [2] })
task(22, null, 'home', 'Отдать лишние вещи')
task(24, '10:00', 'career', 'Отчёт за месяц'); task(21, '19:00', 'growth', 'Урок английского', { repeat: [0, 3] })
for (const [id, cat, min, note, d, t] of [['e1', 'fin', 45, 'Составить бюджет на месяц', 23, '10:16'], ['e2', 'fuss', 30, 'Сидела в инстаграме', 23, '10:50'], ['e3', 'career', 60, 'Встреча с командой', 23, '12:04'], ['e4', 'home', 45, 'Завтрак и дорога', 23, '08:52'], ['e5', 'health', 30, 'Зарядка и душ', 23, '08:05'], ['e6', 'career', 480, '', 21, '18:00'], ['e7', 'fuss', 180, 'Отвечала на сообщения', 22, '18:00'], ['e8', 'family', 120, '', 22, '21:00']]) add('entry', { id, cat, min, note, date: day(d), at: t })
for (const [name, icon, perWeek, days] of [['Зарядка', 'dumbbell', 7, [1, 2, 3, 5, 6, 7, 8, 10, 17, 18, 19, 20, 21, 22, 23]], ['Английский', 'languages', 3, [2, 4, 5, 8, 10, 12, 15, 17, 19, 21, 23]], ['Чтение', 'book', 7, [1, 3, 4, 21, 22]]]) { const h = add('habit', { name, icon, perWeek }); days.forEach((d) => add('hlog', { id: `${h.id}:${day(d)}`, parent: h.id, date: day(d) })) }
add('idea', { text: 'Подарить маме фотоальбом с летними снимками' }, at(22, 22)); add('idea', { text: 'Записаться на керамику с Аней' }, at(23, 12))
const sheet = (type, d, f) => add(type, { id: `${type}:${day(d)}`, date: day(d), f, ft: Object.fromEntries(Object.keys(f).map((k) => [k, at(d)])) }, at(d))
sheet('evening', 21, { plus: 'Спокойное утро без телефона', minus: 'Очередь в банке' }); sheet('evening', 20, { q1: 'Снег' })
const S = { family: [7, 8], health: [5, 6], fin: [6, 7], rest: [6, 5], career: [8, 8], spirit: [4, 5], growth: [6, 7], friends: [6, 6], home: [7, 6], art: [3, 4] }
sheet('week', 14, { ...Object.fromEntries(Object.entries(S).map(([k, v]) => [`s_${k}`, String(v[0])])), a4: 'Телефон остаётся в прихожей', p1: 'Закончить презентацию проекта', p2: 'Три вечера без телефона', p3: 'Выйти на пробежку в субботу' })
sheet('week', 21, { ...Object.fromEntries(Object.entries(S).map(([k, v]) => [`s_${k}`, String(v[1])])), n_family: 'Выбрали жильё для отпуска' })
export const seed = { app: 'loom', format: 1, exportedAt: at(23, 14), device: 'phone', records: R }
