import { Clock3, Search, SearchX, X, CircleMinus, MoveRight } from 'lucide-react'
import { filterRows, money, order, type Item } from './model'
import { ProductArt } from './ProductArt'

export type Filter = 'all' | Item['status']
type Props = {
  items: Item[]
  shipped: boolean
  filter: Filter
  query: string
  setFilter: (filter: Filter) => void
  setQuery: (query: string) => void
}

const labels = { all: 'Все', matched: 'Подобраны', pending: 'В подборе', unavailable: 'Недоступны' }
const filters: Filter[] = ['all', 'matched', 'pending', 'unavailable']

function Position({ item, shipped, printOnly }: { item: Item, shipped: boolean, printOnly: boolean }) {
  const matched = item.status === 'matched'
  const waiting = item.status === 'pending'
  const [term, ...note] = (item.shippingEta || '').split(' после ')
  return <tr className={item.status + (printOnly ? ' paper-row' : '')}>
    <td className="original">
      <div className="product">
        <div className="picture" aria-hidden="true"><ProductArt id={item.id}/></div>
        <div><small className="mobile">В заявке</small>{item.clientName}</div>
      </div>
    </td>
    <td className="offer">
      <div className="offerbox">
        <MoveRight className="arrow" size={18} aria-hidden="true"/>
        <div>
          {matched ? <>
            <small className="mobile">Предложение поставщика</small>
            {item.supplierName}<small className="sku">Арт. {item.supplierSku}</small>
          </> : <>
            <span className="waiting">{waiting ? <Clock3 size={15}/> : <CircleMinus size={15}/>}
              {waiting ? 'Ожидает подбора' : 'Нет у поставщиков'}</span>
            <small>{waiting ? 'Цена и срок уточняются' : 'Исключено из предложения'}</small>
          </>}
        </div>
      </div>
    </td>
    <td className="qty"><small className="mobile">Количество</small>{item.quantity} {item.unit}</td>
    {matched ? <>
      <td className="unit"><small className="mobile">Цена за шт.</small>{money(item.unitPriceKopecks)}</td>
      <td className="cost"><small className="mobile">Сумма</small>{money(item.lineTotalKopecks)}</td>
      <td className="eta"><small className="mobile">Отгрузка</small>
        <span>{shipped ? 'Отгружено' : term ? term.replace(/(\d)-(\d)/, '$1–$2') : 'Уточняется'}</span>
        {!shipped && note.length > 0 && <small>после {note.join(' после ')}</small>}
      </td>
    </> : <td className="noquote" colSpan={3}>Не входит в сумму</td>}
  </tr>
}

export function Positions({ items, shipped, filter, query, setFilter, setQuery }: Props) {
  const shown = filterRows(items, filter, query)
  return <section className="panel positions" id="positions" tabIndex={-1} aria-label="Состав заявки">
    <div className="toolbar">
      <h2>Состав заявки</h2>
      <div className="filters" role="group" aria-label="Фильтр по статусу">
        {filters.map(f => {
          const n = items.filter(row => f === 'all' || row.status === f).length
          return n ? <button key={f} aria-pressed={f === filter} onClick={() => setFilter(f)}>
            {labels[f]} <span>{n}</span>
          </button> : null
        })}
      </div>
      <div className="search">
        <Search size={18}/><input value={query} type="search" onChange={event => setQuery(event.target.value)}
          placeholder="Поиск по товарам" aria-label="Поиск по названию или артикулу"/>
        {query && <button className="icon" onClick={() => setQuery('')} aria-label="Очистить поиск"><X size={16}/></button>}
      </div>
    </div>
    <span className="visually-hidden" role="status">Показано позиций: {shown.length}</span>
    <table aria-label="Товары и предложения поставщика">
      <thead><tr><th scope="col">В вашей заявке</th><th scope="col">Предложение поставщика</th>
        <th scope="col">Кол-во</th><th scope="col">Цена за шт.</th><th scope="col">Сумма</th><th scope="col">Отгрузка</th>
      </tr></thead>
      <tbody>
        {items.map(item => <Position key={item.id} item={item} shipped={shipped} printOnly={!shown.includes(item)}/>)}
      </tbody>
    </table>
    {!shown.length && <div className="empty">
      <SearchX size={32}/><h3>Таких товаров нет</h3>
      <p>Проверьте название, артикул или выбранный фильтр.</p>
      <button className="textlink" onClick={() => { setFilter('all'); setQuery('') }}>Сбросить поиск и фильтр</button>
    </div>}
  </section>
}

export function downloadCsv(items: Item[]) {
  const rows = [
    ['Заявка', 'Исходная позиция', 'Предложение', 'Артикул', 'Количество', 'Ед.', 'Цена, ₽', 'Сумма, ₽', 'Срок по предложению', 'Статус позиции'],
    ...items.map(i => [order.number, i.clientName, i.supplierName, i.supplierSku, i.quantity, i.unit,
      i.unitPriceKopecks === null ? '' : i.unitPriceKopecks / 100,
      i.lineTotalKopecks === null ? '' : i.lineTotalKopecks / 100, i.shippingEta, labels[i.status]]),
  ]
  const csv = rows.map(row => row.map(x => '"' + String(x ?? '').replaceAll('"','""') + '"').join(';')).join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }))
  a.download = 'Заявка-' + order.number + '.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
