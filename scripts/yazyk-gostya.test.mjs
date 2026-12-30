// node --test scripts/yazyk-gostya.test.mjs — язык по стране гостя.
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { build } from 'esbuild'

const koren = new URL('..', import.meta.url).pathname
const { outputFiles } = await build({ entryPoints: [koren + 'functions/_middleware.ts'], bundle: true, format: 'esm', write: false })
const { onRequest, NA_TREH } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const otvet = async (put, strana, zag = {}) => {
  const request = new Request('https://groznov.net' + put, { headers: { 'cf-ipcountry': strana, ...zag } })
  const r = await onRequest({ request, next: async () => new Response('свой', { status: 200 }) })
  return r.status === 302 ? r.headers.get('location').replace('https://groznov.net', '') : r.status
}

test('страна решает язык', async () => {
  assert.equal(await otvet('/', 'UA', { 'accept-language': 'en-US,en' }), '/uk')
  assert.equal(await otvet('/rod?a=1', 'DE'), '/de/rod?a=1')
  assert.equal(await otvet('/', 'US', { 'accept-language': 'uk' }), 200)
  assert.equal(await otvet('/', 'CH', { 'accept-language': 'fr-CH' }), '/fr')
  assert.equal(await otvet('/', 'PL', { 'accept-language': 'ru-RU' }), '/ru')
})
test('правовые страницы ведут только на изданный язык', async () => {
  assert.equal(await otvet('/tarify', 'UA'), '/uk/tarify')
  assert.equal(await otvet('/refund', 'DE'), 200)
  assert.equal(await otvet('/refund', 'DE', { 'accept-language': 'ru' }), '/ru/refund')
})
test('выбор гостя, переход внутри узла и поисковик сильнее страны', async () => {
  assert.equal(await otvet('/', 'UA', { cookie: 'house_lang=en' }), 200)
  assert.equal(await otvet('/', 'UA', { cookie: 'a=1; house_lang=ja' }), '/ja')
  assert.equal(await otvet('/', 'UA', { referer: 'https://groznov.net/uk' }), 200)
  assert.equal(await otvet('/', 'UA', { 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1)' }), 200)
})
test('www ведёт на основное имя, путь и параметры целы', async () => {
  const r = await onRequest({ request: new Request('https://www.groznov.net/rod?a=1', { headers: { 'cf-ipcountry': 'UA' } }), next: async () => new Response('') })
  assert.deepEqual([r.status, r.headers.get('location')], [301, 'https://groznov.net/rod?a=1'])
})
test('перечень адресов совпадает со страницами', () => {
  const p = koren + 'src/pages/'
  const est = (y, put) => existsSync(p + y + (put === '/' ? '/index' : put) + '.astro')
  const svoi = readdirSync(p, { recursive: true }).filter((f) => f.endsWith('.astro') && f !== '404.astro' && !/^(uk|ru|en|\[lang\])\//.test(f))
    .map((f) => '/' + f.slice(0, -6)).map((f) => (f === '/index' ? '/' : f)).sort()
  assert.deepEqual(JSON.parse(readFileSync(koren + 'public/_routes.json')).include, svoi)
  for (const put of svoi) {
    assert.ok(est('uk', put) && est('ru', put), put)
    assert.equal(est('[lang]', put), !NA_TREH.includes(put), put)
  }
})
