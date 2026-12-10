import React, {useContext, useEffect, useRef, useState} from 'react';
import {AnnotationMode} from './Annotations.jsx';
import {GiftBenefitArt} from './GiftBenefitArt.jsx';
import {VipStar} from './Native.jsx';
import {useReducedMotion} from './useReducedMotion.js';
import {VipNicknameText} from './VipNicknameText.jsx';

const stars = [
  [16, 22, 22], [21, 72, 9], [78, 14, 15], [90, 55, 8], [10, 54, 10],
  [81, 67, 26], [28, 10, 8], [88, 29, 11], [30, 85, 9], [65, 91, 12], [8, 83, 12],
];

const dust = Array.from({length: 38}, (_, index) => {
  const angle = index * 2.39996;
  const distance = 66 + (index * 17) % 89;
  return {
    '--x': Math.cos(angle) * distance + 'px',
    '--y': Math.sin(angle) * distance * 0.7 + 'px',
    '--size': 2 + index % 4 + 'px',
    '--duration': 2.5 + index % 9 / 4 + 's',
    '--delay': -index * .237 + 's',
  };
});

export const giftNotes = {
  term: ['от 1 до 12 месяцев подписки', 'друг сам выберет, когда открыть подарок'],
  repeat: ['можно подарить несколько раз', 'каждый подарок добавляет свой срок'],
  extend: ['можно подарить другу с Blink VIP', 'подарок продлит подписку после активации'],
};

const benefits = [
  {id: 'guests', title: 'смотри гостей', body: 'узнавай, кто\u00a0заглядывал в\u00a0профиль или\u00a0тапал по\u00a0пину на\u00a0карте\u00a0👀'},
  {id: 'nickname', title: 'выделяйся', body: 'с блестящим именем и\u00a0значком тебя\u00a0будет\u00a0видно\u00a0издалека', copyTop: true},
  {id: 'font', title: 'пиши со стилем', body: 'эксклюзивный шрифт сообщений'},
  {id: 'stickers', title: 'забирай лимитки', body: 'уникальные товары маркета каждый\u00a0месяц без\u00a0доплаты', copyTop: true},
  {id: 'seasonal', title: 'сезонная карта', body: 'меняет оформление каждый сезон'},
];
const cycle = 3000;

const revealDuration = 1520;

const vipTitleLines = ['подари', 'Blink VIP'];

export function GiftVipTitle({lines = vipTitleLines}) {
  const reduced = useReducedMotion();
  return <h1 className="landing-vip-title" data-review-label={lines.join(' ')}>
    {lines.map(line => <span key={line} className="landing-vip-title-line">
      {line}
      <VipNicknameText x="50%" y="50%" animate={!reduced}>{line}</VipNicknameText>
    </span>)}
  </h1>;
}

export function GiftReveal({seen, visit, variant, ready = true, children}) {
  const [opening, setOpening] = useState(() =>
    !seen?.has(visit) && !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    if (!opening) return;
    const timer = window.setTimeout(() => {
      seen?.add(visit);
      setOpening(false);
    }, revealDuration);
    return () => window.clearTimeout(timer);
  }, [opening, seen, visit]);
  if (!opening && ready) return children;
  return <div className={'gift-reveal' + (opening ? '' : ' gift-reveal--waiting')}
    role="status" aria-label={opening ? 'подарок открывается' : 'отправляем подарок'}
    style={{'--reveal-duration': revealDuration + 'ms'}}>
    {opening ? <Artwork variant={variant} /> : <GiftBox variant={variant} />}
  </div>;
}

export function GiftBox({variant, opening = false}) {
  const crystal = variant === 'crystal';
  const source = crystal ? './assets/gift-crystal-ny.png' : `./assets/gift-${variant}.webp`;
  return <span className="gift-box">
    <img className="gift-box-image" src={source} alt="" />
    {opening && <>
      {crystal && <span className="gift-crystal-interior" />}
      <span className="gift-opening-light" />
      <img className="gift-lid" src={source} alt="" />
    </>}
    {crystal && <VipStar decorative className="gift-charm" />}
  </span>;
}

function Artwork({variant}) {
  return <div className="artwork gift-artwork"
    data-box={variant} data-review-label="Подарочная коробка" aria-hidden="true">
    <div className="art-aura" />
    <div className="gift-dust">{dust.map((particle, index) =>
      <i key={index} className={index % 6 === 0 ? 'dust-spark' : ''} style={particle} />)}</div>
    {stars.map(([left, top, size]) => <span key={left} className="spark"
      style={{left: left + '%', top: top + '%', fontSize: size, '--spark-delay': `-${left / 17}s`}}>✦</span>)}
    <GiftBox variant={variant} opening />
  </div>;
}

