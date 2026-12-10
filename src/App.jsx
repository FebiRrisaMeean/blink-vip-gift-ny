import React, {useCallback, useContext, useEffect, useRef, useState} from 'react';
import Map from './Map.jsx';
import Annotations, {AnnotationMode} from './Annotations.jsx';
import {Avatar, ChatList, DynamicIsland, FriendPicker, GiftFooterBack, GiftMessage, GiftSender, ScrollArea, SystemChat, VipBackgroundEffects, VipStar, WebView, giftStyles} from './Native.jsx';
import {GiftBenefits, GiftReveal, GiftVipTitle, giftNotes} from './GiftLanding.jsx';
import {Hexes, NewYear} from './MapDestinations.jsx';
import {apply, coinPacks, currentVip, dateText, delivered, findFriend, findPlan, friends, GIFT_MESSAGE_LIMIT, giftPaymentMethod, initialState, plans, price, scenarios} from './model.mjs';

const params = new URLSearchParams(location.search);
const sharedView = params.get('view') === 'share';
const hideControls = sharedView || params.get('view') === 'product';
const storageKey = sharedView ? 'blink-vip-gift-ny-share-v1' : 'blink-vip-gift-ny-v1';
const prefsKey = 'blink-vip-gift-ny-view';
const presetVersion = 2;
const defaultView = {
  platform: 'ios', theme: 'vip', giftStyle: 'crystal', phoneSize: 'auto',
  giftNote: 'term', friendList: 'ready', giftChatDetails: false,
};
const themes = {ny: 'новый год', vip: 'Blink VIP'};
const sizes = {'390x844': [390, 844], '360x780': [360, 780], '360x640': [360, 640]};
const monthPrice = new Intl.NumberFormat('ru-RU', {maximumFractionDigits: 0});
const productPrice = (amount, method) => price(amount, method).toLowerCase();

function readState() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) ?? initialState();
  } catch {
    return initialState();
  }
}

function readViewPrefs() {
  if (sharedView) return defaultView;
  let saved;
  try { saved = JSON.parse(localStorage.getItem(prefsKey)); } catch {}
  const current = saved?.presetVersion === presetVersion ? saved : {...saved, ...defaultView};
  return {
    ...current,
    presetVersion,
    platform: ['ios', 'android'].includes(params.get('platform')) ? params.get('platform') : current.platform,
    giftStyle: Object.hasOwn(giftStyles, params.get('box')) ? params.get('box') : current.giftStyle,
    theme: Object.hasOwn(themes, params.get('theme')) ? params.get('theme') : current.theme,
  };
}

function readRoute() {
  const [screen = '', orderId = ''] = location.hash.slice(2).split('/');
  return {screen: screen || 'map', orderId};
}

const go = (screen, id) => {location.hash = '#/' + screen + (id ? '/' + id : '');};
const goLink = (screen, id) => '#/' + screen + '/' + id;

function Button({children, onClick, kind = '', disabled = false, reviewLabel}) {
  const reviewDisabled = useContext(AnnotationMode) && disabled;
  return <button type="button" className={'button ' + kind} onClick={disabled ? undefined : onClick}
    disabled={disabled && !reviewDisabled} aria-disabled={reviewDisabled || undefined} data-review-label={reviewLabel}>{children}</button>;
}

function Panel({children, title, subtitle, back, action, variant = '', headerTitle}) {
  return <>
    <header className={'screen-header ' + variant}>
      {back && <button type="button" onClick={back} className="back" aria-label="Назад">‹</button>}
      {headerTitle ?? <img className="header-brand" src="./assets/f548a.svg" alt="Blink" />}
    </header>
    <ScrollArea className={'screen-main ' + variant}>
      {title && <div className="screen-heading">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>}
      {children}
    </ScrollArea>
    {action && <footer className={'screen-footer ' + variant}>{action}</footer>}
  </>;
}

function Rules() {
  return <article className="rules-list">
    <section><h2>кому и на какой срок</h2><p>подарок можно отправить другу в блинке. выбери 30, 90, 180 или 360 дней Blink VIP</p></section>
    <section><h2>как открыть подарок</h2><p>друг получит сообщение от блинка. он сможет открыть подарок и активировать его в любое время, даже после окончания продаж</p></section>
    <section><h2>если у друга уже есть Blink VIP</h2><p>подаренные дни добавятся к действующей подписке. если включено автопродление, ближайшее списание сдвинется на срок подарка. цена и период оплаты сохранятся</p></section>
    <section><h2>если у друга ещё нет Blink VIP</h2><p>подписка начнёт действовать после активации. подарок сам по себе не включает автопродление</p></section>
    <section><h2>оплата и возврат</h2><p>подарок оплачивается один раз. до активации даритель может обратиться в поддержку за возвратом. после подтверждения возврата подарок станет недоступен</p></section>
  </article>;
}

