import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { filterRows, getOrder, money, order } from '../src/model.ts'

const source = JSON.parse(readFileSync(new URL('../src/order.json', import.meta.url), 'utf8'))

test('Заявка № 853933: суммы строк, количество и итог в копейках согласованы', () => {
  assert.equal(source.number, '853933')
  assert.equal(source.currency, 'RUB')
  assert.equal(source.items.length, source.totalCount)
  assert.equal(source.totalCount, 10)
  assert.equal(new Set(source.items.map(row => row.id)).size, 10)
  const matched = source.items.filter(row => row.status === 'matched')
  assert.equal(matched.length, source.processedCount)
  assert.equal(matched.length, 9)
  let sum = 0
  for (const row of matched) {
    assert.ok(Number.isSafeInteger(row.unitPriceKopecks))
    assert.ok(Number.isSafeInteger(row.lineTotalKopecks))
    assert.equal(row.unitPriceKopecks * row.quantity, row.lineTotalKopecks)
    sum += row.lineTotalKopecks
  }
  assert.equal(sum, 13_178_600)
  assert.equal(sum, source.totalKopecks)
  assert.deepEqual(getOrder('matching').items, source.items)
  assert.equal(getOrder('matching').payment, source.paymentStatus)
})

for (const [stage, matched, pending, unavailable, payment] of [
  ['received', 0, 10, 0, 'absent'],
  ['matching', 9, 1, 0, 'unpaid'],
  ['review', 9, 0, 1, 'unpaid'],
  ['confirmed', 9, 0, 1, 'unpaid'],
  ['shipped', 9, 0, 1, 'paid'],
]) {
  test(`Этап ${stage}: видимость предложений, счёта и оплаты`, () => {
    const state = getOrder(stage)
    assert.equal(state.items.length, 10)
    assert.equal(state.matched, matched)
    assert.equal(state.pending, pending)
    assert.equal(state.unavailable, unavailable)
    assert.equal(state.subtotal, matched ? 13_178_600 : null)
    assert.equal(state.payment, payment)
    assert.equal(state.invoiceAvailable, payment !== 'absent')
    for (const [index, item] of state.items.entries()) {
      const original = source.items[index]
      if (index < matched) {
        assert.deepEqual(item, original)
      } else {
        assert.deepEqual(item, {
          ...original,
          status: pending ? 'pending' : 'unavailable',
          supplierName: null,
          supplierSku: null,
          unitPriceKopecks: null,
          lineTotalKopecks: null,
          shippingEta: null,
        })
      }
    }
  })
}

test('Переходы между демосценариями сохраняют исходную заявку и прежний снимок', () => {
  const snapshot = getOrder('matching')
  getOrder('received')
  getOrder('shipped')
  assert.deepEqual(snapshot.items, source.items)
  assert.deepEqual(order, source)
  assert.deepEqual(getOrder('matching'), snapshot)
})

test('Поиск по запросу клиента, товару и артикулу учитывает выбранный фильтр', () => {
  const { items } = getOrder('matching')
  const ids = (filter, text) => filterRows(items, filter, text).map(row => row.id)
  assert.deepEqual(ids('all', ' ТроЙНик  DN 160'), [10])
  assert.deepEqual(ids('matched', 'sinIKon'), [1])
  assert.deepEqual(ids('matched', 'demo- 009'), [9])
  assert.deepEqual(ids('pending', 'тройник'), [10])
  assert.deepEqual(ids('matched', 'тройник'), [5])
  assert.deepEqual(ids('unavailable', ''), [])
  assert.deepEqual(ids('all', 'нет такого товара'), [])
  assert.equal(ids('all', '  ').length, 10)
  assert.equal(filterRows(getOrder('review').items, 'unavailable', '')[0].id, 10)
  assert.deepEqual(items, source.items)
})

test('Сумма в рублях не теряет копейки и не добавляет лишние нули', () => {
  assert.equal(money(13_178_600), '131\u00a0786\u00a0₽')
  assert.equal(money(10_050), '100,50\u00a0₽')
  assert.equal(money(1), '0,01\u00a0₽')
  assert.equal(money(0), '0\u00a0₽')
})

test('Ссылка на учебный счёт соответствует локальному файлу PDF', () => {
  const { invoice } = source
  assert.equal(invoice.isTraining, true)
  assert.equal(invoice.number, 'DEMO-' + source.number)
  assert.equal(invoice.url, './' + invoice.filename)
  const file = readFileSync(new URL('../public/' + invoice.filename, import.meta.url))
  assert.equal(file.subarray(0, 5).toString(), '%PDF-')
  assert.ok(file.subarray(-128).toString().includes('%%EOF'))
})
