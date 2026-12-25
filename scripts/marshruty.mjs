import { readFileSync } from 'node:fs'
// Перечень маршрутов узла: источник — src/pages, а не число страниц (23.12.2026; прежние «12/29» падали от каждой новой страницы).
export const marshrut = f => '/' + f.replaceAll('\\', '/').replace(/\.(astro|html)$/, '').replace(/(^|\/)index$/, '')
// Языки мира собраны из src/pages/[lang]: один файл — страница на каждом языке из перечня узла.
export const YAZYKI = [...readFileSync(new URL('../src/i18n/locales.ts', import.meta.url), 'utf8').match(/MIR = \[(.*?)\]/)[1].matchAll(/"(\w+)"/g)].map(m => m[1])
const ROD = new RegExp(`^/(?:(?:ru|uk|${YAZYKI.join('|')}|\\[lang\\])/)?rod(?:/|$)`)
export const isRod = f => ROD.test(marshrut(f))
const razvernut = m => m.startsWith('/[lang]') ? YAZYKI.map(l => m.replace('[lang]', l)) : [m]

// istochniki — файлы src/pages, html — страницы сборки. Возвращает расхождения; пусто — сборка верна.
export function sverit(istochniki, html, rod) {
  const nado = istochniki.filter(f => f.endsWith('.astro') && isRod(f) === rod).map(marshrut).flatMap(razvernut)
  const est = html.map(marshrut)
  const bedy = []
  if (!nado.length) bedy.push('у узла нет ни одной страницы в src/pages')
  if (nado.some(m => m.includes('['))) bedy.push('динамический маршрут: перечень по файлам его не проверит')
  for (const m of nado) if (!est.includes(m)) bedy.push('нет в сборке: ' + m)
  for (const m of est) if (!nado.includes(m)) bedy.push('лишняя в сборке: ' + m)
  if (new Set(est).size !== est.length) bedy.push('маршрут собран дважды')
  return bedy
}
