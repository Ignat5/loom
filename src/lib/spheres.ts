import { Activity, BookOpen, Briefcase, Circle, Coffee, Flame, Heart, House, Palette, Sparkles, Users, Wallet } from 'lucide-preact'

export const SPHERE_IDS = ['family', 'health', 'fin', 'rest', 'career', 'spirit', 'growth', 'friends', 'home', 'art'] as const
export type SphereId = (typeof SPHERE_IDS)[number]
export type CatId = SphereId | 'fuss'
export type Kind = 'good' | 'mid' | 'bad'

const tint = (c: string) =>
  '#' + [1, 3, 5].map((i) => Math.round(255 - (255 - parseInt(c.slice(i, i + 2), 16)) * 0.15).toString(16).padStart(2, '0')).join('')

export interface Cat { id: CatId; name: string; short: string; color: string; tint: string; icon: typeof Heart; kind: Kind }
const cat = (id: CatId, name: string, short: string, color: string, icon: typeof Heart, kind: Kind = 'good'): Cat => ({ id, name, short, color, tint: tint(color), icon, kind })

export const CATS: Cat[] = [
  cat('family', 'Семья', 'Семья', '#FF75A0', Heart),
  cat('health', 'Здоровье', 'Здоровье', '#8CE052', Activity),
  cat('fin', 'Финансы', 'Финансы', '#16A085', Wallet),
  cat('rest', 'Отдых', 'Отдых', '#4DA8FF', Coffee),
  cat('career', 'Карьера', 'Карьера', '#4B6EFF', Briefcase),
  cat('spirit', 'Духовность', 'Духовн.', '#8854D0', Sparkles),
  cat('growth', 'Личностный рост', 'Рост', '#FF9259', BookOpen),
  cat('friends', 'Окружение / Друзья', 'Друзья', '#FFD014', Users),
  cat('home', 'Быт / Дом', 'Быт', '#74B9FF', House, 'mid'),
  cat('art', 'Творчество', 'Творч.', '#C4458C', Palette),
  cat('fuss', 'Суета', 'Суета', '#FF4757', Flame, 'bad'),
]
export const SPHERES = CATS.slice(0, 10) as (Cat & { id: SphereId })[]
const byId = new Map(CATS.map((c) => [c.id, c]))
/** Задача без сферы, например мысль из «Коробки идей». */
export const NO_SPHERE = { id: '', name: 'Без сферы', short: '', color: '#9AA1AF', tint: '#F0F1F4', icon: Circle, kind: 'good' as Kind }
export const catOf = (id: CatId | null | undefined) => (id && byId.get(id)) || NO_SPHERE