function Landing({closed, onChoose, giftNote, theme}) {
  const [note, detail] = giftNotes[giftNote];
  return <Panel variant="landing-panel" action={<>
    <Button onClick={onChoose} disabled={closed}>{closed ? 'продажи завершены' : 'выбрать друга'}</Button>
    <a className="subtle-link" href="#/rules/landing">условия дарения</a>
  </>}>
    <div className="landing">
      {theme === 'vip' ? <GiftVipTitle /> : <h1>подари <em>Blink VIP</em></h1>}
      <p className="landing-intro">{closed ? 'оплаченные подарки по-прежнему можно активировать'
        : <>сделай другу новогодний подарок,<br />который будет радовать и после{'\u00a0'}праздников</>}</p>
      <div className="landing-note" data-review-label="Плашка о подарке" tabIndex={0}>
        <VipStar decorative animated className="landing-note-star gift-star-motion" />
        <div><b>{note}</b><span>{detail}</span></div>
      </div>
      <GiftBenefits />
    </div>
  </Panel>;
}

function Summary({friend, days}) {
  return <div className="summary" data-review-label="Сведения о получателе">
    <Avatar friend={friend} />
    <div><strong>{friend.name.toLowerCase()}</strong><span className="summary-term">Blink VIP · {days} дней</span></div>
  </div>;
}

function Coin({amount}) {
  return <span className="coin-price" aria-label={price(amount, 'coins')}>
    {monthPrice.format(amount)}<img src="./assets/blinkcoin.svg" width="18" height="18" alt="" />
  </span>;
}

function CoinTopUp({purchase}) {
  return <section className="coin-catalog" aria-labelledby="coin-catalog-title">
    <header className="coin-catalog-header">
      <div className="coin-catalog-heading">
        <h1 id="coin-catalog-title">купить блинкоины</h1>
        <button type="button" className="coin-catalog-about" aria-label="для чего эти монетки?"
          aria-describedby="coin-catalog-info" onClick={event => event.currentTarget.focus()}>
          <img src="./assets/market-coins-about.svg" width="16" height="16" alt="" />
        </button>
        <p id="coin-catalog-info" className="coin-catalog-info" role="tooltip">
          блинкоины нужны, чтобы покупать цифровые плюшки в Blink. помни: они живут только тут, вернуть или обналичить их нельзя
        </p>
      </div>
      <p className="coin-catalog-subtitle">монеты для покупки предметов</p>
    </header>
    <ul className="coin-packs" aria-label="Паки Блинкоинов">
      {coinPacks.map(pack => <li key={pack.coins} className="coin-pack">
        <img src="./assets/market-coins-pack.png" width="80" height="80" alt="" />
        <div className="coin-pack-amount">
          {monthPrice.format(pack.coins)}
          {pack.bonus && <small>{pack.bonus}% бонус</small>}
        </div>
        <button type="button" className="coin-pack-price" onClick={() => purchase(pack.coins)}
          aria-label={price(pack.coins, 'coins') + ' за ' + price(pack.rubles, 'rub')}>
          {price(pack.rubles, 'rub')}
        </button>
      </li>)}
    </ul>
  </section>;
}

