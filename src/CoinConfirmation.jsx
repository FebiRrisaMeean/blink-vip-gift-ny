import React, {useEffect, useRef, useState} from 'react';
import {Avatar, GiftFooterBack} from './Native.jsx';
import {findFriend, findPlan, price} from './model.mjs';

const nativeTopUp = 'blink:///market/coins';
const format = new Intl.NumberFormat('ru-RU');
const coinIcon = './assets/market-coin.png';

export function CoinConfirmation({order, balance, onClose, onConfirm, onTopUp}) {
  const dialog = useRef(null);
  const grabStart = useRef(null);
  const swiped = useRef(false);
  const [openingNative, setOpeningNative] = useState(false);
  const previousBalance = useRef(balance);
  const recipient = findFriend(order.friendId);
  const busy = order.status === 'pending';
  const shortfall = Math.max(0, order.amount - balance);
  const title = shortfall ? 'не хватает блинкоинов' : 'подтверди оплату';

  useEffect(() => {
    const trigger = dialog.current.closest('.webview').querySelector('.gift-plan .price-button');
    dialog.current.querySelector('.coin-sheet-top button').focus({preventScroll: true});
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

  function startDrag(event) {
    if (!event.isPrimary || event.button !== 0) return;
    grabStart.current = event.clientY;
    swiped.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event) {
    if (grabStart.current === null || !event.isPrimary) return;
    const travel = Math.max(0, event.clientY - grabStart.current);
    dialog.current.style.translate = `0 ${travel}px`;
  }

  function endDrag(event) {
    if (grabStart.current === null || !event.isPrimary) return;
    const close = event.type === 'pointerup' && event.clientY - grabStart.current >= 28;
    grabStart.current = null;
    dialog.current.style.removeProperty('translate');
    if (close) {
      swiped.current = true;
      onClose();
    }
  }

  return <div className="coin-sheet-layer" onClick={event => {
    if (event.target === event.currentTarget) onClose();
  }}>
    <section className="coin-sheet" ref={dialog} role="dialog" aria-modal="true" aria-labelledby="coin-sheet-title"
      onKeyDown={handleKey}>
      <button type="button" className="coin-sheet-grabber" aria-label="Свернуть шторку"
        onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag}
        onClick={event => {
          if (!swiped.current || event.detail === 0) onClose();
          swiped.current = false;
        }} />
      <header className="coin-sheet-top">
        <GiftFooterBack onClick={onClose} />
        <span className="market-balance" role="img" aria-label={'Баланс: ' + price(balance, 'coins')}>
          <img src={coinIcon} alt="" width="28" height="28" />
          {format.format(balance)}
        </span>
      </header>
      <h2 id="coin-sheet-title">{title}</h2>
      <p className="coin-sheet-description">{shortfall
        ? <>не хватает {price(shortfall, 'coins').toLowerCase()}. пополни баланс в блинке, затем вернись и подтверди оплату</>
        : <>спишем {price(order.amount, 'coins').toLowerCase()}. подарок появится у друга в чате с блинком</>}</p>
      <div className="coin-sheet-order">
        <Avatar friend={recipient} />
        <div><strong>@{recipient.username}</strong><span>Blink VIP · {findPlan(order.days).label}</span></div>
        <strong className="coin-sheet-price" aria-label={'Цена: ' + price(order.amount, 'coins')}>
          {format.format(order.amount)}<img src={coinIcon} width="20" height="20" alt="" />
        </strong>
      </div>
      {openingNative && shortfall > 0 && <p role="status" className="coin-sheet-message">
        если блинк не открылся, попробуй ещё раз. заказ ждёт оплаты
      </p>}
      <div className="coin-sheet-actions">
        {shortfall > 0 && !busy
          ? <a className="button" href={nativeTopUp} onClick={() => {
            setOpeningNative(true);
            onTopUp(order.id);
          }}>пополнить</a>
          : <button type="button" className="button" disabled={busy} onClick={onConfirm}>
            {busy ? 'подтверждаем оплату…' : 'подтвердить оплату'}
          </button>}
      </div>
    </section>
  </div>;
}