export function GiftBenefits() {
  const review = useContext(AnnotationMode);
  const reduced = useReducedMotion();
  const [position, setPosition] = useState(0);
  const [held, setHeld] = useState(false);
  const [drag, setDrag] = useState(0);
  const [artVisible, setArtVisible] = useState(!document.hidden);
  const carouselWindow = useRef(null);
  const pointer = useRef(null);
  const clock = useRef({position: 0, remaining: cycle});
  const active = ((position % benefits.length) + benefits.length) % benefits.length;
  const canPlay = !held && !review;

  useEffect(() => {
    let inView = true;
    function updateVisibility() {
      setArtVisible(inView && !document.hidden);
    }
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      updateVisibility();
    }, {threshold: .05});
    observer.observe(carouselWindow.current);
    document.addEventListener('visibilitychange', updateVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', updateVisibility);
    };
  }, []);

  useEffect(() => {
    if (clock.current.position !== position) clock.current = {position, remaining: cycle};
    if (!canPlay) return;
    const {remaining} = clock.current;
    const start = performance.now();
    const timer = window.setTimeout(() => setPosition(current => current + 1), remaining);
    return () => {
      window.clearTimeout(timer);
      clock.current.remaining = Math.max(0, remaining - (performance.now() - start));
    };
  }, [canPlay, position]);

  function start(event) {
    if (event.button !== 0 || pointer.current || review) return;
    pointer.current = {id: event.pointerId, x: event.clientX, y: event.clientY};
    event.currentTarget.setPointerCapture(event.pointerId);
    setHeld(true);
  }

  function move(event) {
    const startPoint = pointer.current;
    if (startPoint?.id !== event.pointerId) return;
    const dx = event.clientX - startPoint.x;
    if (Math.abs(dx) > Math.abs(event.clientY - startPoint.y)) setDrag(Math.max(-92, Math.min(92, dx)));
  }

  function finish(event) {
    const startPoint = pointer.current;
    if (startPoint?.id !== event.pointerId) return;
    const dx = event.clientX - startPoint.x;
    if (event.type === 'pointerup' && Math.abs(dx) > 37 && Math.abs(dx) > Math.abs(event.clientY - startPoint.y)) {
      setPosition(current => current + (dx < 0 ? 1 : -1));
    }
    pointer.current = null;
    setDrag(0);
    setHeld(false);
  }

  function select(index) {
    const forward = (index - active + benefits.length) % benefits.length;
    setPosition(current => current + (forward > benefits.length / 2 ? forward - benefits.length : forward));
  }

  function arrows(event) {
    if (!['ArrowRight', 'ArrowLeft'].includes(event.key)) return;
    event.preventDefault();
    const next = (active + (event.key === 'ArrowRight' ? 1 : -1) + benefits.length) % benefits.length;
    select(next);
    event.currentTarget.querySelectorAll('.benefits-dot')[next].focus();
  }

  return <section className="benefits" aria-label="Преимущества Blink VIP" data-review-label="Карусель преимуществ"
    data-running={canPlay} data-index={active}>
    <div className="benefits-window" ref={carouselWindow} onPointerDown={start} onPointerMove={move} onPointerUp={finish}
      onPointerCancel={finish} onLostPointerCapture={finish}>
      <div className="benefits-track" data-dragging={held} style={{'--drag': drag + 'px'}}>
        {benefits.map(({id, title, body, copyTop}, index) => {
          const offset = (index - active + benefits.length) % benefits.length;
          const side = offset > benefits.length / 2 ? offset - benefits.length : offset;
          return <article key={id} className="benefit-card" style={{'--offset': side}}
            aria-hidden={side !== 0} data-review-label={title} data-slide={id} data-side={side} data-copy-top={copyTop}>
            <GiftBenefitArt id={id} animate={side === 0 && !reduced && artVisible} />
            <div className="benefit-copy"><h2>{title}</h2><p>{body}</p></div>
          </article>;
        })}
      </div>
    </div>
    <div className="benefits-nav" onKeyDown={arrows}>
      {benefits.map(({id, title}, index) => <button key={id} type="button" className="benefits-dot"
        aria-label={title} aria-current={index === active ? 'true' : undefined} onClick={() => select(index)}><span /></button>)}
    </div>
  </section>;
}
