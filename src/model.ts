import order from './order.json' with { type: 'json' }

export { order }

export type Stage = 'received' | 'matching' | 'review' | 'confirmed' | 'shipped'
type SourceItem = (typeof order.items)[number]

type Offer = {
  supplierName: string
  supplierSku: string
  unitPriceKopecks: number
  lineTotalKopecks: number
}

export type Item = Pick<SourceItem, 'id' | 'clientName' | 'quantity' | 'unit'> & (
  | (Offer & { status: 'matched'; shippingEta: string | null })
  | ({ [Key in keyof Offer]: null } & { status: 'pending' | 'unavailable'; shippingEta: null })
)

function itemAtStage(row: SourceItem, stage: Stage): Item {
  if (stage === 'received' || row.status === 'pending') {
    return {
      ...row,
      status: stage === 'received' || stage === 'matching' ? 'pending' : 'unavailable',
      supplierName: null,
      supplierSku: null,
      unitPriceKopecks: null,
      lineTotalKopecks: null,
      shippingEta: null,
    }
  }
  if (row.status !== 'matched' || row.unitPriceKopecks === null ||
      row.lineTotalKopecks !== row.unitPriceKopecks * row.quantity ||
      !row.supplierName || !row.supplierSku) {
    throw new Error(`Некорректное предложение по позиции №${row.id}`)
  }
  return { ...row, status: 'matched' }
}

export function getOrder(stage: Stage) {
  const items = order.items.map(row => itemAtStage(row, stage))
  const priced = items.filter(item => item.status === 'matched')
  const invoiceAvailable = priced.length > 0
  const payment: 'absent' | 'unpaid' | 'paid' = !invoiceAvailable
    ? 'absent'
    : stage === 'shipped' ? 'paid' : 'unpaid'

  // Итог относится ко всей заявке, даже когда поиск скрывает часть строк.
  return {
    items,
    subtotal: invoiceAvailable
      ? priced.reduce((sum, row) => sum + row.lineTotalKopecks, 0)
      : null,
    matched: priced.length,
    pending: items.filter(item => item.status === 'pending').length,
    unavailable: items.filter(item => item.status === 'unavailable').length,
    invoiceAvailable,
    payment,
  }
}

const rubles = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 })
const withKopecks = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export function money(kopecks: number): string {
  const format = kopecks % 100 === 0 ? rubles : withKopecks
  return format.format(kopecks / 100) + '\u00a0₽'
}

function normalize(text: string) {
  return text.toLowerCase().replace(/\s+/g, '')
}

export function filterRows(items: Item[], filter: 'all' | Item['status'], query: string): Item[] {
  const token = normalize(query)
  return items.filter(item =>
    (filter === 'all' || item.status === filter) &&
    [item.clientName, item.supplierName, item.supplierSku].some(
      value => value !== null && normalize(value).includes(token)
    )
  )
}
