import React, {useContext, useEffect, useRef, useState} from 'react';
import {AnnotationMode} from './Annotations.jsx';
import {VipStar} from './Native.jsx';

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
  {id: 'winter', title: 'зима на карте', body: 'оформление карты меняется каждый сезон'},
  {id: 'guests', title: 'смотри гостей', body: 'узнай, кто заходил в профиль или тапал по пину'},
  {id: 'pin', title: 'выделяйся', body: 'переливающийся ник, пин со спарклами и звезда Blink VIP'},
  {id: 'font', title: 'пиши со стилем', body: 'эксклюзивный шрифт для сообщений'},
  {id: 'market', title: 'забирай лимитки', body: 'уникальные товары маркета каждый месяц без доплаты'},
];
const cycle = 3000;

export function Artwork({small = false, variant}) {
  const reveal = !small && variant;
  const crystal = variant === 'crystal';
  const source = crystal ? './assets/gift-crystal-ny.png' : variant ? `./assets/gift-${variant}.webp` : './assets/ny-gift.webp';
  return <div className={`artwork${small ? ' artwork-small' : ''}${reveal ? ' gift-artwork' : ''}`}
    data-box={variant} data-review-label="Подарочная коробка" aria-hidden="true">
    <div className="art-aura" />
    {reveal && <div className="gift-dust">{dust.map((particle, index) =>
      <i key={index} className={index % 6 === 0 ? 'dust-spark' : ''} style={particle} />)}</div>}
    {stars.map(([left, top, size]) => <span key={left} className="spark"
      style={{left: left + '%', top: top + '%', fontSize: size, '--spark-delay': `-${left / 17}s`}}>✦</span>)}
    <div className={crystal ? 'gift-box gift-box--crystal' : 'gift-box'}>
      <img className="gift-box-image" src={source} alt="" />
      {crystal && <><div className="gift-opening-light" /><img className="gift-lid" src={source} alt="" />
        <VipStar decorative className="gift-charm" /></>}
    </div>
  </div>;
}

export function GiftBenefits() {
  const review = useContext(AnnotationMode);
  const [position, setPosition] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [held, setHeld] = useState(false);
  const [paused, setPaused] = useState(false);
  const [drag, setDrag] = useState(0);
  const pointer = useRef(null);
  const clock = useRef({position: 0, remaining: cycle});
  const active = ((position % benefits.length) + benefits.length) % benefits.length;
  const canPlay = !held && !paused && !review;

  useEffect(() => {
    const timer = window.setTimeout(() => setRevealed(true), 700);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (clock.current.position !== position) clock.current = {position, remaining: cycle};
    if (!revealed || !canPlay) return;
    const {remaining} = clock.current;
    const start = performance.now();
    const timer = window.setTimeout(() => setPosition(current => current + 1), remaining);
    return () => {
      window.clearTimeout(timer);
      clock.current.remaining = Math.max(0, remaining - (performance.now() - start));
    };
  }, [revealed, canPlay, position]);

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
    data-revealed={revealed} data-running={revealed && canPlay} data-index={active}>
    <div className="benefits-window" onPointerDown={start} onPointerMove={move} onPointerUp={finish}
      onPointerCancel={finish} onLostPointerCapture={finish}>
      <div className="benefits-track" data-dragging={held} style={{'--drag': drag + 'px'}}>
        {benefits.map(({id, title, body}, index) => {
          const offset = (index - active + benefits.length) % benefits.length;
          const side = offset > benefits.length / 2 ? offset - benefits.length : offset;
          return <article key={id} className={`benefit-card benefit-card--${id}`} style={{'--offset': side}}
            aria-hidden={side !== 0} data-review-label={title} data-slide={id} data-side={side}>
            <div className="benefit-art" aria-hidden="true">
              {id === 'pin' && <VipStar decorative />}
              {id === 'guests' && <><img src="./assets/avatars/sonya.jpg" alt="" /><img src="./assets/avatars/alina.jpg" alt="" /></>}
              {id === 'font' && <span>аа</span>}
              {id === 'market' && <img src="./assets/ny-gift-icon.png" alt="" />}
            </div>
            <div className="benefit-copy"><h2>{title}</h2><p>{body}</p></div>
          </article>;
        })}
      </div>
    </div>
    <div className="benefits-nav" onKeyDown={arrows}>
      {benefits.map(({id, title}, index) => <button key={id} type="button" className="benefits-dot"
        aria-label={title} aria-current={index === active ? 'true' : undefined} onClick={() => select(index)}><span /></button>)}
      <button type="button" className="benefits-pause" aria-pressed={paused}
        aria-label={paused ? 'Продолжить листание' : 'Приостановить листание'} onClick={() => setPaused(value => !value)}>
        <span aria-hidden="true">{paused ? '▶' : 'Ⅱ'}</span>
      </button>
    </div>
  </section>;
}
