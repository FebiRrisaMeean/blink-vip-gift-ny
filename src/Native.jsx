import React, {useEffect, useRef, useState} from 'react';
import {friends, friendPresence} from './model.mjs';

export const giftStyles = {
  fuchsia: 'Фуксия и золото',
  crystal: 'Ледяной кристалл',
  lime: 'Лайм и изумруд',
};

const tabs = [
  ['map', 'карта', '2b6a7.svg'],
  ['friends', 'друзья', '5f2ba.svg'],
  ['chats', 'чаты', 'abe54.svg'],
  ['market', 'маркет', 'c0ac6.svg'],
  ['profile', 'ты', null],
];

export function Cross({className = ''}) {
  return <span className={'cross ' + className} aria-hidden />;
}

export function StatusBar({platform, branded = true}) {
  return <div className={'native-status native-status--' + platform} aria-hidden>
    <span>4:20</span>
    {branded && platform === 'ios' && <span className="native-logo"><img src="./assets/f548a.svg" alt="" /></span>}
    <img className="status-indicators" src="./assets/2f068.svg" alt="" />
  </div>;
}

export function HomeIndicator() {
  return <div className="native-home" aria-hidden />;
}

export function WebView({platform, close, children}) {
  return <div className={'webview webview--' + platform}>
    <StatusBar platform={platform} branded={false} />
    <div className="webview-page">{children}</div>
    <button type="button" className="webview-close" aria-label="Закрыть WebView" onClick={close}>
      <img src="./assets/webview-close.svg" width="16" height="16" alt="" />
    </button>
    <HomeIndicator />
  </div>;
}

export function TabBar({current, unread, onMap, onChats}) {
  const actions = {map: onMap, chats: onChats};
  return <nav className="tab-bar" aria-label="Основные разделы">
    {tabs.map(([key, label, icon]) => {
      const active = key === current;
      const classes = 'tab-item' + (active ? ' selected' : '');
      const badge = key === 'chats' && unread > 0;
      const content = <><span className={'tab-icon' + (key === 'map' ? ' pin-icon' : '')}>
        {icon ? <img src={'./assets/' + icon} alt="" /> : <span className="map-me" aria-hidden>Т</span>}
        {badge && <span className="tab-unread" aria-hidden />}
      </span><span>{label}</span></>;
      return actions[key] ? <button className={classes} type="button" key={key} onClick={actions[key]}
        aria-current={active ? 'page' : undefined} aria-label={badge ? 'чаты, есть непрочитанные' : label}>{content}</button>
        : <span className={classes} key={key}>{content}</span>;
    })}
  </nav>;
}

export function Avatar({friend, className = ''}) {
  return <span className={`avatar tone-${friend.tone} ${className}`} aria-hidden>{friend.initials}</span>;
}

function BlinkAvatar() {
  return <img className="blink-avatar" src="./assets/blink-service.webp" width="46" height="46" alt="" />;
}

function Search({query, setQuery, placeholder}) {
  return <label className="native-search">
    <span className="search-icon" aria-hidden />
    <input type="search" placeholder={placeholder} aria-label={placeholder} value={query}
      onChange={event => setQuery(event.target.value)} />
    {query && <button type="button" className="clear" onClick={() => setQuery('')} aria-label="Очистить поиск"><Cross /></button>}
  </label>;
}

function queryText(value) {
  return value.trim().toLocaleLowerCase('ru').replace(/^@/, '');
}

export function FriendPicker({platform, status, ready, close, choose}) {
  const [query, setQuery] = useState('');
  const search = queryText(query);
  const empty = status === 'empty';
  const loading = status === 'loading';
  const error = status === 'error';
  const results = empty ? [] : friends.filter(friend =>
    (friend.name + ' ' + friend.username).toLocaleLowerCase('ru').includes(search));
  const best = search || empty ? [] : friends.slice(0, 4);

  function section(label, people) {
    return <section className="picker-group">
      <h2>{label} <span>{people.length}</span></h2>
      {people.map(friend => <button className="picker-row" key={friend.id} type="button" onClick={() => choose(friend.id)}>
        <Avatar friend={friend} /><span className="picker-row-copy"><strong>{friend.name}</strong>
          <small className={friendPresence(friend.id) === 'в сети' ? 'is-online' : ''}>{friendPresence(friend.id)}</small>
        </span>
      </button>)}
    </section>;
  }

  return <div className={'native-screen native-picker native-picker--' + platform}>
    <StatusBar platform={platform} />
    <div className="picker-sheet">
      {platform === 'ios' && <span className="sheet-handle" aria-hidden />}
      <header className="picker-header"><h1>кому подаришь?</h1></header>
      <main className="friends-list" aria-label="Друзья" aria-busy={loading || undefined}>
        {loading ? <div className="picker-skeleton" role="status" aria-label="Список друзей загружается">
          {Array.from({length: 9}, (_, index) => <div key={index} aria-hidden><span /><i /><i /></div>)}
        </div> : error ? <div className="picker-empty" role="status"><span aria-hidden>!</span>
          <strong>упс!</strong><p>Не получилось загрузить друзей</p>
        </div> : <>
          {best.length > 0 && section('лучшие друзья', best)}
          {results.length > 0 ? section(best.length ? 'все друзья' : 'друзья', results) :
            <div className="picker-empty" role="status"><span aria-hidden>✦</span>
              <strong>{empty ? 'нет друзей' : 'упс!'}</strong>
              <p>{empty ? 'добавь друзей, чтобы отправить подарок' : 'Никого не нашли. Проверь имя или ник'}</p>
            </div>}
        </>}
      </main>
      <footer className="picker-footer">
        {error ? <button className="picker-retry" type="button" onClick={ready}>Повторить</button>
          : (platform !== 'android' || !empty) && <Search query={query} setQuery={setQuery} placeholder="поиск" />}
        <button className="native-square" type="button" onClick={close} aria-label="Закрыть выбор друга"><Cross /></button>
      </footer>
    </div>
    <HomeIndicator />
  </div>;
}

