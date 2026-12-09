import React, {useEffect, useRef, useState} from 'react';
import {findFriend, friends, friendPresence, isOnline} from './model.mjs';

export const giftStyles = {
  fuchsia: 'Фуксия и золото',
  crystal: 'Ледяной кристалл',
  lime: 'Лайм и изумруд',
};

const tabs = [
  ['map', 'карта', '2b6a7.svg'],
  ['friends', 'друзья', '5f2ba.svg'],
  ['chats', 'чаты', 'glyph_message_24-ios.png'],
  ['market', 'маркет', 'c0ac6.svg'],
  ['profile', 'ты', null],
];

export function Cross({className = ''}) {
  return <span className={'cross ' + className} aria-hidden />;
}

const nativeGlyphs = {
  ios: {
    webClose: 'glyph_close_16-ios.png',
    close: 'glyph_close_20-ios.png',
    search: 'glyph_search_20-ios.png',
    back: 'glyph_arrow_left_20-ios.png',
    compose: 'glyph_create_chat_24-ios.png',
  },
  android: {
    webClose: 'ic_close_20.svg',
    close: 'ic_close_20.svg',
    search: 'ic_search_20.svg',
    back: 'ic_back_20.svg',
    compose: 'ic_edit_24.svg',
  },
};

function Glyph({platform, name, size = 20, className = ''}) {
  return <span className={'native-glyph ' + className} aria-hidden style={{
    '--glyph': `url("./assets/${nativeGlyphs[platform][name]}")`,
    '--glyph-size': size + 'px',
  }} />;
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

export function WebView({platform, close, back, children, className = '', branded = false, status = true}) {
  return <div className={`webview webview--${platform} ${className}`}>
    {status && <StatusBar platform={platform} branded={branded} />}
    <div className="webview-page">{children}</div>
    {back && <button type="button" className="webview-control webview-back" aria-label="Назад" onClick={back}>
      <span className="webview-chevron" aria-hidden />
    </button>}
    <button type="button" className="webview-control webview-close" aria-label="Закрыть WebView" onClick={close}>
      <Glyph platform={platform} name="webClose" size={16} />
    </button>
    <HomeIndicator />
  </div>;
}

export function TabBar({current, platform, unread, onMap, onChats}) {
  const actions = {map: onMap, chats: onChats};
  const androidIcons = {map: 'ic_location_28.svg', friends: 'ic_friends_28.svg', chats: 'ic_message_24.svg', market: 'ic_market_24.svg'};
  return <nav className="tab-bar" aria-label="Основные разделы">
    {tabs.map(([key, label, icon]) => {
      const active = key === current;
      const classes = 'tab-item' + (active ? ' selected' : '');
      const badge = key === 'chats' && unread > 0;
      const glyph = platform === 'android' ? androidIcons[key] : icon;
      const iconClass = key === 'profile' ? ' avatar-icon' : key === 'map' && platform === 'ios' ? ' pin-icon' : '';
      const content = <><span className={'tab-icon' + iconClass}>
        <img src={glyph ? './assets/' + glyph : './assets/avatars/self.jpg'} width="24" height="24" alt="" />
        {badge && <span className="tab-unread" aria-hidden>{unread > 99 ? '99+' : unread}</span>}
      </span><span>{label}</span></>;
      return actions[key] ? <button className={classes} type="button" key={key} onClick={actions[key]}
        aria-current={active ? 'page' : undefined} aria-label={badge ? 'чаты, есть непрочитанные' : label}>{content}</button>
        : <span className={classes} key={key} aria-current={active ? 'page' : undefined} data-review-label={label}>{content}</span>;
    })}
  </nav>;
}

export function Avatar({friend, className = ''}) {
  return <span className={`avatar tone-${friend.tone} ${className}`} aria-hidden>
    <img src={`./assets/avatars/${friend.id}.jpg`} width="46" height="46" alt="" />
  </span>;
}

export function VipStar({className = '', decorative = false, animated = false}) {
  const classes = `vip-star ${className}`;
  const still = './assets/vip-star.png';
  const alt = decorative ? '' : 'Blink VIP';
  if (animated) return <picture className={classes}>
    <source media="(prefers-reduced-motion: no-preference)" srcSet="./assets/vip-star-animated.png" />
    <img src={still} width="36" height="36" alt={alt} />
  </picture>;
  return <img className={classes} src={still} width="18" height="18" alt={alt} />;
}

function FriendName({friend, vip}) {
  return <strong className="friend-name"><span>{friend.name}</span>{vip && <VipStar />}</strong>;
}

function FriendAvatar({friend}) {
  return <span className="friend-avatar" data-online={isOnline(friend.id) || undefined}>
    <Avatar friend={friend} />
  </span>;
}

function BlinkAvatar() {
  return <span className="blink-avatar"><img src="./assets/blink-service.webp" width="46" height="46" alt="" /></span>;
}

function Search({platform, query, setQuery, placeholder}) {
  return <div className="native-search" role="search">
    <Glyph platform={platform} name="search" className="search-glyph" />
    <input type="search" placeholder={placeholder} aria-label={placeholder} value={query}
      onChange={event => setQuery(event.target.value)} />
    {query && <button type="button" className="clear" onClick={() => setQuery('')} aria-label="Очистить поиск">
      <Glyph platform={platform} name="close" size={16} />
    </button>}
  </div>;
}

function queryText(value) {
  return value.trim().toLocaleLowerCase('ru').replace(/^@/, '');
}

function PickerSkeleton() {
  return <div className="picker-skeleton" role="status" aria-label="Список друзей загружается">
    {[4, 4].map((count, index) => <section className="picker-group" key={index} aria-hidden>
      <div className="picker-skeleton-title" />
      {Array.from({length: count}, (_, row) => <div className="picker-skeleton-row" key={row}><span /><i /><i /></div>)}
    </section>)}
  </div>;
}

function PickerEmpty({platform, error}) {
  const star = platform === 'ios' ? 'image_sad_star_40-ios.png' : 'img-star-sad-android.webp';
  return <div className={error ? 'picker-empty picker-empty--error' : 'picker-empty'} role="status">
    {!error && <img src={'./assets/' + star} width="40" height="40" alt="" />}
    <strong>{error ? 'упс!' : 'ни души!'}</strong>
    <p>{error ? 'не получилось загрузить список друзей' : 'не нашли ни одного друга'}</p>
  </div>;
}

export function FriendPicker({platform, theme, status, ready, close, choose, vipIds}) {
  const [query, setQuery] = useState('');
  const search = queryText(query);
  const empty = status === 'empty';
  const loading = status === 'loading';
  const error = status === 'error';
  const results = empty ? [] : friends.filter(friend =>
    (friend.name + ' ' + friend.username).toLocaleLowerCase('ru').includes(search));
  const best = search || empty ? [] : friends.slice(0, 4);
  const reviewState = {empty: 'Пустой список', loading: 'Загрузка', error: 'Ошибка загрузки'}[status]
    ?? (search && results.length === 0 ? 'Пустая выдача поиска' : 'Список друзей');
  const showSearch = !empty && !error && (!loading || platform === 'android');
  useEffect(() => {
    function escape(event) {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      if (query) setQuery('');
      else close();
    }
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [query, close]);

  function section(label, people, top = false) {
    return <section className={top ? 'picker-group picker-group--top' : 'picker-group'}>
      <h2><strong>{label}</strong>{(!top || platform === 'ios') && <span>{people.length}</span>}</h2>
      {people.map(friend => <button className="picker-row" key={friend.id} type="button" data-review-label={friend.name} onClick={() => choose(friend.id)}>
        <FriendAvatar friend={friend} /><span className="picker-row-copy"><FriendName friend={friend} vip={vipIds.includes(friend.id)} />
          <small className={isOnline(friend.id) ? 'is-online' : ''}>{friendPresence(friend.id)}</small>
        </span>
      </button>)}
    </section>;
  }

  return <WebView platform={platform} close={close} className={'gift-webview gift-theme--' + theme}>
    <div className={'native-screen web-picker native-picker--' + platform} data-review-state={reviewState}>
    <div className="picker-sheet">
      {platform === 'ios' && <button className="sheet-handle" type="button" onClick={close}
        aria-label="Свернуть шторку выбора друга" />}
      <header className="picker-header"><h1>кому подаришь?</h1></header>
      <main className="friends-list" aria-label="Друзья" aria-busy={loading || undefined}>
        {loading ? <PickerSkeleton /> : error ? <PickerEmpty platform={platform} error /> : <>
          {best.length > 0 && section('лучшие друзья', best, true)}
          {results.length > 0 ? section('все друзья', results) : <PickerEmpty platform={platform} />}
        </>}
      </main>
      {error && <footer className="picker-footer picker-footer--error">
        <button className="picker-retry" type="button" onClick={ready}>повторить</button>
      </footer>}
      {showSearch && <footer className="picker-footer">
        <Search platform={platform} query={query} setQuery={setQuery} placeholder="поиск" />
      </footer>}
    </div>
    </div>
  </WebView>;
}

const chatContext = [
  ['sonya', 'спасибо!', 'вчера', 2],
  ['misha', 'скинул фото', 'вчера', 3, true],
  ['lera', 'увидимся завтра', '18.12', 1],
  ['dasha', 'ответ на чекин', '17.12'],
  ['tim', 'ты: договорились', '16.12'],
  ['alina', 'голосовое сообщение', '15.12'],
  ['nik', 'отправил стикер', '14.12'],
  ['mar', 'ответ на сообщение', '13.12'],
];

export function ChatList({platform, latest, unread, onMap, openChat, vipIds, birthdayVisible, dismissBirthday}) {
  const [query, setQuery] = useState('');
  const search = queryText(query);
  const blinkMatches = !search || ['blink', 'блинк', 'подарок'].some(value => value.includes(search));
  const rows = chatContext.filter(([id, preview]) => {
    const friend = friends.find(candidate => candidate.id === id);
    return (friend.name + ' ' + friend.username + ' ' + preview).toLocaleLowerCase('ru').includes(search);
  });
  const preview = latest?.status === 'refunded' ? 'подарок недоступен'
    : latest?.status === 'activated' ? 'подарок активирован' : latest ? 'тебе подарили Blink VIP' : 'сообщения от блинка';
  return <div className={`native-screen native-chats native-chats--${platform}`}>
    <StatusBar platform={platform} />
    <header className="chats-header"><h1>чаты</h1><Glyph platform={platform} name="compose" size={24} /></header>
    <main className="native-chat-list" aria-label="Список чатов">
      {birthdayVisible && !search && <div className="chat-birthday" data-review-label="Баннер дня рождения">
        <Avatar friend={findFriend('sonya')} />
        <div><strong>у сони день рождения!</strong><span>сегодня</span></div>
        <button type="button" onClick={dismissBirthday} aria-label="Скрыть баннер дня рождения">
          <Glyph platform={platform} name="close" size={16} />
        </button>
      </div>}
      {blinkMatches && <button className={`chat-list-row chat-list-row--blink${unread > 0 ? ' chat-list-row--unread' : ''}`}
        type="button" data-review-label="блинк" onClick={openChat}>
        <BlinkAvatar /><span className="chat-row-copy"><strong>блинк <img className="chat-verified" src="./assets/blink-service-badge.svg" alt="Проверенный чат" /></strong>
          <small className="chat-row-preview"><span>{preview}</span>
            {latest && <time dateTime="09:30"> · 09:30</time>}
          </small></span>
        {unread > 0 && <b className="chat-row-unread" aria-label={`Непрочитанных сообщений: ${unread}`}>
          {unread > 99 ? '99+' : unread}
        </b>}
      </button>}
      {rows.map(([id, detail, time, count, muted]) => {
        const friend = findFriend(id);
        return <div className="chat-list-row" key={id} data-review-label={friend.name}><FriendAvatar friend={friend} />
          <span className="chat-row-copy"><FriendName friend={friend} vip={vipIds.includes(id)} /><small>{detail} · {time}</small></span>
          {count && <b className={`chat-row-unread${muted ? ' chat-row-unread--muted' : ''}`}
            aria-label={`${muted ? 'Без звука. ' : ''}Непрочитанных сообщений: ${count}`}>{count}</b>}
        </div>;
      })}
      {!blinkMatches && !rows.length && <p className="empty">ничего не нашли</p>}
    </main>
    <footer className="chats-footer"><Search platform={platform} query={query} setQuery={setQuery} placeholder="поиск по чатам" /></footer>
    <TabBar current="chats" platform={platform} unread={unread} onMap={onMap} />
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

  return <div className={`native-screen native-dialog native-dialog--${platform}`}>
    <StatusBar platform={platform} />
    <header className="dialog-header">
      <button type="button" className="native-square dialog-back" onClick={close} aria-label="Назад к чатам">
        <Glyph platform={platform} name="back" />
      </button>
      <div className="dialog-identity">
        <BlinkAvatar />
        <h1>блинк <img className="chat-verified" src="./assets/blink-service-badge.svg" alt="Проверенный чат" /></h1>
      </div>
    </header>
    <main className="dialog-history" ref={history} aria-label="История чата">
      <div className="dialog-messages">
        <time dateTime="2026-12-20">20 декабря</time>
        <article className="chat-bubble"><p>привет! здесь появляются важные сообщения от блинка</p><time>09:00</time></article>
        {orders.map(order => <article className="chat-gift" key={order.id} data-selected={order.id === selectedId}>
          <div className="chat-bubble">
            {order.status === 'refunded' ? <h2>подарок недоступен</h2> : <>
              <h2>тебе подарили Blink VIP</h2>
              <p>{order.status === 'activated' ? 'подарок активирован' : `подарок действует ${order.days} дней после активации`}</p>
            </>}
            <time>09:30</time>
          </div>
          {order.status !== 'refunded' && <a className="message-button" href={link(order.id)}>
            открыть подарок <span aria-hidden>↗</span>
          </a>}
        </article>)}
      </div>
    </main>
    <HomeIndicator />
  </div>;
}
