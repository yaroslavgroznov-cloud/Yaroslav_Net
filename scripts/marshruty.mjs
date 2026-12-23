// Перечень маршрутов узла: источник — src/pages, а не число страниц (23.12.2026; прежние «12/29» падали от каждой новой страницы).
export const marshrut = f => '/' + f.replaceAll('\\', '/').replace(/\.(astro|html)$/, '').replace(/(^|\/)index$/, '')
export const isRod = f => /^\/(?:(?:uk|ru)\/)?rod(?:\/|$)/.test(marshrut(f))

// istochniki — файлы src/pages, html — страницы сборки. Возвращает расхождения; пусто — сборка верна.
export function sverit(istochniki, html, rod) {
  const nado = istochniki.filter(f => f.endsWith('.astro') && isRod(f) === rod).map(marshrut)
  const est = html.map(marshrut)
  const bedy = []
  if (!nado.length) bedy.push('у узла нет ни одной страницы в src/pages')
  if (nado.some(m => m.includes('['))) bedy.push('динамический маршрут: перечень по файлам его не проверит')
  for (const m of nado) if (!est.includes(m)) bedy.push('нет в сборке: ' + m)
  for (const m of est) if (!nado.includes(m)) bedy.push('лишняя в сборке: ' + m)
  if (new Set(est).size !== est.length) bedy.push('маршрут собран дважды')
  return bedy
}
