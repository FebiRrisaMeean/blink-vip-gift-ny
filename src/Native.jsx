import React, {useEffect, useId, useLayoutEffect, useRef, useState} from 'react';
import {findFriend, friends, friendPresence, giftSender, isOnline} from './model.mjs';
import {VipAvatarSparkles, VipNickname} from './VipRow.jsx';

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

export function DynamicIsland() {
  return <span className="native-logo" data-review-label="Blink" aria-hidden="true">
    <img src="./assets/f548a.svg" alt="" />
  </span>;
}

export function StatusBar({platform}) {
  return <div className={'native-status native-status--' + platform} aria-hidden>
    <span>4:20</span>
    <img className="status-indicators" src="./assets/2f068.svg" alt="" />
  </div>;
}

export function HomeIndicator() {
  return <div className="native-home" aria-hidden />;
}

export function VipBackgroundEffects() {
  return <div className="whats-new-effects" aria-hidden="true">
    <span className="whats-new-light" />
    <span className="whats-new-stars whats-new-stars--distant" />
    <span className="whats-new-stars whats-new-stars--near" />
    <span className="whats-new-stars whats-new-stars--bright" />
  </div>;
}

export function WebView({platform, close, back, children, className = '', status = true, overlay}) {
  return <div className={`webview webview--${platform} ${className}`}>
    {status && <StatusBar platform={platform} />}
    <div className="webview-page" inert={Boolean(overlay)}>{children}</div>
    {back && <button type="button" className="webview-control webview-back" aria-label="Назад" onClick={back}>
      <span className="webview-chevron" aria-hidden />
    </button>}
    <button type="button" className="webview-control webview-close" aria-label="Закрыть WebView" inert={Boolean(overlay)} onClick={close}>
      <Glyph platform={platform} name="webClose" size={16} />
    </button>
    <HomeIndicator />
    {overlay}
  </div>;
}

export function GiftFooterBack({onClick}) {
  return <button type="button" className="gift-footer-back" aria-label="Назад" onClick={onClick}>
    <span className="webview-chevron" aria-hidden />
  </button>;
}

function updateScrollFade(scroller, fadeBottom) {
  const scrollRange = scroller.scrollHeight - scroller.clientHeight;
  const maxFade = Math.min(20, scroller.clientHeight / 2);
  const fadeDistance = Math.min(scrollRange, maxFade);
  const offset = Math.min(Math.max(scroller.scrollTop, 0), scrollRange);
  const remaining = fadeBottom ? scrollRange - offset : 0;
  if (fadeDistance <= 0 || (offset === 0 && remaining === 0)) {
    scroller.style.removeProperty('--scroll-area-mask');
    return;
  }
  const top = maxFade * Math.min(offset / fadeDistance, 1);
  const bottom = maxFade * Math.min(remaining / fadeDistance, 1);
  scroller.style.setProperty('--scroll-area-mask',
    `linear-gradient(transparent, #000 ${top}px, #000 calc(100% - ${bottom}px), transparent)`);
}

export function ScrollArea({className, fadeBottom = false, ...props}) {
  return <main {...props} className={`scroll-area ${className}`}
    onScroll={event => updateScrollFade(event.currentTarget, fadeBottom)} />;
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

function FriendName({friend, vip, platform, outlinedVip = platform === 'ios'}) {
  const hasVipNickname = vip && outlinedVip;
  const hasNativeBadge = vip && platform === 'ios';
  return <strong className="friend-name" data-vip={vip || undefined} data-native-vip={hasVipNickname || undefined}>
    {hasVipNickname ? <VipNickname name={friend.name} /> : <span>{friend.name}</span>}
    {hasNativeBadge ? <span className="vip-row-badge"><VipStar animated /></span> : vip && <VipStar animated />}
  </strong>;
}

const particleAngles = [9, 22, 43, 61, 89, 107, 123, 149, 173, 187, 201, 219, 231, 247, 263, 276, 289, 313, 329, 349];

export function VipParticles() {
  return <span className="vip-particles" aria-hidden="true">
    {particleAngles.map((angle, index) => {
      const radians = angle * Math.PI / 180;
      const radius = 46 + (index * 7 % 17);
      const travel = 3 + index % 7;
      return <i key={angle} data-glint={index % 5 === 0 || undefined} style={{
        '--particle-x': 50 + Math.cos(radians) * radius + '%',
        '--particle-y': 50 + Math.sin(radians) * radius + '%',
        '--particle-dx': Math.cos(radians) * travel + 'px',
        '--particle-dy': Math.sin(radians) * travel + 'px',
        '--particle-delay': -index * .31 + 's',
        '--particle-duration': 1.6 + index % 6 * .17 + 's',
        '--particle-size': (index % 5 === 0 ? 5 + index % 3 : 2 + index % 3 * .25) + 'px',
      }} />;
    })}
  </span>;
}

function FriendAvatar({friend, vip, platform}) {
  return <span className="friend-avatar" data-online={isOnline(friend.id) || undefined}>
    <Avatar friend={friend} />
    {vip && (platform === 'ios' ? <VipAvatarSparkles /> : <VipParticles />)}
  </span>;
}

export function GiftSender({order}) {
  const sender = giftSender(order);
  return <div className="gift-sender" data-anonymous={!sender || undefined}>
    {sender ? <><Avatar friend={sender} /><span>отправитель <strong>{sender.name.toLowerCase()}</strong></span></>
      : <span>анонимный подарок</span>}
  </div>;
}

export function GiftMessage({message}) {
  const text = useRef(null);
  const id = useId();
  const [expanded, setExpanded] = useState(false);
  const [overflow, setOverflow] = useState(false);
  useLayoutEffect(() => {
    const paragraph = text.current;
    const measure = () => setOverflow(paragraph.scrollHeight > 2 * parseFloat(getComputedStyle(paragraph).lineHeight) + 1);
    const observer = new ResizeObserver(measure);
    observer.observe(paragraph);
    measure();
    return () => observer.disconnect();
  }, [message]);
  return <div className="gift-letter">
    <p id={id} ref={text} data-expanded={expanded}>{message}</p>
    {overflow && <button type="button" aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded(value => !value)}>
      {expanded ? 'свернуть послание' : 'раскрыть послание'}
    </button>}
  </div>;
}

