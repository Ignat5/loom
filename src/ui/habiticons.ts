import { BedDouble, BookOpen, Brain, Droplets, Dumbbell, Footprints, Languages, Leaf, Music, Palette, PenLine, Phone, Pill, Salad, Star, Sun } from 'lucide-preact'

export const HABIT_ICONS = {
  star: Star, dumbbell: Dumbbell, languages: Languages, book: BookOpen, water: Droplets, walk: Footprints, sleep: BedDouble, mind: Brain,
  food: Salad, pill: Pill, pen: PenLine, music: Music, art: Palette, sun: Sun, leaf: Leaf, phone: Phone,
}
export type HabitIcon = keyof typeof HABIT_ICONS
export const HABIT_ICON_NAMES: Record<HabitIcon, string> = {
  star: 'Звезда', dumbbell: 'Спорт', languages: 'Языки', book: 'Книга', water: 'Вода', walk: 'Прогулка', sleep: 'Сон', mind: 'Ум',
  food: 'Еда', pill: 'Лекарства', pen: 'Записи', music: 'Музыка', art: 'Творчество', sun: 'Утро', leaf: 'Природа', phone: 'Звонок',
}
export const habitIcon = (k: string) => HABIT_ICONS[k as HabitIcon] ?? Star
const GUESS: [RegExp, HabitIcon][] = [
  [/заряд|спорт|трен|йог|бег|проб|растяж|планк/i, 'dumbbell'], [/англ|язык|испан|немец|франц|слов/i, 'languages'], [/чте|чита|книг/i, 'book'],
  [/вод[аыу]/i, 'water'], [/прогул|шаг|ходьб|гуля/i, 'walk'], [/сон|спать|лечь|лож/i, 'sleep'], [/медит|дыха|тишин|молит/i, 'mind'],
  [/овощ|завтрак|фрукт|еда|питан/i, 'food'], [/витамин|таблет|лекарств/i, 'pill'], [/дневник|писа|запис/i, 'pen'], [/музык|гитар|пианин|петь/i, 'music'],
  [/рис|акварел|творч/i, 'art'], [/подъ[её]м|утро/i, 'sun'], [/цвет|растен|сад/i, 'leaf'], [/звон|позвон/i, 'phone'],
]
export const guessIcon = (name: string): HabitIcon => GUESS.find(([r]) => r.test(name))?.[1] ?? 'star'
