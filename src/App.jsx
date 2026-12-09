import React, {useCallback, useEffect, useRef, useState} from 'react';
import Map from './Map.jsx';
import {apply, dateText, findFriend, findPlan, friends, initialState, plans, price, scenarios} from './model.mjs';

const storageKey = 'blink-vip-gift-ny-v1';
const hideControls = new URLSearchParams(location.search).get('view') === 'product';
const art = './assets/ny-gift.webp';

function readState() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) ?? initialState();
  } catch {
    return initialState();
  }
}

function readRoute() {
  const [screen = '', orderId = ''] = location.hash.slice(2).split('/');
  return {screen: screen || 'map', orderId};
}

const go = (screen, id) => {location.hash = '#/' + screen + (id ? '/' + id : '');};
const goLink = (screen, id) => '#/' + screen + '/' + id;

const stars = [
  [16, 22, 22], [21, 72, 9], [78, 14, 15], [90, 55, 8], [10, 54, 10],
  [81, 67, 26], [28, 10, 8], [88, 29, 11], [30, 85, 9], [65, 91, 12], [8, 83, 12],
];

function Artwork({small = false}) {
  return <div className={'artwork' + (small ? ' artwork-small' : '')} aria-hidden>
    <div className="art-aura" />
    <div className="orbit orbit-one" /><div className="orbit orbit-two" />
    {stars.map(([left, top, size]) => <span key={left} className="spark"
      style={{left: left + '%', top: top + '%', fontSize: size}}>✦</span>)}
    <img src={art} alt="" />
  </div>;
}

function Avatar({friend, className = ''}) {
  return <span className={`avatar tone-${friend.tone} ${className}`} aria-hidden>{friend.initials}</span>;
}

function Button({children, onClick, kind = '', disabled = false}) {
  return <button type="button" className={'button ' + kind} onClick={onClick} disabled={disabled}>{children}</button>;
}

function Panel({children, title, subtitle, back, action, variant = '', heading = null}) {
  return <>
    <header className={'screen-header ' + variant}>
      {back && <button type="button" onClick={back} className="back" aria-label="Назад">‹</button>}
      {heading ? <div className="header-title">{heading}</div> : <img className="header-brand" src="./assets/f548a.svg" alt="Blink" />}
    </header>
    <main className={'screen-main ' + variant}>
      {title && <div className="screen-heading"><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>}
      {children}
    </main>
    {action && <footer className={'screen-footer ' + variant}>{action}</footer>}
  </>;
}

function Rules() {
  return <article className="rules-list">
    <section><h2>Кому и на какой срок</h2><p>Подарок можно отправить другу в Blink. Выбери 30, 90, 180 или 360 дней VIP</p></section>
    <section><h2>Как открыть подарок</h2><p>Друг получит сообщение от Blink. Он сможет открыть подарок и активировать его в любое время, даже после окончания продаж</p></section>
    <section><h2>Если у друга уже есть VIP</h2><p>Подаренные дни добавятся к действующей подписке. Если включено автопродление, ближайшее списание сдвинется на срок подарка. Цена и период оплаты сохранятся</p></section>
    <section><h2>Если у друга ещё нет VIP</h2><p>Подписка начнёт действовать после активации. Подарок сам по себе не включает автопродление</p></section>
    <section><h2>Оплата и возврат</h2><p>Подарок оплачивается один раз. До активации даритель может обратиться в поддержку за возвратом. После подтверждения возврата подарок станет недоступен</p></section>
  </article>;
}

function Landing({closed, onChoose}) {
  return <Panel back={() => go('map')} variant="festive" action={<>
    <Button onClick={onChoose} disabled={closed}>{closed ? 'Продажи завершены' : 'Выбрать друга'}</Button>
    <a className="subtle-link" href="#/rules/landing">Условия дарения</a>
  </>}>
    <div className="landing">
      <Artwork />
      <h1>подари <em>Blink VIP</em></h1>
      <p>{closed ? 'Оплаченные подарки по-прежнему можно активировать' : 'Сделай другу новогодний подарок, который будет радовать и после праздников'}</p>
      <div className="landing-note"><span aria-hidden>✦</span><div><b>От 1 до 12 месяцев VIP</b><span>Друг сам выберет, когда открыть подарок</span></div></div>
    </div>
  </Panel>;
}

