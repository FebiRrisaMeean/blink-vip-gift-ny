import React, {useEffect, useRef, useState} from 'react';
import {Avatar} from './Native.jsx';
import {findFriend, findPlan, price} from './model.mjs';

const nativeTopUp = 'blink:///market/coins';
const format = new Intl.NumberFormat('ru-RU');
const coinIcon = './assets/market-coin.png';

export function CoinConfirmation({order, balance, onClose, onConfirm, onTopUp}) {
  const dialog = useRef(null);
  const [openingNative, setOpeningNative] = useState(false);
  const previousBalance = useRef(balance);
  const recipient = findFriend(order.friendId);
  const busy = order.status === 'pending';
  const shortfall = Math.max(0, order.amount - balance);
  const title = shortfall ? 'Не хватает блинкоинов' : 'Подтверди оплату';

  useEffect(() => {
    const trigger = dialog.current.closest('.webview').querySelector('.gift-plan .price-button');
    dialog.current.querySelector('button').focus({preventScroll: true});
    return () => {
      if (trigger?.isConnected && !trigger.closest('[inert]')) trigger.focus({preventScroll: true});
    };
  }, []);

  useEffect(() => {
    if (previousBalance.current !== balance) setOpeningNative(false);
    previousBalance.current = balance;
  }, [balance]);

  function handleKey(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    }
    if (event.key !== 'Tab') return;
    const controls = dialog.current.querySelectorAll('button:not(:disabled),a[href]');
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return <div className="coin-sheet-layer" onClick={event => {
    if (event.target === event.currentTarget) onClose();
  }}>
    <section className="coin-sheet" ref={dialog} role="dialog" aria-modal="true" aria-labelledby="coin-sheet-title"
      onKeyDown={handleKey}>
      <header className="coin-sheet-top">
        <span className="market-balance" role="img" aria-label={'Баланс: ' + price(balance, 'coins')}>
          <img src={coinIcon} alt="" width="28" height="28" />
          {format.format(balance)}
        </span>
        <button type="button" className="coin-sheet-close" onClick={onClose} aria-label="Закрыть подтверждение">
          <span aria-hidden="true">×</span>
        </button>
      </header>
      <h2 id="coin-sheet-title">{title}</h2>
      <p className="coin-sheet-description">{shortfall
        ? <>Не хватает {price(shortfall, 'coins').toLowerCase()}. Пополни баланс в Блинке, затем вернись и подтверди оплату</>
        : <>Спишем {price(order.amount, 'coins').toLowerCase()}. Подарок появится у друга в чате с Блинком</>}</p>
      <div className="coin-sheet-order">
        <Avatar friend={recipient} />
        <div><strong>@{recipient.username}</strong><span>Blink VIP · {findPlan(order.days).label}</span></div>
        <strong className="coin-sheet-price" aria-label={'Цена: ' + price(order.amount, 'coins')}>
          {format.format(order.amount)}<img src={coinIcon} width="20" height="20" alt="" />
        </strong>
      </div>
      {order.error === 'payment' && <p role="alert" className="coin-sheet-message">
        Оплата не прошла. Блинкоины не списаны
      </p>}
      {openingNative && shortfall > 0 && <p role="status" className="coin-sheet-message">
        Если Блинк не открылся, попробуй ещё раз. Заказ ждёт оплаты
      </p>}
      <div className="coin-sheet-actions">
        {shortfall > 0 && !busy
          ? <a className="button" href={nativeTopUp} onClick={() => {
            setOpeningNative(true);
            onTopUp(order.id);
          }}>пополнить</a>
          : <button type="button" className="button" disabled={busy} onClick={onConfirm}>
            {busy ? 'подтверждаем оплату…' : order.error === 'payment' ? 'попробовать ещё раз' : 'подтвердить оплату'}
          </button>}
        <a className="subtle-link" href={'#/rules/' + order.id}>условия дарения</a>
      </div>
    </section>
  </div>;
}
