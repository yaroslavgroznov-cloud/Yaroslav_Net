// node --test scripts/marshruty.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {isRod, marshrut, sverit} from './marshruty.mjs'

const src = ['index.astro', '404.astro', 'en/index.astro', 'svod.astro', 'rod.astro', 'rod/terms.astro', 'ru/rod.astro']
const dom = ['index.html', '404.html', 'en/index.html', 'svod.html']
const rod = ['rod.html', 'rod/terms.html', 'ru/rod.html']

test('файл и каталог дают один маршрут', () => {
  assert.equal(marshrut('ru/rod.html'), marshrut('ru/rod/index.html'))
  assert.equal(marshrut('index.html'), '/')
})
test('rod.html — РОД; похожие имена — нет', () => {
  for (const f of ['rod.html', 'rod.astro', 'uk/rod.html', 'ru/rod/terms.html']) assert.ok(isRod(f), f)
  for (const f of ['rodina.html', 'letter.html', 'ru/index.html', 'en/rod.html']) assert.ok(!isRod(f), f)
})
test('верные сборки проходят, в том числе с новой страницей', () => {
  assert.deepEqual(sverit(src, dom, false), [])
  assert.deepEqual(sverit(src, rod, true), [])
  assert.deepEqual(sverit([...src, 'novaya.astro'], [...dom, 'novaya.html'], false), [])
})
test('пропавшая, лишняя и чужая страница — отказ', () => {
  assert.deepEqual(sverit(src, dom.slice(0, 3), false), ['нет в сборке: /svod'])
  assert.deepEqual(sverit(src, [...dom, 'x.html'], false), ['лишняя в сборке: /x'])
  assert.deepEqual(sverit(src, [...dom, 'rod.html'], false), ['лишняя в сборке: /rod'])
  // Число страниц верное, перечень — нет: прежняя проверка такое пропускала.
  assert.equal(sverit(src, [...dom.slice(0, 3), 'x.html'], false).length, 2)
  assert.ok(sverit([], [], true).length)
})
