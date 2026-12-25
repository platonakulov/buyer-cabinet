import { StrictMode, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Building2, Check, ChevronDown, ChevronRight, CircleCheck, Copy, Download, Eye,
  FileClock, FileSpreadsheet, Info, Printer, SlidersHorizontal, X,
} from 'lucide-react'
import '@fontsource-variable/onest'
import { getOrder, money, order, type Stage } from './model'
import { Positions, downloadCsv, type Filter } from './Positions'
import './styles.css'
import './print.css'

const stages: { id: Stage, title: string, status: string, hint: string }[] = [
  { id: 'received', title: 'Заявка принята', status: 'Принята', hint: 'Список получен, цены ещё не известны' },
  { id: 'matching', title: 'Подбор товаров', status: 'В работе', hint: '9 из 10 подобраны, есть предварительный счёт' },
  { id: 'review', title: 'Согласование', status: 'Нужно согласовать', hint: 'Покупатель проверяет предложение' },
  { id: 'confirmed', title: 'Подтверждение', status: 'Подтверждена', hint: 'Состав согласован, счёт ожидает оплаты' },
  { id: 'shipped', title: 'Отгрузка', status: 'Отгружена', hint: 'Оплата получена, товары отгружены' },
]

function readStage(): Stage {
  const value = new URLSearchParams(window.location.search).get('stage')
  return stages.find(s => s.id === value)?.id ?? 'matching'
}

type ModalName = 'demo' | 'payer' | 'approve'
const modalTitles = { demo: 'Этапы заявки', payer: 'Реквизиты плательщика', approve: 'Согласовать 9 позиций?' }
const fields = [
  ['Плательщик', order.payer.name], ['ИНН', order.payer.inn], ['КПП', order.payer.kpp],
  ['Адрес', order.payer.address], ['Электронная почта', order.payer.email],
]