function PlanPicker({friend, vip, draft, method, select, details, checkout, closed, theme}) {
  const selected = findPlan(draft.days);
  const anonymous = draft.anonymous ?? false;
  const message = draft.message ?? '';
  const title = 'выбери Blink VIP';
  return <Panel variant="gift-plan" headerTitle={theme === 'vip' ? <GiftVipTitle lines={[title]} /> : <h1>{title}</h1>}
    action={<>
      <div className="gift-footer-actions">
        <GiftFooterBack onClick={() => go('friends')} />
        <Button onClick={checkout} disabled={closed} kind="price-button" reviewLabel={method === 'coins' ? 'Оплатить' : 'К оплате'}>
          {method === 'coins' ? <>оплатить <Coin amount={selected.coins} /></> : <>к оплате <span>{price(selected.rub, 'rub')}</span></>}
        </Button>
      </div>
      <a href="#/rules/plan" className="subtle-link">условия дарения</a>
    </>}>
    <div className="summary plan-recipient" data-review-label="Получатель">
      <Avatar friend={friend} />
      <div><strong>@{friend.username}{vip && <VipStar />}</strong><span>получатель</span></div>
      <button type="button" className="inline" onClick={() => go('friends')}>изменить</button>
    </div>
    <fieldset className="plans">
      <legend className="sr-only">Срок подписки</legend>
      {plans.toReversed().map(plan => (
        <label className="plan-row" key={plan.days} data-review-label={plan.label}>
          <input type="radio" name="term" checked={plan.days === draft.days} onChange={() => select(plan.days)} aria-label={plan.label} />
          <span className="plan-term">{plan.label}</span>
          <span className="plan-month">
            {method === 'rub'
              ? price(plan.rub, 'rub')
              : <Coin amount={plan.coins} />}
          </span>
          {plan.discount && <b className="plan-discount">−{plan.discount}%</b>}
        </label>
      ))}
    </fieldset>
    <p className="plan-extension">если у друга уже есть Blink VIP, подарок продлит подписку</p>
    <fieldset className="gift-details" disabled={closed}>
      <legend className="sr-only">настройки подарка</legend>
      <label className="gift-message-field" data-review-label="коммент к подарку">
        <span className="gift-message-label">
          <span id="gift-message-label">коммент к подарку</span>
          <small id="gift-message-count">{message.length}/{GIFT_MESSAGE_LIMIT}</small>
        </span>
        <span className="gift-message-input" data-message={message}>
          <textarea id="gift-message" aria-labelledby="gift-message-label" aria-describedby="gift-message-count"
            rows={2} maxLength={GIFT_MESSAGE_LIMIT} value={message}
            onChange={event => details({type: 'select-message', message: event.target.value})} />
        </span>
      </label>
      <button type="button" className="gift-anonymous" role="switch" aria-checked={anonymous}
        onClick={() => details({type: 'select-anonymous', checked: !anonymous})}>
        анонимно
        <span className="gift-anonymous-switch" aria-hidden="true" />
      </button>
    </fieldset>
  </Panel>;
}

function ClosedCheckout({order}) {
  return <Panel title="продажи завершены" subtitle="этот подарок уже нельзя оплатить" back={() => go('map')}
    action={<Button onClick={() => go('map')} reviewLabel="На карту">на карту</Button>}>
    <Summary friend={findFriend(order.friendId)} days={order.days} />
  </Panel>;
}

function Checkout({order, pack, pay, back, closeFailure}) {
  const amount = price(pack?.rubles ?? order.amount, 'rub');
  const waiting = order?.status === 'pending';
  return <Panel title={pack ? 'покупка блинкоинов' : 'оплата подарка'} back={closeFailure ?? back} variant="cloud"
    action={closeFailure ? <Button onClick={closeFailure}>закрыть</Button> : <>
      <Button onClick={pay} disabled={waiting} kind="price-button" reviewLabel="Подтвердить оплату">
        подтвердить оплату <span>{amount}</span>
      </Button>
      {order && <a href={goLink('rules', order.id)} className="subtle-link" data-review-label="Условия дарения">условия дарения</a>}
    </>}>
    <div className="cloud-card">
      <div className="cloud-brand"><span aria-hidden>◒</span> CloudPayments</div>
      {pack ? <strong>{productPrice(pack.coins, 'coins')}</strong> : <Summary friend={findFriend(order.friendId)} days={order.days} />}
      <div className="cloud-total" data-review-label="Разовый платёж"><span>разовый платёж</span><b>{amount}</b></div>
      <p>демо-оплата. подтверждение не спишет деньги</p>
    </div>
    {waiting && <div className="screen-heading" role="status"><h2>ждём подтверждения оплаты</h2></div>}
    {closeFailure && <p className="error" role="alert" data-review-label="Оплата не прошла">оплата не прошла</p>}
  </Panel>;
}

function PaymentOutcome({order, pack, retry, done}) {
  return <Panel variant="festive" action={retry
    ? <Button onClick={retry}>попробовать ещё раз</Button>
    : <Button onClick={done}>готово</Button>}>
    <div className="outcome" role={retry ? 'alert' : 'status'}>
      <h1>{retry ? 'оплата не прошла' : 'баланс пополнен'}</h1>
      {order && <Summary friend={findFriend(order.friendId)} days={order.days} />}
      {pack && <p>{productPrice(pack.coins, 'coins')} · {price(pack.rubles, 'rub')}</p>}
    </div>
  </Panel>;
}

