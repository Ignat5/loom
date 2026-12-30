export const plural = (n: number, one: string, few: string, many: string) => {
  const a = Math.abs(n) % 100
  const b = a % 10
  return a > 10 && a < 20 ? many : b === 1 ? one : b >= 2 && b <= 4 ? few : many
}
export const count = (n: number, one: string, few: string, many: string) => `${n} ${plural(n, one, few, many)}`

export const fmtMin = (m: number) => {
  const h = Math.floor(m / 60)
  const r = m % 60
  return [h ? `${h} ч` : '', r || !h ? `${r} мин` : ''].filter(Boolean).join(' ')
}
