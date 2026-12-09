import React, {useRef, useState} from 'react';
import BaseMap from './BaseMap.tsx';
import giftIcon from '../public/assets/ny-gift-icon.png';

const tabs = [
  ['карта', '2b6a7.svg'],
  ['друзья', '5f2ba.svg'],
  ['чаты', 'abe54.svg'],
  ['маркет', 'c0ac6.svg'],
  ['ты', null],
];

export default function Map({order, launch, chat, salesClosed}) {
  const host = useRef(null);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({x: 0, y: 0});
  const gesture = useRef(null);

  React.useLayoutEffect(() => {
    const update = () => setScale(Math.min(host.current.clientWidth / 390, host.current.clientHeight / 844));
    const observer = new ResizeObserver(update);
    observer.observe(host.current);
    update();
    return () => observer.disconnect();
  }, []);

  function clamp(x, y) {
    return {x: Math.max(-692, Math.min(343, x)), y: Math.max(-115, Math.min(115, y))};
  }

  function start(event) {
    if (event.button !== 0 || event.target.closest('[data-name="top"],[data-name="tab_bar + button_group"],[data-name="StatusBar"],[data-name="MapLogoDark"],[data-name="HomeIndicator"]')) return;
    gesture.current = {id: event.pointerId, x: event.clientX, y: event.clientY, offset};
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.classList.add('dragging');
    event.preventDefault();
  }

  function move(event) {
    const drag = gesture.current;
    if (drag?.id !== event.pointerId) return;
    setOffset(clamp(drag.offset.x + (event.clientX - drag.x) / scale, drag.offset.y + (event.clientY - drag.y) / scale));
  }

  function end(event) {
    gesture.current = null;
    event.currentTarget.classList.remove('dragging');
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }

  function key(event) {
    const directions = {ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40]};
    if (directions[event.key]) {
      event.preventDefault();
      const [dx, dy] = directions[event.key];
      setOffset(current => clamp(current.x + dx, current.y + dy));
    } else if (event.key === 'Home') {
      event.preventDefault();
      setOffset({x: 0, y: 0});
    }
  }

  return <div className="map-host" ref={host}>
    <div className="map-stage" style={{width: 390 * scale, height: 844 * scale}}>
      <div className="map-screen" style={{transform: `scale(${scale})`}}>
        <div className="interactive-map" tabIndex={0} aria-label="Карта, перетащите для перемещения"
          style={{'--map-x': offset.x + 'px', '--map-y': offset.y + 'px'}}
          onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} onKeyDown={key}>
          <BaseMap />
        </div>
        {!salesClosed && <button className="map-entry" type="button" onClick={launch} aria-label="Подарить Blink VIP">
          <img src={giftIcon} width="44" height="44" alt="" />
        </button>}
        <nav className="tab-bar" aria-label="Основные разделы">
          {tabs.map(([label, icon], index) => {
            const active = index === 0;
            const content = <><span className={'tab-icon ' + (active ? 'pin-icon' : '')}>
              {icon ? <img src={'./assets/' + icon} alt="" /> : <span className="map-me" aria-hidden>Т</span>}
            </span><span>{label}</span></>;
            if (index === 2 && order && !['unpaid', 'pending', 'sending'].includes(order.status)) {
              return <button className="tab-item" type="button" key={label} onClick={chat}>{content}</button>;
            }
            return <span className={'tab-item' + (active ? ' selected' : '')} key={label} aria-current={active ? 'page' : undefined}>{content}</span>;
          })}
        </nav>
      </div>
    </div>
  </div>;
}