const statusCopy = {
  pending: ['Ждём подтверждения оплаты', 'обновим статус, когда получим подтверждение'],
  sending: ['Оплачено, отправляем', 'подарок появится в чате друга с блинком'],
  sent: ['Подарок отправлен', 'ждёт активации'],
  activating: ['Подарок отправлен', 'друг активирует подарок'],
  activated: ['Подарок активирован', 'подаренный срок добавлен к подписке Blink VIP друга'],
  refunding: ['Возврат выполняется', 'подарок уже недоступен для активации'],
  refunded: ['Оплата возвращена', 'подарок больше недоступен'],
};

function DonorStatus({order}) {
  const [title, subtitle] = statusCopy[order.status];
  const done = !['pending', 'sending'].includes(order.status);
  return <Panel variant="festive" action={done && <Button onClick={() => go('map')} reviewLabel="Готово">готово</Button>}>
    <div className="outcome" role="status">
      {done && <VipStar decorative animated={order.status === 'sent'}
        className={order.status === 'sent' ? 'outcome-star gift-star-motion' : 'outcome-star'} />}
      <h1>{title.toLowerCase()}</h1><p>{subtitle}</p>
      <Summary friend={findFriend(order.friendId)} days={order.days} />
    </div>
  </Panel>;
}

function Recipient({order, vip, activate, onBack}) {
  const state = order?.status;
  const available = ['sent', 'activating', 'activated'].includes(state);
  if (!available) return <Panel variant="festive">
    <div className="outcome"><div className="unavailable" aria-hidden>×</div><h1>подарок недоступен</h1>
      <p>{state === 'refunding' ? 'возврат ещё выполняется' : state === 'refunded' ? 'оплату за этот подарок вернули' : 'по этой ссылке нельзя активировать подарок'}</p>
      {delivered(order) && <><GiftSender order={order} />{order.message && <GiftMessage message={order.message} />}</>}
    </div>
  </Panel>;
  const activated = state === 'activated';
  const busy = state === 'activating';
  const effect = order.benefit;
  const renewal = vip?.charge;
  const title = activated ? (order.existingVip ? 'Blink VIP продлён' : 'Blink VIP активирован')
    : busy ? 'активируем Blink VIP' : 'тебе подарили Blink VIP';
  return <Panel variant="festive" action={
    activated ? <Button onClick={onBack} reviewLabel="Готово">готово</Button>
      : <Button onClick={activate} disabled={busy} reviewLabel={busy ? 'Подтверждаем активацию…' : 'Активировать'}>{busy ? 'подтверждаем активацию…' : 'активировать'}</Button>
  }>
    <div className="outcome" aria-live="polite"><VipStar decorative className="outcome-star" />
      <h1>{title}</h1>
      <p>{activated ? `добавлено ${order.days} дней` : `Blink VIP · ${order.days} дней`}</p>
      <GiftSender order={order} />
      {order.message && <GiftMessage message={order.message} />}
      {activated ? <dl className="payment-details recipient-details" data-review-label="Детали VIP">
        <div><dt>Blink VIP до</dt><dd>{dateText(effect.end)}</dd></div>
        {effect.charge ? <>
          <div><dt>следующее списание</dt><dd>{dateText(effect.charge)}</dd></div>
          <div><dt>стоимость</dt><dd>{price(effect.rubles, 'rub')} за {effect.period} дней</dd></div>
        </> : <div><dt>автопродление</dt><dd>выключено</dd></div>}
      </dl> : <p className="recipient-note">{renewal
        ? (busy ? 'подтверждаем новую дату списания' : `подарок добавится к действующей подписке Blink VIP и сдвинет ближайшее списание на ${order.days} дней. цена и цикл оплаты сохранятся`)
        : vip ? `подарок добавится к действующей подписке Blink VIP и продлит её на ${order.days} дней` : 'подписка начнётся после активации'}</p>}
    </div>
  </Panel>;
}

