// После сборки: сервис-воркер для работы без интернета и версия одним файлом.
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
const files = readdirSync('dist', { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && f.name !== 'sw.js').map((f) => `${f.parentPath}/${f.name}`.slice(5)).sort()
const hash = createHash('sha256')
for (const f of files) hash.update(f).update(readFileSync(`dist/${f}`))
const v = hash.digest('hex').slice(0, 12)
writeFileSync('dist/sw.js', `const NAME='loom-${v}',FILES=${JSON.stringify(['./', ...files.filter((f) => f !== 'index.html')])}
addEventListener('install',e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>skipWaiting())))
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('loom-')&&n!==NAME).map(n=>caches.delete(n)))).then(()=>clients.claim())))
addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return
e.respondWith(caches.open(NAME).then(c=>c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true,ignoreVary:true})).then(r=>r||fetch(e.request)))})
`)
// Один файл: стили, шрифты и код внутри страницы.
let html = readFileSync('dist/index.html', 'utf8')
html = html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\s*/, '')
html = html.replace(/<link rel="(manifest|apple-touch-icon)"[^>]*>\s*/g, '')
html = html.replace(/<link rel="icon"[^>]*>/, () => `<link rel="icon" href="data:image/svg+xml;base64,${readFileSync('dist/icon.svg').toString('base64')}">`)
html = html.replace(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/g, (_, f) => `<style>${readFileSync(`dist/${f}`, 'utf8').replace(/url\(\.?\/?(?:assets\/)?([^)"']+\.woff2)\)/g, (_, w) => `url(data:font/woff2;base64,${readFileSync(`dist/assets/${w}`).toString('base64')})`)}</style>`)
let code = ''
html = html.replace(/<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>/, (_, f) => { code = readFileSync(`dist/${f}`, 'utf8').replace(/<\/script/g, '<\\/script'); return '' })
html = html.replace('</body>', () => `<script type="module">${code}</script></body>`)
mkdirSync('single', { recursive: true })
writeFileSync('single/loom.html', html)
console.log('sw', v, files.length, 'файлов; один файл', Math.round(html.length / 1024), 'КБ')