function FriendPicker({selected, choose}) {
  const [query, setQuery] = useState('');
  const search = query.trim().toLocaleLowerCase('ru').replace(/^@/, '');
  const results = friends.filter(friend => (friend.name + ' ' + friend.username).toLocaleLowerCase('ru').includes(search));
  return <>
    <header className="screen-header">
      <button type="button" className="back" onClick={() => go('landing')} aria-label="Назад">‹</button>
      <img className="header-brand" src="./assets/f548a.svg" alt="Blink" />
    </header>
    <div className="friend-heading">
      <h1>Кому подарим?</h1>
      <label className="search"><span className="search-icon" aria-hidden />
        <input type="search" placeholder="Имя или ник" aria-label="Имя или ник" value={query} onChange={event => setQuery(event.target.value)} />
        {query && <button className="clear" type="button" onClick={() => setQuery('')} aria-label="Очистить поиск">×</button>}
      </label>
    </div>
    <main className="screen-main friends-list" aria-label="Друзья">
      {results.map(friend => <button className="friend-row" key={friend.id} type="button" onClick={() => choose(friend.id)}>
        <Avatar friend={friend} /><span><strong>{friend.name}</strong><small>@{friend.username}</small></span>
        <span className="row-end" aria-hidden>{selected === friend.id ? '✓' : '›'}</span>
      </button>)}
      {!results.length && <p className="empty">Никого не нашли. Проверь имя или ник</p>}
    </main>
  </>;
}

function Summary({friend, days}) {
  return <div className="summary">
    <Avatar friend={friend} />
    <div><strong>{friend.name}</strong><span>Blink VIP · {days} дней</span></div>
  </div>;
}

function PlanPicker({friend, draft, method, select, checkout, closed}) {
  return <Panel title="Выбери срок VIP" subtitle="Друг активирует подарок, когда захочет" back={() => go('friends')}
    action={<>
      <Button onClick={checkout} disabled={closed} kind="price-button">К оплате <span>{price(findPlan(draft.days)[method], method)}</span></Button>
      <a href="#/rules/plan" className="subtle-link">Условия дарения</a>
    </>}>
    <div className="summary plan-recipient"><Avatar friend={friend} /><div><strong>{friend.name}</strong><span>Получатель</span></div>
      <button type="button" className="inline" onClick={() => go('friends')}>Изменить</button>
    </div>
    <fieldset className="plans">
      <legend className="sr-only">Срок подписки</legend>
      {plans.map(plan => <label className="plan-row" key={plan.days}>
        <input type="radio" name="term" checked={plan.days === draft.days} onChange={() => select(plan.days)} />
        <span><strong>{plan.label}</strong><small>{plan.days} дней</small></span>
        <b>{price(plan[method], method)}</b>
      </label>)}
    </fieldset>
  </Panel>;
}

