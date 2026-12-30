import type { Day } from '../lib/dates'
import type { CatId, SphereId } from '../lib/spheres'

export interface Base {
  id: string
  /** Когда создано и когда изменено, мс */
  c: number
  u: number
  /** Запись, вместе с которой удаляется эта: цель для шага, привычка для отметки */
  parent?: string
}
interface Plan { time: string | null; dur: number | null; done: boolean; doneOn: Day | null; entryId: string | null }

export interface Idea extends Base { type: 'idea'; text: string }
export interface Task extends Base, Plan { type: 'task'; title: string; sphere: SphereId | null; date: Day; left: boolean; repeat: number[] | null; until: Day | null }
/** Отметка одного дня повторяющейся задачи, id = задача:день */
export interface Mark extends Base { type: 'mark'; parent: string; date: Day; done: boolean; doneOn: Day | null; entryId: string | null; skip: boolean }
export type Horizon = 'quarter' | 'year' | 'long'
export interface Goal extends Base { type: 'goal'; title: string; sphere: SphereId; hz: Horizon; archivedOn: Day | null }
/** Шаг цели сам хранит свой день, поэтому шаг и задача в плане — одна запись. */
export interface Step extends Base, Plan { type: 'step'; parent: string; title: string; date: Day | null; left: boolean }
export interface Habit extends Base { type: 'habit'; name: string; icon: string; perWeek: number }
export interface HabitLog extends Base { type: 'hlog'; parent: string; date: Day }
export interface Entry extends Base { type: 'entry'; cat: CatId; min: number; note: string; date: Day; at: string }
/** Вечер и неделя: у каждого ответа своё время правки (ft). */
export interface Sheet<T extends string> extends Base { type: T; date: Day; f: Record<string, string>; ft: Record<string, number> }
export type Evening = Sheet<'evening'>
export type Week = Sheet<'week'>

export type Live = Idea | Task | Mark | Goal | Step | Habit | HabitLog | Entry | Evening | Week
export type Type = Live['type']
/** Память об удалении. Текст записи не хранится. casc — удалено вместе с родителем. */
export interface Tomb extends Base { type: Type; del: true; casc?: boolean }
export type Rec = Live | Tomb
export type Of<T extends Type> = Extract<Live, { type: T }>

export const TYPES: Type[] = ['entry', 'task', 'idea', 'goal', 'step', 'habit', 'hlog', 'mark', 'evening', 'week']
export const isTomb = (r: Rec): r is Tomb => 'del' in r && r.del === true