function DemoControls({state, order, latestMessage, update, open, close, platform, giftStyle, friendList,
  theme, phoneSize, giftNote, pinCourse, giftChatDetails, preferences}) {
  const [confirmRefund, setConfirmRefund] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const usable = delivered(order);
  const canRefund = order?.status === 'sent';
  const chatOrder = usable ? order : latestMessage;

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
    <label className="demo-select">Вариант коробки
      <select value={giftStyle} onChange={event => {
        preferences({giftStyle: event.target.value});
        jump('landing');
      }}>
        {Object.entries(giftStyles).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select>
    </label>
    <label className="demo-select">Оформление
      <select value={theme} onChange={event => {
        preferences({theme: event.target.value});
        close();
      }}>
        {Object.entries(themes).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select>
    </label>
    <label className="demo-select">Размер экрана
      <select value={phoneSize} onChange={event => {
        preferences({phoneSize: event.target.value});
        close();
      }}>
        <option value="auto">по размеру окна</option>
        {Object.entries(sizes).map(([id, [width, height]]) => <option key={id} value={id}>{width} × {height}</option>)}
      </select>
    </label>
    <label className="demo-select">Текст плашки
      <select value={giftNote} onChange={event => {
        preferences({giftNote: event.target.value});
        jump('landing');
      }}>
        {Object.entries(giftNotes).map(([id, [label]]) => <option key={id} value={id}>{label}</option>)}
      </select>
    </label>
    <label className="demo-select">Платформа
      <select value={platform} onChange={event => {
        preferences({platform: event.target.value});
        close();
      }}>
        <option value="ios">iOS</option><option value="android">Android</option>
      </select>
    </label>
    <label className="demo-select">Список друзей
      <select value={friendList} onChange={event => preferences({friendList: event.target.value})}>
        <option value="ready">Обычный список</option><option value="empty">Нет друзей</option>
        <option value="loading">Загрузка</option><option value="error">Ошибка загрузки</option>
      </select>
    </label>
    <label className="demo-select">Подарок в чате
      <select value={giftChatDetails ? 'full' : 'compact'}
        onChange={event => preferences({giftChatDetails: event.target.value === 'full'})}>
        <option value="full">С аватаром и посланием</option>
        <option value="compact">Без аватара и послания</option>
      </select>
    </label>
    <label className="demo-select">Движение пина М
      <select value={pinCourse} onChange={event => {
        preferences({pinCourse: event.target.value});
        jump('map');
      }}>
        <option value="east">на восток · 41 км/ч</option>
        <option value="west">на запад · 41 км/ч</option>
        <option value="still">без движения</option>
      </select>
    </label>
    {order && <dl className="demo-order">
      <div><dt>Заказ</dt><dd>№ {order.id.slice(0, 8)}</dd></div>
      <div><dt>Списаний</dt><dd>{order.charges}</dd></div>
      {order.method === 'coins' && <div><dt>Баланс</dt><dd>{price(state.balance, 'coins')}</dd></div>}
    </dl>}
    <div className="demo-actions">
      {order && <button type="button" onClick={() => jump('order', order.id)}>Заказ дарителя</button>}
      <button type="button" disabled={!chatOrder} onClick={() => jump('chat', chatOrder.id)}>Чат получателя</button>
      {usable && <button type="button" onClick={() => jump('gift', order.id)}>Открыть старую ссылку</button>}
      {canRefund && <button type="button" onClick={() => setConfirmRefund(value => !value)}>Возврат через поддержку</button>}
      {confirmRefund && canRefund && <div className="demo-confirm"><p>Подтвердить возврат {price(order.amount, order.method)}?</p>
        <button type="button" onClick={async () => {
          await update({type: 'refund', id: order.id});
          setConfirmRefund(false);
          if (!['chat', 'gift'].includes(readRoute().screen)) jump('chat', order.id);
        }}>Подтвердить возврат</button></div>}
      <button type="button" disabled={state.salesClosed} onClick={() => update({type: 'close-sales'})}>{state.salesClosed ? 'Продажи завершены' : 'Завершить продажи'}</button>
      <button type="button" onClick={() => setConfirmReset(value => !value)}>Начать заново</button>
      {confirmReset && <div className="demo-confirm"><p>Очистить заказы и настройки в этом браузере?</p>
        <button type="button" onClick={async () => {
          await update({type: 'reset'});
          setConfirmReset(false);
          preferences({...defaultView, eventSeen: false, pinCourse: 'east', birthdayDismissed: false});
          jump('map');
        }}>Очистить демо</button></div>}
    </div>
  </aside>;
}

export default function App() {
  const [state, setState] = useState(readState);
  const [route, setRoute] = useState(readRoute);
  const [controlsOpen, setControlsOpen] = useState(false);
  const seenReveals = useRef(new Set());
  const phone = useRef(null);
  const storage = useRef(null);
  const [viewPrefs, setViewPrefs] = useState(readViewPrefs);
  const [mapOffset, setMapOffset] = useState({x: 0, y: 0});

  function preferences(changes) {
    const next = {...viewPrefs, ...changes};
    if (!sharedView) {
      try { localStorage.setItem(prefsKey, JSON.stringify(next)); } catch {}
    }
    setViewPrefs(next);
  }

  const update = useCallback(async (event) => {
    const save = () => {
      const persisted = storage.current ?? readState();
      const next = apply(persisted, event);
      if (event.type === 'reset' || event.type === 'scenario') seenReveals.current.clear();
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

  const {screen: routeScreen, orderId: routeId} = route;
  const packPayment = state.packPayments?.[routeId];
  const pack = packPayment && coinPacks.find(candidate => candidate.coins === packPayment.coins);
  const packGift = packPayment?.giftId ? state.orders[packPayment.giftId] : null;
  const completedPackGift = (routeScreen === 'pack-payment' || routeScreen === 'payment-failed') && packGift
    && (packPayment.status === 'paid' || packGift.status !== 'unpaid') ? packGift.id : null;
  const orderId = completedPackGift ?? routeId;
  const active = state.orders[state.activeId];
  const order = Object.hasOwn(state.orders, orderId) ? state.orders[orderId] : null;
  const coinCheckout = (completedPackGift || routeScreen === 'order') && order?.method === 'coins' && order.status === 'unpaid' && !state.salesClosed
    ? order : null;
  const screen = coinCheckout ? 'coins' : completedPackGift ? 'order' : routeScreen;
  const friend = findFriend(state.draft.friendId);
  const method = giftPaymentMethod(state.scenario);
  const messages = Object.values(state.orders).filter(delivered);
  const latestMessage = messages.at(-1);
  const inbox = messages.filter(message => message.friendId === latestMessage?.friendId);
  const dialog = order ? messages.filter(message => message.friendId === order.friendId) : inbox;
  const unread = inbox.filter(message => !state.readMessages?.[message.id]).length;
  const dialogFriend = dialog[0]?.friendId;
  const dialogUnread = dialog.some(message => !state.readMessages?.[message.id]);
  const platform = viewPrefs.platform ?? defaultView.platform;
  const pinCourse = viewPrefs.pinCourse ?? 'east';
  const friendList = viewPrefs.friendList ?? defaultView.friendList;
  const giftChatDetails = viewPrefs.giftChatDetails ?? defaultView.giftChatDetails;
  const giftStyle = viewPrefs.giftStyle ?? defaultView.giftStyle;
  const theme = Object.hasOwn(themes, viewPrefs.theme) ? viewPrefs.theme : defaultView.theme;
  const phoneSize = Object.hasOwn(sizes, viewPrefs.phoneSize) ? viewPrefs.phoneSize : defaultView.phoneSize;
  const giftNote = Object.hasOwn(giftNotes, viewPrefs.giftNote) ? viewPrefs.giftNote : defaultView.giftNote;
  const [width, height] = sizes[phoneSize] ?? sizes['390x844'];
  const vipIds = friends.filter(person => currentVip(state, person.id)).map(person => person.id);
  const closeToMap = () => go('map');
  const closeGift = () => delivered(order) ? go('chat', order.id) : go('chats');
  const webview = (children, close = closeToMap, back) =>
    <WebView platform={platform} close={close} back={back}>{children}</WebView>;
  const giftThemeClass = `gift-webview gift-theme--${theme}`;
  const giftWebView = (children, close = closeToMap, landingStyle = false) => <WebView platform={platform} close={close}
    className={giftThemeClass + (landingStyle ? ' gift-webview--landing' : '')}>
    {landingStyle && theme === 'vip' && <VipBackgroundEffects />}
    {children}
  </WebView>;

  useEffect(() => {
    if (screen === 'chat' && dialogUnread) update({type: 'read-messages', friendId: dialogFriend});
  }, [screen, dialogFriend, dialogUnread, update]);

  const backFromCoins = useCallback(async id => {
    const source = id ? 'order' : 'coins';
    const stillHere = () => readRoute().screen === source && (!id || readRoute().orderId === id);
    if (!stillHere()) return;
    if (id) await update({type: 'resume-coins', id});
    if (stillHere()) go('plan');
  }, [update]);

  useEffect(() => {
    const currentRoute = readRoute();
    if (completedPackGift && currentRoute.orderId === routeId && currentRoute.screen === routeScreen) {
      location.replace(goLink('order', completedPackGift));
    }
  }, [completedPackGift, routeId, routeScreen]);

  async function checkout() {
    const next = await update({type: 'checkout', id: crypto.randomUUID()});
    if (!next.salesClosed && next.activeId && readRoute().screen === 'plan') go('order', next.activeId);
  }

  async function openPackPayment(coins) {
    const from = location.hash;
    const id = crypto.randomUUID();
    const next = await update({type: 'open-pack-payment', id, coins, giftId: coinCheckout?.id});
    if (next.packPayments?.[id] && location.hash === from) go('pack-payment', id);
  }

  async function retryPayment() {
    const from = location.hash;
    await update({type: 'retry-payment', id: orderId});
    if (location.hash === from) location.replace(goLink(packPayment ? 'pack-payment' : 'order', orderId));
  }

  const backToPacks = () => packGift ? go('order', packGift.id) : go('coins');
  const closeFailedPayment = () => location.replace(goLink('payment-failed', orderId));

  const reveal = (visit, children, variant = giftStyle) =>
    <GiftReveal key={visit} seen={seenReveals.current} visit={visit} variant={variant}>{children}</GiftReveal>;
  const landing = () => giftWebView(
    <GiftReveal key={giftStyle} variant={giftStyle}>
      <Landing closed={state.salesClosed} giftNote={giftNote} theme={theme} onChoose={() => go('friends')} />
    </GiftReveal>, closeToMap, true);
  const reviewStates = {
    map: state.salesClosed ? 'Продажи завершены' : 'Продажи открыты',
    landing: [giftStyles[giftStyle], themes[theme], giftNotes[giftNote][0]].join(' · '),
    friends: themes[theme],
    plan: `Выбор срока · ${themes[theme]} · ${method === 'rub' ? 'рубли' : 'коины'}`,
    coins: coinCheckout ? 'Пополнение для подарка' : 'Пополнение баланса',
    'pack-payment': packPayment?.status === 'failed' ? 'Ошибка пополнения' : 'Оплата пака',
    'payment-failed': 'Ошибка оплаты в Blink',
    order: order?.status === 'unpaid'
      ? state.salesClosed ? 'Продажи завершены' : order.error ? 'Ошибка оплаты' : 'Ожидает оплаты'
      : statusCopy[order?.status]?.[0],
    chats: unread ? 'Есть непрочитанные сообщения' : 'Без непрочитанных сообщений',
    chat: dialog.length ? 'Подарок в диалоге' : 'Сервисный диалог',
    gift: {sent: 'Ожидает активации', activating: 'Активируется', activated: 'Активирован', refunding: 'Возврат выполняется', refunded: 'Возвращён'}[order?.status] ?? 'Подарок недоступен',
    event: orderId === 'main' ? 'Задания' : 'Вступление',
  };
  const reviewState = [platform === 'ios' ? 'iOS' : 'Android', reviewStates[screen]].filter(Boolean).join(' · ');

  let content;
  switch (screen) {
    case 'landing':
      content = landing();
      break;
    case 'friends':
      content = <FriendPicker platform={platform} theme={theme} vipIds={vipIds} status={friendList} ready={() => preferences({friendList: 'ready'})}
        close={closeToMap} back={() => go('landing')} choose={async id => {
        await update({type: 'select-friend', friendId: id});
        go('plan');
      }} />;
      break;
    case 'plan':
      content = friend ? giftWebView(<>
        {theme === 'vip' && <VipBackgroundEffects />}
        <PlanPicker friend={friend} vip={vipIds.includes(friend.id)} draft={state.draft}
          method={method} closed={state.salesClosed} theme={theme}
          select={days => update({type: 'select-plan', days})} details={update} checkout={checkout} />
      </>) : landing();
      break;
    case 'coins':
      content = <WebView platform={platform} close={closeToMap} back={() => backFromCoins(coinCheckout?.id)}
        className={giftThemeClass}>
        <CoinTopUp purchase={openPackPayment} />
      </WebView>;
      break;
    case 'pack-payment': {
      if (!pack) content = landing();
      else if (packGift && state.salesClosed) content = webview(<ClosedCheckout order={packGift} />);
      else if (packPayment.status === 'paid') content = giftWebView(<PaymentOutcome pack={pack} done={backToPacks} />, backToPacks);
      else {
        const closeFailure = packPayment.status === 'failed' ? closeFailedPayment : undefined;
        content = webview(<Checkout pack={pack} back={backToPacks} closeFailure={closeFailure}
          pay={() => update({type: 'pay-pack', id: packPayment.id})} />, closeFailure ?? backToPacks);
      }
      break;
    }
    case 'payment-failed':
      if ((packGift || order) && state.salesClosed) content = webview(<ClosedCheckout order={packGift ?? order} />);
      else if (packPayment?.status === 'failed' || order?.error === 'payment') {
        content = giftWebView(<PaymentOutcome order={order} pack={pack} retry={retryPayment} />);
      } else content = landing();
      break;
    case 'rules':
      content = webview(<Panel title="условия дарения" back={() => order ? go('order', order.id) : go(orderId === 'plan' ? 'plan' : 'landing')}><Rules /></Panel>);
      break;
    case 'order':
      if (!order) content = landing();
      else if (order.status === 'unpaid' && state.salesClosed) content = webview(<ClosedCheckout order={order} />);
      else if (order.status === 'unpaid' || (order.status === 'pending' && order.method === 'rub')) {
        const closeFailure = order.error === 'payment' ? closeFailedPayment : undefined;
        content = webview(<Checkout order={order} closeFailure={closeFailure}
          pay={() => update({type: 'pay', id: order.id})} />, closeFailure,
          closeFailure ? undefined : () => go('plan'));
      } else {
        const status = <DonorStatus order={order} />;
        content = giftWebView(order.status === 'sent' ? reveal('order/' + order.id, status) : status,
          closeToMap, order.status === 'sent' || order.status === 'activating');
      }
      break;
    case 'chats':
      content = <ChatList platform={platform} latest={latestMessage} unread={unread} onMap={closeToMap} vipIds={vipIds}
        openChat={() => go('chat', latestMessage?.id)} birthdayVisible={!viewPrefs.birthdayDismissed}
        dismissBirthday={() => preferences({birthdayDismissed: true})} />;
      break;
    case 'chat':
      content = <SystemChat platform={platform} orders={dialog}
        selectedId={orderId} giftChatDetails={giftChatDetails} close={() => go('chats')} link={id => goLink('gift', id)} />;
      break;
    case 'gift': {
      const vip = order && (currentVip(state, order.friendId) ?? order.existingVip);
      const recipient = <Recipient order={order} vip={vip} onBack={closeGift} activate={() => update({type: 'activate', id: order.id})} />;
      content = giftWebView(order?.status === 'sent'
        ? reveal('gift/' + order.id, recipient, theme === 'vip' ? 'crystal' : 'fuchsia')
        : recipient, closeGift, ['sent', 'activating', 'activated'].includes(order?.status));
      break;
    }
    case 'hex':
      content = <Hexes platform={platform} close={closeToMap} />;
      break;
    case 'event':
      content = <NewYear platform={platform} stage={orderId} close={closeToMap} finishIntro={() => {
        preferences({eventSeen: true});
        go('event', 'main');
      }} />;
      break;
    default:
      content = <Map platform={platform} unread={unread} offset={mapOffset} setOffset={setMapOffset} salesClosed={state.salesClosed}
        launch={() => go('landing')} chat={() => go('chats')} vipIds={vipIds} pinCourse={pinCourse} />;
  }

  const renderLayout = listButton => (
    <div className={'layout' + (hideControls ? ' product-only' : '')} data-phone-size={phoneSize}
      style={{'--phone-width': width + 'px', '--phone-height': height + 'px'}}>
      <div className="phone" ref={phone}>
        <React.Fragment key={screen + orderId}>{content}</React.Fragment>
        {platform === 'ios' && <DynamicIsland />}
      </div>
      {(!hideControls || listButton) && <div className="demo-area">
        <div className="demo-toolbar review" data-review-ui>
          {!hideControls && <button type="button" className="demo-toggle" aria-expanded={controlsOpen}
            onClick={() => setControlsOpen(value => !value)}>Сценарии демо <span aria-hidden="true">{controlsOpen ? '⌄' : '⌃'}</span></button>}
          {listButton}
        </div>
        {!hideControls && <>
          {controlsOpen && <button className="demo-scrim" type="button" aria-label="Закрыть сценарии" onClick={() => setControlsOpen(false)} />}
          <DemoControls state={state} order={order ?? packGift ?? active} latestMessage={latestMessage} update={update}
            platform={platform} giftStyle={giftStyle} friendList={friendList} giftChatDetails={giftChatDetails} preferences={preferences}
            theme={theme} phoneSize={phoneSize} giftNote={giftNote} pinCourse={pinCourse}
            open={controlsOpen} close={() => setControlsOpen(false)} />
        </>}
      </div>}
    </div>
  );

  return sharedView ? renderLayout(null) :
    <Annotations phone={phone} screen={screen} stateLabel={reviewState}>{renderLayout}</Annotations>;
}
