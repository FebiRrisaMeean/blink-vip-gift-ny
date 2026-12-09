import React, {createContext, useEffect, useEffectEvent, useLayoutEffect, useRef, useState} from 'react';
import {
  isAnnotationStorageEvent, readAnnotations, readReceipt, updateRows, writeAnnotations,
} from './annotation-store.mjs';

const revision = __BLINK_REVISION__;
export const AnnotationMode = createContext(false);
const screenNames = {
  map: 'Карта', landing: 'WebView · Дарение VIP', friends: 'Выбор друга',
  plan: 'WebView · Срок VIP', rules: 'WebView · Условия дарения', order: 'WebView · Заказ',
  chats: 'Список чатов', chat: 'Чат «твой blink»', gift: 'WebView · Получение подарка',
  hex: 'Гексы', event: 'WebView · Новогодняя ситуативка',
};

const errors = {
  not_connected: 'Отправитель не подключён',
  not_authorized: 'Отправителю нужен вход',
  invalid_payload: 'Отправитель отклонил пакет',
  unknown_outcome: 'Исход отправки неизвестен',
  id_conflict: 'Отправитель обнаружил конфликт ID пакета',
};
const saved = 'Замечания сохранены. Можно повторить';
const waiting = 'Ждём ответа от отправителя…';
const storageError = 'Не удалось сохранить изменения в браузере';
const targetSelector = [
  'button', 'a[href]', 'label', 'input', 'select', 'textarea', '[role="button"]',
  '[data-review-label]', '[aria-label]', 'h1', 'h2', 'h3', 'p', 'li', 'img[alt]:not([alt=""])',
].join(',');

function findTarget(target, phone) {
  if (!(target instanceof Element) || !phone?.contains(target) || target.closest('[data-review-ui]')) return null;
  const explicit = target.closest('button, a[href], label, [data-review-label]');
  const element = explicit ?? target.closest(targetSelector);
  if (!element) return null;
  const name = element.dataset.reviewLabel || element.getAttribute('aria-label') || element.getAttribute('alt')
    || (element.matches('input, select, textarea') ? element.labels?.[0]?.textContent : element.textContent);
  const label = name?.replace(/\s+/g, ' ').trim().slice(0, 160);
  return label ? {element, label} : null;
}

function isProductTarget(target, phone) {
  return target instanceof Element && phone?.contains(target) && !target.closest('[data-review-ui]');
}

