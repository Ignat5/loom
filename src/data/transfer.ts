import { fileName, serialize, type Device } from './file'
import { setMeta, snapshot } from './store'

const ua = navigator.userAgent
export const isIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
export const isSafari = isIOS && !/CriOS|FxiOS|YaBrowser|EdgiOS|OPiOS|OPT\//.test(ua)
export const device: Device = isIOS || /Android/.test(ua) ? 'phone' : 'computer'
export const standalone = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

/** На iPhone — окно «Поделиться», на компьютере — папка «Загрузки». false, если передумали. */
export async function download(copy = false): Promise<boolean> {
  const at = Date.now()
  const name = fileName(new Date(at), copy)
  const file = new File([serialize(snapshot(), device, at)], name, { type: 'application/json' })
  if (device === 'phone' && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }) } catch (e) {
      if ((e as Error).name === 'AbortError') return false
      save(file)
    }
  } else save(file)
  setMeta({ lastDownload: at })
  return true
}
function save(file: File) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(file)
  a.download = file.name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 60000)
}