function BlinkAvatar() {
  return <img className="blink-avatar" src="./assets/blink-app-icon.jpg" width="46" height="46" alt="" />;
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

function PickerEmpty({error}) {
  return <div className="picker-empty" role="status">
    {!error && <img src="./assets/img-star-sad-android.webp" width="40" height="40" alt="" />}
    <strong>{error ? 'упс!' : 'ни души!'}</strong>
    <p>{error ? 'не получилось загрузить список друзей' : 'не нашли ни одного друга'}</p>
  </div>;
}

export function FriendPicker({platform, theme, status, ready, close, back, choose, vipIds}) {
  const [query, setQuery] = useState('');
  const list = useRef(null);
  const search = queryText(query);
  const empty = status === 'empty';
  const loading = status === 'loading';
  const error = status === 'error';
  const results = empty ? [] : friends.filter(friend =>
    (friend.name + ' ' + friend.username).toLocaleLowerCase('ru').includes(search));
  const best = search || empty ? [] : friends.slice(0, 4);
  const reviewState = {empty: 'Пустой список', loading: 'Загрузка', error: 'Ошибка загрузки'}[status]
    ?? (search && results.length === 0 ? 'Пустая выдача поиска' : 'Список друзей');
  useLayoutEffect(() => {
    const scroller = list.current;
    const update = () => updateScrollFade(scroller, true);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(scroller);
    for (const section of scroller.children) observer.observe(section);
    return () => observer.disconnect();
  }, [search, status]);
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
      <h2><strong>{label}</strong></h2>
      {people.map(friend => <button className="picker-row" key={friend.id} type="button" data-review-label={friend.name} onClick={() => choose(friend.id)}>
        <FriendAvatar friend={friend} vip={vipIds.includes(friend.id)} platform="android" />
        <span className="picker-row-copy"><FriendName friend={friend} vip={vipIds.includes(friend.id)} platform="android" outlinedVip />
          <small className={isOnline(friend.id) ? 'is-online' : ''}>{friendPresence(friend.id)}</small>
        </span>
      </button>)}
    </section>;
  }

  return <WebView platform={platform} close={close} className={'gift-webview gift-theme--' + theme}>
    <div className="native-screen web-picker" data-review-state={reviewState}>
      {theme === 'vip' && <VipBackgroundEffects />}
      <header className="picker-header">
        <h1>кому подаришь?</h1>
      </header>
      <ScrollArea ref={list} className="friends-list" fadeBottom aria-label="Друзья" aria-busy={loading || undefined}>
        {loading ? <PickerSkeleton /> : error ? <PickerEmpty error /> : <>
          {best.length > 0 && section('лучшие друзья', best, true)}
          {results.length > 0 ? section('все друзья', results) : <PickerEmpty />}
        </>}
      </ScrollArea>
      <footer className="picker-footer gift-footer-actions">
        <GiftFooterBack onClick={back} />
        {error ? <button className="picker-retry" type="button" onClick={ready}>повторить</button>
          : !empty && <Search platform="android" query={query} setQuery={setQuery} placeholder="поиск" />}
      </footer>
    </div>
  </WebView>;
}