export default function Annotations({phone, screen: route, stateLabel, children}) {
  const screen = Object.hasOwn(screenNames, route) ? route : 'map';
  const [active, setActive] = useState(false);
  const [store, setStore] = useState(readAnnotations);
  const [panel, setPanel] = useState(null);
  const [text, setText] = useState('');
  const [notice, setNotice] = useState(() => store.packet && Object.hasOwn(store.submitted, store.packet.id)
    ? 'Подтверждение не получено. ' + saved : '');
  const [copyResult, setCopyResult] = useState('');
  const [copyText, setCopyText] = useState('');
  const [formError, setFormError] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const highlight = useRef(null);
  const dialog = useRef(null);
  const heading = useRef(null);
  const selectedEdit = useRef(null);
  const editor = useRef(null);
  const manualCopy = useRef(null);
  const toggle = useRef(null);
  const lastAttempt = useRef(null);
  const receiptTimer = useRef(null);
  const controlPressed = useRef(false);
  const opened = Boolean(panel);

  function persist(next) {
    try {
      writeAnnotations(next);
      setStore(next);
      return true;
    } catch {
      return false;
    }
  }

  function mark(element) {
    if (highlight.current === element) return;
    highlight.current?.removeAttribute('data-review-target');
    highlight.current = element;
    element?.setAttribute('data-review-target', '');
  }

  function switchMode() {
    mark(null);
    setActive(!active);
    setAnnouncement(active ? 'Режим аннотаций выключен' : 'Выберите элемент для замечания. Escape выключит режим');
  }

  function choose(target) {
    setFormError('');
    setText('');
    const state = [stateLabel, target.element.closest('[data-review-state]')?.dataset.reviewState].filter(Boolean).join(' · ');
    setPanel({kind: 'editor', note: {
      id: crypto.randomUUID(), screen: screenNames[screen], element: target.label, state, revision,
    }});
  }

  function openList(returnTo) {
    mark(null);
    setCopyResult('');
    setCopyText('');
    setPanel({kind: 'list', returnTo});
  }

  function edit(row) {
    setFormError('');
    setText(row.text);
    setPanel({kind: 'editor', note: row, editing: true});
  }

  function save(event) {
    event.preventDefault();
    const body = text.trim();
    if (!body) {
      setFormError('Введите замечание');
      editor.current.focus();
      return;
    }
    const current = readAnnotations();
    const note = {...panel.note, text: body, version: crypto.randomUUID()};
    const previous = current.rows.find(row => row.id === note.id);
    if (panel.editing && (!previous || previous.version !== panel.note.version)) {
      setFormError('Это замечание уже изменилось в другом окне. Откройте его из списка');
      return;
    }
    if (previous?.text !== body) {
      const rows = panel.editing ? current.rows.map(row => row.id === note.id ? note : row) : [...current.rows, note];
      if (!persist(updateRows(current, rows, screen, revision))) {
        setFormError(storageError);
        return;
      }
    }
    mark(null);
    setCopyText('');
    setCopyResult('');
    setAnnouncement('Замечание сохранено');
    if (panel.editing) openList(note.id);
    else setPanel(null);
  }

  function remove(id) {
    const current = readAnnotations();
    const rows = current.rows.filter(row => row.id !== id);
    if (!persist(updateRows(current, rows, screen, revision))) {
      setCopyResult(storageError);
      return;
    }
    setCopyText('');
    setCopyResult('Замечание удалено');
    heading.current?.focus();
  }

  function waitForReceipt(id, message, delay) {
    window.clearTimeout(receiptTimer.current);
    receiptTimer.current = window.setTimeout(() => {
      if (lastAttempt.current === id) setNotice(message);
    }, delay);
  }

  function submit(event) {
    if (!event.nativeEvent.isTrusted || !store.packet) return;
    const {id} = store.packet;
    const current = readAnnotations();
    // Save the versions represented by the exact packet already exposed on the clicked button.
    const versions = store.rows.map(row => row.version);
    lastAttempt.current = id;
    if (!persist({...current, submitted: {...current.submitted, [id]: versions}})) {
      setNotice('Не удалось записать попытку отправки в браузере');
      return;
    }
    setNotice(waiting);
    waitForReceipt(id, 'Ответ от отправителя не получен. ' + saved, 2500);
  }

  const receive = useEffectEvent(receipt => {
    const current = readAnnotations();
    if (!Object.hasOwn(current.submitted, receipt.id)) return;
    const latest = !lastAttempt.current || lastAttempt.current === receipt.id;

    if (receipt.status === 'delivered') {
      const versions = new Set(current.submitted[receipt.id]);
      const rows = current.rows.filter(row => !versions.has(row.version));
      const submitted = {...current.submitted};
      delete submitted[receipt.id];
      if (latest) window.clearTimeout(receiptTimer.current);
      const next = rows.length !== current.rows.length ? updateRows(current, rows, screen, revision) : current;
      if (!persist({...next, submitted})) {
        if (latest) setNotice('Доставка подтверждена. Не удалось обновить список в браузере');
        return;
      }
      if (latest) setNotice(rows.length ? 'Пакет доставлен. В списке остались замечания' : 'Замечания доставлены');
      setCopyText('');
      setCopyResult('');
      return;
    }

    if (!latest) return;
    lastAttempt.current = receipt.id;
    window.clearTimeout(receiptTimer.current);
    if (receipt.status === 'sending') {
      setNotice('Отправляем замечания…');
      waitForReceipt(receipt.id, 'Подтверждение ещё не получено. ' + saved, 12000);
    } else if (receipt.status === 'queued') {
      setNotice('Пакет в очереди. ' + saved);
    } else if (receipt.code === 'packet_too_large') {
      setNotice('Пакет больше 32 768 байт. Все замечания сохранены. Их можно скопировать');
    } else {
      const message = Object.hasOwn(errors, receipt.code) ? errors[receipt.code] : 'Не удалось подтвердить отправку';
      setNotice(message + '. ' + saved);
    }
  });

  async function copy() {
    const value = JSON.stringify(store.packet, null, 2);
    setCopyText('');
    setCopyResult('');
    try {
      await navigator.clipboard.writeText(value);
      setCopyResult('Замечания скопированы');
    } catch {
      setCopyResult('Буфер недоступен. Выделите и скопируйте текст вручную');
      setCopyText(value);
    }
  }

  const pointerMoved = useEffectEvent(event => {
    if (!active || opened || event.pointerType === 'touch') return;
    mark(findTarget(event.target, phone.current)?.element ?? null);
  });

  const pointerDown = useEffectEvent(event => {
    if (!active || opened || !isProductTarget(event.target, phone.current)) return;
    // Keep touch scrolling while preventing product handlers such as map dragging.
    event.stopPropagation();
    if (event.target.closest('input, textarea, select')) event.preventDefault();
  });

  const clicked = useEffectEvent(event => {
    if (!active || opened || !isProductTarget(event.target, phone.current)) return;
    event.preventDefault();
    event.stopPropagation();
    const target = findTarget(event.target, phone.current);
    if (target) {
      mark(target.element);
      choose(target);
    }
  });

  const keyPressed = useEffectEvent(event => {
    if (event.key === 'Control') {
      if (!event.repeat) controlPressed.current = !opened && !event.metaKey && !event.altKey && !event.shiftKey;
      return;
    }
    controlPressed.current = false;
    if (event.key === 'Escape' && (active || opened)) {
      event.preventDefault();
      event.stopPropagation();
      mark(null);
      setActive(false);
      setPanel(null);
      setAnnouncement('Режим аннотаций выключен');
      if (dialog.current.open) dialog.current.close();
      toggle.current?.focus();
      return;
    }
    const typing = event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable="true"]');
    if (!active || opened || !isProductTarget(event.target, phone.current)) return;
    if (!['Enter', ' '].includes(event.key) && (!typing || ['Tab', 'Shift'].includes(event.key))) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.repeat || !['Enter', ' '].includes(event.key)) return;
    const target = findTarget(event.target, phone.current);
    if (target) {
      mark(target.element);
      choose(target);
    }
  });

  const keyReleased = useEffectEvent(event => {
    if (event.key !== 'Control') return;
    const toggleMode = controlPressed.current && !opened;
    controlPressed.current = false;
    if (toggleMode) switchMode();
  });

  const focused = useEffectEvent(event => {
    if (active && !opened) mark(findTarget(event.target, phone.current)?.element ?? null);
  });

  useEffect(() => {
    const handleReceipt = event => {
      const receipt = readReceipt(event.detail);
      // The sender can acknowledge in its capture listener before React handles the same click.
      if (receipt) window.setTimeout(() => receive(receipt), 0);
    };
    const handleStorage = event => {
      if (isAnnotationStorageEvent(event)) {
        setStore(readAnnotations());
        setCopyText('');
        setCopyResult('');
      }
    };
    const events = [
      ['pointermove', pointerMoved], ['pointerdown', pointerDown], ['click', clicked],
      ['keydown', keyPressed], ['keyup', keyReleased], ['focusin', focused],
    ];
    for (const [event, handler] of events) document.addEventListener(event, handler, true);
    document.addEventListener('blink-vip-annotations-delivery', handleReceipt);
    window.addEventListener('storage', handleStorage);
    return () => {
      for (const [event, handler] of events) document.removeEventListener(event, handler, true);
      document.removeEventListener('blink-vip-annotations-delivery', handleReceipt);
      window.removeEventListener('storage', handleStorage);
      window.clearTimeout(receiptTimer.current);
      mark(null);
    };
  }, []);

  useLayoutEffect(() => {
    if (opened && !dialog.current.open) dialog.current.showModal();
    if (!opened && dialog.current.open) dialog.current.close();
    if (panel?.kind === 'editor') editor.current.focus();
    if (panel?.kind === 'list') (selectedEdit.current ?? heading.current).focus();
  }, [opened, panel?.kind]);

  useLayoutEffect(() => {
    if (copyText) {
      manualCopy.current.focus();
      manualCopy.current.select();
    }
  }, [copyText]);

  return <AnnotationMode value={active}><div className={screen === 'map' ? 'review review--map' : 'review'} data-review-ui>
    <button type="button" className="review-toggle" ref={toggle} aria-pressed={active} onClick={switchMode}>
      Аннотации
    </button>
    {(active || store.rows.length > 0 || notice) && <button type="button" className="review-list-toggle" aria-haspopup="dialog" onClick={() => openList()}>
      Замечания <span>{store.rows.length}</span>
    </button>}
    <div className="sr-only" role="status">{announcement}</div>
    <dialog className={panel?.kind === 'list' ? 'review-dialog review-dialog--list' : 'review-dialog'} ref={dialog} aria-labelledby="review-heading"
      onCancel={event => {event.preventDefault(); setPanel(null); mark(null);}}>
      {panel?.kind === 'editor' && <>
        <header className="review-heading">
          <div>
            <h2 id="review-heading">{panel.editing ? 'Изменить замечание' : 'Новое замечание'}</h2>
            <p>{panel.note.screen} / {panel.note.element}</p>
            {panel.note.state && <p>{panel.note.state}</p>}
          </div>
          <button type="button" className="review-close" aria-label="Закрыть замечание"
            onClick={() => {mark(null); if (panel.editing) openList(panel.note.id); else setPanel(null);}}>×</button>
        </header>
        <form className="review-form" onSubmit={save}>
          <label htmlFor="review-note">Текст замечания</label>
          <textarea id="review-note" ref={editor} value={text} rows={4}
            onChange={event => {setText(event.target.value); setFormError('');}} />
          {formError && <p className="review-feedback" role="alert">{formError}</p>}
          <button className="review-primary" type="submit">Сохранить</button>
        </form>
      </>}
      {panel?.kind === 'list' && <>
        <header className="review-heading">
          <h2 id="review-heading" ref={heading} tabIndex={-1}>Замечания</h2>
          <button type="button" className="review-close" aria-label="Закрыть список" onClick={() => setPanel(null)}>×</button>
        </header>
        <div className="review-list-body">
          {store.rows.length > 0 ? <ul className="review-rows">
            {store.rows.map(row => <li key={row.id}>
              <p className="review-meta">{row.screen} / {row.element}</p>
              {row.state && <p className="review-state">{row.state}</p>}
              <p className="review-text">{row.text}</p>
              <div className="review-row-actions">
                <button type="button" ref={panel.returnTo === row.id ? selectedEdit : null} onClick={() => edit(row)}>Изменить</button>
                <button type="button" onClick={() => remove(row.id)}>Удалить</button>
              </div>
            </li>)}
          </ul> : <p className="review-empty">Пока нет замечаний</p>}
        </div>
        <footer className="review-footer">
          {store.packet && <>
            <button type="button" className="review-primary" data-blink-vip-annotation-submit
              data-blink-vip-annotation-payload={JSON.stringify(store.packet)} onClick={submit}>
              Передать замечания
            </button>
            <button type="button" className="review-copy" onClick={copy}>Скопировать замечания</button>
          </>}
          <p className="review-feedback" role="status">{notice}</p>
          <p className="review-feedback" role="status">{copyResult}</p>
          {copyText && <textarea ref={manualCopy} aria-label="Текст для копирования" readOnly rows={4} value={copyText} />}
        </footer>
      </>}
    </dialog>
  </div>
  {children}</AnnotationMode>;
}