function Requisites() {
  return <dl>{fields.map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
}

function App() {
  const [stage, setStage] = useState(readStage)
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const [modal, setModal] = useState<ModalName | null>(null)
  const [notice, setNotice] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const state = getOrder(stage)
  const current = stages.findIndex(s => s.id === stage)
  const pending = state.items.find(i => i.status === 'pending')
  const invoice = order.invoice

  useEffect(() => {
    const back = () => { setStage(readStage()); setFilter('all'); setQuery(''); setModal(null) }
    window.addEventListener('popstate', back)
    return () => window.removeEventListener('popstate', back)
  }, [])
  useEffect(() => {
    if (modal) dialog.current?.showModal()
    else dialog.current?.close()
  }, [modal])
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 2600)
    return () => window.clearTimeout(timer)
  }, [notice])

  function choose(next: Stage) {
    setModal(null)
    if (next === stage) return
    const url = new URL(window.location.href)
    url.searchParams.set('stage', next)
    history.pushState(null, '', url)
    setStage(next)
    setFilter('all')
    setQuery('')
    window.scrollTo(0, 0)
  }

  function selectOpen(filter: Filter) {
    setFilter(filter)
    setQuery('')
    document.getElementById('positions')?.focus({ preventScroll: true })
    document.getElementById('positions')?.scrollIntoView({ block: 'start' })
  }

  async function copy(value: string, success: string) {
    try { await navigator.clipboard.writeText(value); setNotice(success) }
    catch { setNotice('Не удалось скопировать. Выделите текст вручную.') }
  }

  const callouts = {
    received: ['Получили 10 позиций', 'Проверим характеристики и запросим цены у поставщиков. От вас пока ничего не требуется.'],
    matching: ['Подобрано 9 из 10 позиций', 'Уточняем цену и срок отгрузки тройника DN160/110. Пока ничего делать не нужно.'],
    review: ['Проверьте предложение', 'Тройник DN160/110 недоступен. Если остальные 9 позиций подходят, согласуйте их.'],
    confirmed: ['Состав согласован', 'После поступления оплаты начнём отгрузку. В демо платить не нужно.'],
    shipped: ['Все 9 товаров отгружены', 'Заказ передан со склада. Счёт доступен для вашей отчётности.'],
  }[stage]

  return <>
    <header className="topbar">
      <div className="wrap nav">
        <div className="brand"><img src="./mark.svg" width="34" height="34" alt="" />Складно</div>
        <span className="caption">Кабинет покупателя</span>
        <button className="demo" onClick={() => setModal('demo')} aria-haspopup="dialog" aria-label="Демо: сменить этап заявки">
          <SlidersHorizontal size={16}/><span>Демо<span className="wide">-режим</span></span><ChevronDown size={15}/>
        </button>
        <button className="profile" onClick={() => setModal('payer')} aria-haspopup="dialog" aria-label="Реквизиты покупателя">
          <span className="avatar">УП</span><span className="who">{order.payer.name}</span><ChevronDown className="who" size={16}/>
        </button>
      </div>
    </header>
    <main className="wrap">
      <div className="titlebar">
        <div className="titlerow">
          <h1>Заявка № {order.number}</h1>
          <button className="icon copy" aria-label="Скопировать номер заявки" title="Скопировать номер" onClick={() => copy(order.number, 'Номер скопирован')}><Copy size={18}/></button>
          <span className={'pill status ' + stage} role="status">{stages[current].status}</span>
        </div>
        <div className="titleactions">
          <button onClick={() => setModal('payer')}><Building2/>Реквизиты</button>
          <button onClick={() => window.print()}><Printer/>Печать</button>
        </div>
      </div>
      <div className="overview">
        <section className="panel process" aria-label="Обработка заявки">
          <div className="row">
            <h2>Ход заявки</h2>
            <button className="textlink" onClick={() => setModal('demo')}>Сменить этап<ChevronDown size={15}/></button>
          </div>
          <ol className="steps">
            {stages.map((s, n) => {
              const done = n < current || stage === 'shipped'
              return <li key={s.id} className={done ? 'done' : n === current ? 'now' : ''} aria-current={n === current ? 'step' : undefined}>
                <span className="stepicon" aria-hidden="true">{done ? <Check size={17} strokeWidth={2.8}/> : n + 1}</span>
                <span className="stepname">{s.title}</span>
                <span className="shortname" aria-hidden="true">{['Приём','Подбор','Сверка','Заказ','Отгрузка'][n]}</span>
              </li>
            })}
          </ol>
          <div className={'callout ' + stage} aria-live="polite">
            {stage === 'shipped' ? <CircleCheck size={20}/> : <Info size={20}/>}
            <div><strong>{callouts[0]}</strong> <p>{callouts[1]}</p></div>
            {stage === 'matching' && pending && <button className="toitem" onClick={() => selectOpen('pending')} aria-label={'Показать позицию в подборе: ' + pending.clientName}><ChevronRight size={21}/></button>}
            {stage === 'review' && <button className="primary approve" onClick={() => setModal('approve')}>Согласовать</button>}
          </div>
        </section>

        <section className="panel bill" aria-label="Счёт и оплата">
          <div className="row">
            <h2>{state.invoiceAvailable ? 'Счёт № ' + invoice.number : 'Счёт'}</h2>
            <span className={'pill ' + state.payment}>{state.payment === 'paid' ? 'Оплачен' : state.payment === 'absent' ? 'Не выставлен' : 'Не оплачен'}</span>
          </div>
          <div className="billcontent">
            <div className={'amount' + (state.subtotal === null ? ' unknown' : '')}>{state.subtotal === null ? 'Сумма уточняется' : money(state.subtotal)}</div>
            <p>{stage === 'received' ? 'Счёт появится после подбора товаров.' : stage === 'matching' ? 'За 9 позиций. Сумма может измениться.' : 'За 9 позиций без тройника DN160/110.'}</p>
          </div>
          {state.invoiceAvailable ? <div className="billbuttons">
            <a href={invoice.url} className="primary" download={invoice.filename}><Download size={19}/> Скачать счёт <span>PDF</span></a>
            <a className="icon preview" href={invoice.url} target="_blank" rel="noopener" title="Открыть PDF в новой вкладке" aria-label="Открыть счёт в новой вкладке"><Eye size={20}/></a>
          </div> : <button className="primary" disabled><FileClock size={18}/>Счёт ещё не готов</button>}
          <div className="training">Учебный счёт. Не для оплаты.</div>
        </section>
      </div>
      <section className="paper"><h2>Реквизиты плательщика</h2><Requisites/></section>
      <Positions items={state.items} shipped={stage === 'shipped'} filter={filter} query={query} setFilter={setFilter} setQuery={setQuery} />
      <footer><span>Складно · Кабинет покупателя</span>
        <button onClick={() => downloadCsv(state.items)}><FileSpreadsheet size={17}/>Выгрузить заявку в CSV</button></footer>
    </main>
    <dialog ref={dialog} aria-labelledby="modal-title" onCancel={() => setModal(null)}
      onClick={e => { if (e.target === dialog.current) setModal(null) }}>
      <div className="dialog-content">
        <div className="row"><h2 id="modal-title">{modal && modalTitles[modal]}</h2>
          <button className="icon close" aria-label="Закрыть" onClick={() => setModal(null)}><X size={20}/></button>
        </div>
        {modal === 'demo' && <>
          <p>Посмотрите, как меняется заявка на каждом этапе. Это учебные данные.</p>
          <div className="choices">{stages.map((s, i) =>
            <button key={s.id} onClick={() => choose(s.id)} aria-pressed={s.id === stage}>
              <span className="stepicon">{i+1}</span><span>{s.title}<small>{s.hint}</small></span>
              {s.id === stage && <Check size={20}/>}
            </button>)}</div>
        </>}
        {modal === 'payer' && <>
          <Requisites/>
          <p>Данные учебные. Их нельзя использовать для реальных платежей.</p>
          <button className="primary" onClick={() => copy(fields.map(pair => pair.join(': ')).join('\n'), 'Реквизиты скопированы')}><Copy size={17}/>Скопировать реквизиты</button>
        </>}
        {modal === 'approve' && <>
          <p>В заказ войдут только подобранные товары на сумму <b>{money(state.subtotal!)}</b>. Тройник DN160/110, 4 шт., в заказ не войдёт.</p>
          <p>Это демонстрация. Подтверждение не отправляет заказ и не списывает деньги.</p>
          <button className="primary" onClick={() => choose('confirmed')}>Подтвердить состав</button>
          <button className="cancel" onClick={() => setModal(null)}>Вернуться к заявке</button>
        </>}
        {notice && modal && <span role="status" className="feedback">{notice}</span>}
      </div>
    </dialog>
    {notice && !modal && <span className="toast" role="status">{notice}</span>}
  </>
}
createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>)