const chatContext = [
  [102, 'sonya', 'спасибо!', 'вчера'],
  [101, 'misha', 'скинул фото', 'вчера', 3, true],
  [104, 'lera', 'увидимся завтра', '18.12', 1],
  [103, 'dasha', 'ответ на чекин', '17.12'],
  [105, 'tim', 'ты: договорились', '16.12'],
  [106, 'alina', 'голосовое сообщение', '15.12'],
  [107, 'nik', 'отправил стикер', '14.12'],
  [108, 'mar', 'ответ на сообщение', '13.12'],
];

function UnreadCounter({platform, count, chatId, muted}) {
  return <b className={`chat-row-unread${muted ? ' chat-row-unread--muted' : ''}`}
    data-tilt={platform === 'ios' ? (chatId % 2 === 0 ? 'left' : 'right') : undefined}
    aria-label={`${muted ? 'без звука. ' : ''}непрочитанных сообщений: ${count}`}>
    {count > 99 ? '99+' : count}
  </b>;
}

export function ChatList({platform, latest, unread, onMap, openChat, vipIds, birthdayVisible, dismissBirthday}) {
  const [query, setQuery] = useState('');
  const search = queryText(query);
  const blinkMatches = !search || ['blink', 'блинк', 'подарок'].some(value => value.includes(search));
  const rows = chatContext.filter(([, id, preview]) => {
    const friend = findFriend(id);
    return (friend.name + ' ' + friend.username + ' ' + preview).toLocaleLowerCase('ru').includes(search);
  });
  const preview = latest?.status === 'refunded' ? 'подарок недоступен'
    : latest?.status === 'activated' ? 'подарок активирован' : latest ? 'тебе подарили Blink VIP' : 'сообщения от блинка';
  return <div className={`native-screen native-chats native-chats--${platform}`}>
    <StatusBar platform={platform} />
    <header className="chats-header"><h1>чаты</h1><Glyph platform={platform} name="compose" size={24} /></header>
    <ScrollArea className="native-chat-list" aria-label="Список чатов">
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
        {unread > 0 && <UnreadCounter platform={platform} count={unread} chatId={100} />}
      </button>}
      {rows.map(([chatId, id, detail, time, count, muted]) => {
        const friend = findFriend(id);
        return <div className="chat-list-row" key={id} data-review-label={friend.name}>
          <FriendAvatar friend={friend} vip={vipIds.includes(id)} platform={platform} />
          <span className="chat-row-copy"><FriendName friend={friend} vip={vipIds.includes(id)} platform={platform} /><small>{detail} · {time}</small></span>
          {count && <UnreadCounter platform={platform} count={count} muted={muted} chatId={chatId} />}
        </div>;
      })}
      {!blinkMatches && !rows.length && <p className="empty">ничего не нашли</p>}
    </ScrollArea>
    <footer className="chats-footer"><Search platform={platform} query={query} setQuery={setQuery} placeholder="поиск по чатам" /></footer>
    <TabBar current="chats" platform={platform} unread={unread} onMap={onMap} />
    <HomeIndicator />
  </div>;
}

export function SystemChat({platform, orders, selectedId, giftChatDetails = true, close, link}) {
  const history = useRef(null);
  useEffect(() => {
    const target = history.current.querySelector('[data-selected="true"]');
    if (target) target.scrollIntoView({block: 'nearest'});
    else history.current.scrollTop = history.current.scrollHeight;
  }, [selectedId, giftChatDetails]);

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
    <ScrollArea className="dialog-history" ref={history} aria-label="История чата">
      <div className="dialog-messages">
        <time dateTime="2026-12-20">20 декабря</time>
        <article className="chat-bubble"><p>привет! здесь появляются важные сообщения от блинка</p><time>09:00</time></article>
        {orders.map(order => <article className="chat-gift" key={order.id} data-selected={order.id === selectedId}>
          <div className="chat-bubble">
            {order.status === 'refunded' ? <h2>подарок недоступен</h2> : <>
              <h2>тебе подарили Blink VIP</h2>
              <p>{order.status === 'activated' ? 'подарок активирован' : `подарок действует ${order.days} дней после активации`}</p>
            </>}
            {giftChatDetails && <>
              <GiftSender order={order} />
              {order.message && <GiftMessage message={order.message} />}
            </>}
            <time>09:30</time>
          </div>
          {order.status !== 'refunded' && <a className="message-button" href={link(order.id)}>
            <span className="message-button-arrow" aria-hidden="true" />
            <span className="message-button-label">открыть подарок</span>
          </a>}
        </article>)}
      </div>
    </ScrollArea>
    <HomeIndicator />
  </div>;
}