function Checkout({order, balance, pay, closed}) {
  const method = order.method;
  const amount = price(order.amount, method);
  const friend = findFriend(order.friendId);
  if (closed) {
    return <Panel title="Продажи завершены" subtitle="Этот подарок уже нельзя оплатить" back={() => go('map')}
      action={<Button onClick={() => go('map')}>На карту</Button>}>
      <Summary friend={friend} days={order.days} />
    </Panel>;
  }
  if (method === 'coins') {
    return <Panel title="Оплата Блинкоинами" back={() => go('plan')}
      action={<>
        <Button onClick={pay} kind="price-button">Оплатить <span>{amount}</span></Button>
        <a href={goLink('rules', order.id)} className="subtle-link">Условия дарения</a>
      </>}>
      <Summary friend={friend} days={order.days} />
      <dl className="payment-details">
        <div><dt>Баланс</dt><dd>{price(balance, 'coins')}</dd></div>
        <div><dt>К списанию</dt><dd>{amount}</dd></div>
      </dl>
      {order.error === 'low' && order.amount > balance && <p className="error" role="alert"><b>Недостаточно Блинкоинов</b><br />Для оплаты не хватает ещё {price(order.amount - balance, 'coins')}</p>}
    </Panel>;
  }
  return <Panel title="Оплата подарка" back={() => go('plan')} variant="cloud"
    action={<>
      <Button onClick={pay} kind="price-button">{order.error ? 'Повторить оплату' : 'Подтвердить оплату'} <span>{amount}</span></Button>
      <a href={goLink('rules', order.id)} className="subtle-link">Условия дарения</a>
    </>}>
    <div className="cloud-card">
      <div className="cloud-brand"><span aria-hidden>◒</span> CloudPayments</div>
      <Summary friend={friend} days={order.days} />
      <div className="cloud-total"><span>Разовый платёж</span><b>{amount}</b></div>
      <p>Демо-оплата. Подтверждение не спишет деньги</p>
    </div>
    {order.error && <p className="error" role="alert"><b>Оплата не прошла</b><br />Попробуй оплатить этот же заказ ещё раз</p>}
  </Panel>;
}

const statusCopy = {
  pending: ['Ждём подтверждения оплаты', 'Обновим статус, когда получим подтверждение'],
  sending: ['Оплачено, отправляем', 'Подарок появится в чате друга с Blink'],
  sent: ['Подарок отправлен', 'Ждёт активации'],
  activating: ['Подарок отправлен', 'Друг активирует подарок'],
  activated: ['Подарок активирован', 'Подаренный срок добавлен к VIP друга'],
  refunding: ['Возврат выполняется', 'Подарок уже недоступен для активации'],
  refunded: ['Оплата возвращена', 'Подарок больше недоступен'],
};

function DonorStatus({order}) {
  const [title, subtitle] = statusCopy[order.status];
  const done = !['pending', 'sending'].includes(order.status);
  return <Panel variant="festive" action={done && <Button onClick={() => go('map')}>Готово</Button>}>
    <div className="outcome" role="status">
      <Artwork small />
      <h1>{title}</h1><p>{subtitle}</p>
      <Summary friend={findFriend(order.friendId)} days={order.days} />
    </div>
  </Panel>;
}

function Chat({order}) {
  return <Panel variant="chat" back={() => go('map')} heading={<><span className="chat-icon" aria-hidden>✦</span><b>Blink</b></>}>
    <div className="chat-history">
      <time dateTime="2026-12-20">20 декабря</time>
      <article className="message">
        <span className="message-author">Blink</span>
        {order.status !== 'refunded' ? <>
          <h1>Тебе подарили Blink VIP</h1><p>Подарок действует {order.days} дней после активации</p>
          <a className="message-button" href={goLink('gift', order.id)}>Открыть подарок</a>
        </> : <h1>Подарок недоступен</h1>}
      </article>
    </div>
  </Panel>;
}

function Recipient({order, activate}) {
  const friend = order && findFriend(order.friendId);
  const state = order?.status;
  const available = ['sent', 'activating', 'activated'].includes(state);
  const onBack = () => go(order && !['unpaid', 'sending', 'pending'].includes(state) ? 'chat' : 'map', order?.id);
  if (!available) return <Panel back={onBack} variant="festive">
    <div className="outcome"><div className="unavailable" aria-hidden>×</div><h1>Подарок недоступен</h1>
      <p>{state === 'refunding' ? 'Возврат ещё выполняется' : state === 'refunded' ? 'Оплату за этот подарок вернули' : 'По этой ссылке нельзя активировать подарок'}</p>
    </div>
  </Panel>;
  const activated = state === 'activated';
  const busy = state === 'activating';
  const effect = order.benefit;
  const renewal = order.existingVip?.charge;
  const title = activated ? (effect.charge ? 'VIP продлён' : 'VIP активирован') : busy ? 'Активируем VIP' : 'Тебе подарили Blink VIP';
  return <Panel back={onBack} variant="festive" action={
    activated ? <Button onClick={onBack}>Готово</Button>
      : <Button onClick={activate} disabled={busy}>{busy ? 'Подтверждаем активацию…' : 'Активировать'}</Button>
  }>
    <div className="outcome" aria-live="polite"><Artwork small />
      <h1>{title}</h1>
      <p>{activated ? `Добавлено ${order.days} дней` : `${friend.name} · ${order.days} дней`}</p>
      {activated ? <dl className="payment-details recipient-details">
        <div><dt>VIP до</dt><dd>{dateText(effect.end)}</dd></div>
        {effect.charge ? <>
          <div><dt>Следующее списание</dt><dd>{dateText(effect.charge)}</dd></div>
          <div><dt>Тариф</dt><dd>{price(effect.rubles, 'rub')} за {effect.period} дней</dd></div>
        </> : <div><dt>Автопродление</dt><dd>Выключено</dd></div>}
      </dl> : <p className="recipient-note">{renewal
        ? (busy ? 'Подтверждаем новую дату списания' : `Срок VIP и ближайшее списание сдвинутся на ${order.days} дней. Цена и цикл оплаты сохранятся`)
        : 'Подписка начнётся после активации'}</p>}
    </div>
  </Panel>;
}