const chatContext = [
  ['sonya', 'спасибо!', 'вчера'],
  ['misha', 'скинул фото', 'вчера'],
  ['lera', 'увидимся завтра', '18.12'],
  ['dasha', 'ответ на чекин', '17.12'],
  ['tim', 'ты: договорились', '16.12'],
  ['alina', 'голосовое сообщение', '15.12'],
  ['nik', 'отправил стикер', '14.12'],
  ['mar', 'ответ на сообщение', '13.12'],
];

export function ChatList({platform, latest, unread, onMap, openChat}) {
  const [query, setQuery] = useState('');
  const search = queryText(query);
  const blinkMatches = !search || ['blink', 'блинк', 'твой blink', 'подарок'].some(value => value.includes(search));
  const rows = chatContext.filter(([id, preview]) => {
    const friend = friends.find(candidate => candidate.id === id);
    return (friend.name + ' ' + friend.username + ' ' + preview).toLocaleLowerCase('ru').includes(search);
  });
  const preview = latest ? latest.status === 'refunded' ? 'Подарок недоступен' : 'Тебе подарили Blink VIP' : 'Сообщения от Blink';
  return <div className="native-screen native-chats">
    <StatusBar platform={platform} />
    <header className="chats-header"><h1>чаты</h1><span className="compose-glyph" aria-hidden /></header>
    <div className="chat-filter"><span aria-hidden>▰</span> все чаты {unread > 0 && <b>{unread}</b>}</div>
    <main className="native-chat-list" aria-label="Список чатов">
      {blinkMatches && <button className="chat-list-row" type="button" onClick={openChat}>
        <BlinkAvatar /><span className="chat-row-copy"><strong>твой blink <img className="chat-verified" src="./assets/blink-service-badge.svg" alt="Проверенный чат" /></strong>
          <small>{preview}</small></span>
        {latest && <span className="chat-row-end"><time>09:30</time>
          {unread > 0 && <b aria-label={`Непрочитанных сообщений: ${unread}`}>{unread}</b>}
        </span>}
      </button>}
      {rows.map(([id, detail, time]) => {
        const friend = friends.find(candidate => candidate.id === id);
        return <div className="chat-list-row" key={id}><Avatar friend={friend} />
          <span className="chat-row-copy"><strong>{friend.name}</strong><small>{detail} · {time}</small></span>
        </div>;
      })}
      {!blinkMatches && !rows.length && <p className="empty">Ничего не нашли</p>}
    </main>
    <footer className="chats-footer"><Search query={query} setQuery={setQuery} placeholder="поиск по чатам" /></footer>
    <TabBar current="chats" unread={unread} onMap={onMap} />
    <HomeIndicator />
  </div>;
}

export function SystemChat({platform, orders, selectedId, close, link}) {
  const history = useRef(null);
  useEffect(() => {
    const target = history.current.querySelector('[data-selected="true"]');
    if (target) target.scrollIntoView({block: 'nearest'});
    else history.current.scrollTop = history.current.scrollHeight;
  }, [selectedId]);

  return <div className="native-screen native-dialog">
    <StatusBar platform={platform} />
    <header className="dialog-header">
      <BlinkAvatar />
      <h1>твой blink <img className="chat-verified" src="./assets/blink-service-badge.svg" alt="Проверенный чат" /></h1>
      <img className="chat-settings" src="./assets/chat-settings.svg" width="24" height="24" alt="" />
      <button type="button" className="native-square" onClick={close} aria-label="Закрыть диалог"><Cross /></button>
    </header>
    <main className="dialog-history" ref={history} aria-label="История чата">
      <div className="dialog-messages">
        <time dateTime="2026-12-20">20 декабря</time>
        <article className="chat-bubble"><p>Привет! Здесь появляются важные сообщения от Blink</p><time>09:00</time></article>
        {orders.map(order => <article className="chat-gift" key={order.id} data-selected={order.id === selectedId}>
          <div className="chat-bubble">
            {order.status === 'refunded' ? <h2>Подарок недоступен</h2> : <>
              <h2>Тебе подарили Blink VIP</h2>
              <p>Подарок действует {order.days} дней после активации</p>
            </>}
            <time>09:30</time>
          </div>
          {order.status !== 'refunded' && <a className="message-button" href={link(order.id)}>
            Открыть подарок <span aria-hidden>↗</span>
          </a>}
        </article>)}
      </div>
    </main>
    <HomeIndicator />
  </div>;
}
