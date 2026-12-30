// Рисует PNG-значки из icon.svg. Запуск нужен, только если значок изменился.
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
const svg = readFileSync('public/icon.svg', 'utf8')
const b = await chromium.launch()
for (const [name, s] of [['apple-touch-icon', 180], ['icon-192', 192], ['icon-512', 512]]) {
  const p = await b.newPage({ viewport: { width: s, height: s } })
  await p.setContent(`<body style="margin:0;background:#fff;height:100vh;display:grid;place-items:center">${svg.replace('<svg', `<svg width="${s * 0.56}"`)}`)
  await p.screenshot({ path: `public/${name}.png` })
}
await b.close()