function DemoControls({state, order, update, open, close}) {
  const [confirmRefund, setConfirmRefund] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const usable = order && !['unpaid', 'pending', 'sending'].includes(order.status);
  const canRefund = order?.status === 'sent';
  const chatOrder = order ?? Object.values(state.orders).findLast(candidate => !['unpaid', 'pending', 'sending'].includes(candidate.status));

  function jump(screen, id) {
    close();
    go(screen, id);
  }

  async function changeScenario(event) {
    setConfirmRefund(false);
    await update({type: 'scenario', scenario: event.target.value});
    jump('map');
  }

  return <aside aria-label="Сценарии демо" className={'demo-panel' + (open ? ' is-open' : '')}>
    <div className="demo-head"><h2>Сценарии демо</h2>
      <button type="button" className="demo-close" onClick={close} aria-label="Свернуть сценарии">×</button>
    </div>
    <label className="demo-select">Условия заказа
      <select value={state.scenario} onChange={changeScenario}>
        {Object.entries(scenarios).map(([id, scenario]) => <option key={id} value={id}>{scenario.label}</option>)}
      </select>
    </label>
    {order && <dl className="demo-order">
      <div><dt>Заказ</dt><dd>№ {order.id.slice(0, 8)}</dd></div>
      <div><dt>Списаний</dt><dd>{order.charges}</dd></div>
      {order.method === 'coins' && <div><dt>Баланс</dt><dd>{price(state.balance, 'coins')}</dd></div>}
    </dl>}
    <div className="demo-actions">
      {order && <button type="button" onClick={() => jump('order', order.id)}>Заказ дарителя</button>}
      <button type="button" disabled={!chatOrder || (chatOrder === order && !usable)} onClick={() => jump('chat', chatOrder.id)}>Чат получателя</button>
      {usable && <button type="button" onClick={() => jump('gift', order.id)}>Открыть старую ссылку</button>}
      {canRefund && <button type="button" onClick={() => setConfirmRefund(value => !value)}>Возврат через поддержку</button>}
      {confirmRefund && canRefund && <div className="demo-confirm"><p>Подтвердить возврат {price(order.amount, order.method)}?</p>
        <button type="button" onClick={async () => {
          await update({type: 'refund', id: order.id});
          setConfirmRefund(false);
          if (!['chat', 'gift'].includes(readRoute().screen)) jump('chat', order.id);
        }}>Подтвердить возврат</button></div>}
      <button type="button" disabled={state.salesClosed} onClick={() => update({type: 'close-sales'})}>{state.salesClosed ? 'Продажи завершены' : 'Завершить продажи'}</button>
      {order?.error === 'low' && state.balance < order.amount && <button type="button" onClick={() => update({type: 'top-up'})}>Пополнить тестовый баланс</button>}
      <button type="button" onClick={() => setConfirmReset(value => !value)}>Начать заново</button>
      {confirmReset && <div className="demo-confirm"><p>Очистить заказы и настройки в этом браузере?</p>
        <button type="button" onClick={async () => {
          await update({type: 'reset'});
          setConfirmReset(false);
          jump('map');
        }}>Очистить демо</button></div>}
    </div>
  </aside>;
}

export default function App() {
  const [state, setState] = useState(readState);
  const [route, setRoute] = useState(readRoute);
  const [controlsOpen, setControlsOpen] = useState(false);
  const storage = useRef(null);

  const update = useCallback(async (event) => {
    const save = () => {
      const persisted = storage.current ?? readState();
      const next = apply(persisted, event);
      if (next !== persisted) {
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
          storage.current = null;
        } catch {
          storage.current = next;
        }
        setState(next);
      }
      return next;
    };
    return navigator.locks && !event.type.startsWith('select-') ? navigator.locks.request(storageKey, save) : save();
  }, []);

  useEffect(() => {
    const navigation = () => setRoute(readRoute());
    const refresh = event => {
      if (!event.key || event.key === storageKey) setState(readState());
    };
    window.addEventListener('hashchange', navigation);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('hashchange', navigation);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  useEffect(() => {
    const timers = Object.values(state.orders).filter(order => order.nextAt)
      .map(order => window.setTimeout(() => update({type: 'advance', id: order.id}), Math.max(20, order.nextAt - Date.now())));
    return () => timers.forEach(window.clearTimeout);
  }, [state.orders, update]);

  const {screen, orderId} = route;
  const active = state.orders[state.activeId];
  const order = Object.hasOwn(state.orders, orderId) ? state.orders[orderId] : null;
  const friend = findFriend(state.draft.friendId);
  const method = scenarios[state.scenario].method;

  async function checkout() {
    const next = await update({type: 'create', id: crypto.randomUUID()});
    if (next.activeId) go('order', next.activeId);
  }

  let content;
  switch (screen) {
    case 'landing':
      content = <Landing closed={state.salesClosed} onChoose={() => go('friends')} />;
      break;
    case 'friends':
      content = <FriendPicker selected={state.draft.friendId} choose={async id => {
        await update({type: 'select-friend', friendId: id});
        go('plan');
      }} />;
      break;
    case 'plan':
      content = friend ? <PlanPicker friend={friend} draft={state.draft} method={method} closed={state.salesClosed}
        select={days => update({type: 'select-plan', days})} checkout={checkout} /> : <Landing closed={state.salesClosed} onChoose={() => go('friends')} />;
      break;
    case 'rules':
      content = <Panel title="Условия дарения" back={() => order ? go('order', order.id) : go(orderId === 'plan' ? 'plan' : 'landing')}><Rules /></Panel>;
      break;
    case 'order':
      content = order && (order.status === 'unpaid'
        ? <Checkout order={order} balance={state.balance} closed={state.salesClosed}
          pay={() => update({type: 'pay', id: order.id})} />
        : <DonorStatus order={order} />);
      break;
    case 'chat':
      content = order && !['unpaid', 'pending', 'sending'].includes(order.status) && <Chat order={order} />;
      break;
    case 'gift':
      content = <Recipient order={order} activate={() => update({type: 'activate', id: order.id})} />;
      break;
    default:
      content = <Map order={active} salesClosed={state.salesClosed} launch={() => go('landing')} chat={() => go('chat', active.id)} />;
  }

  return <div className={'layout' + (hideControls ? ' product-only' : '')}>
    <div className="phone" key={screen + orderId}>{content || <Recipient />}</div>
    {!hideControls && <>
      <button type="button" className="demo-toggle" aria-expanded={controlsOpen} onClick={() => setControlsOpen(value => !value)}>Сценарии демо <span>{controlsOpen ? '⌄' : '⌃'}</span></button>
      {controlsOpen && <button className="demo-scrim" type="button" aria-label="Закрыть сценарии" onClick={() => setControlsOpen(false)} />}
      <DemoControls state={state} order={order ?? active} update={update} open={controlsOpen} close={() => setControlsOpen(false)} />
    </>}
  </div>;
}
