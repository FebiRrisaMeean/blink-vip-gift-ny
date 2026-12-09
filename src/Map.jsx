import React, {useRef, useState} from 'react';
import BaseMap from './BaseMap.tsx';
import giftIcon from '../public/assets/ny-gift-icon.png';
import hexTile from '../public/assets/hex-tile.svg';
import hexPlus from '../public/assets/hex-plus.svg';
import eventIcon from '../public/assets/map-event.webp';
import {HomeIndicator, StatusBar, TabBar} from './Native.jsx';

export default function Map({launch, chat, salesClosed, unread, offset, setOffset, platform, vipIds}) {
  const host = useRef(null);
  const [{scale, frameHeight}, setFrame] = useState({scale: 1, frameHeight: 844});
  const [giftPointer, setGiftPointer] = useState(null);
  const gesture = useRef(null);

  React.useLayoutEffect(() => {
    const update = () => {
      const width = host.current.clientWidth;
      const height = host.current.clientHeight;
      if (width === 0 || height === 0) return;
      const nextScale = width / 390;
      setFrame({scale: nextScale, frameHeight: height / nextScale});
    };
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

  function pressGift(event) {
    if (platform === 'android' && event.isPrimary && event.button === 0) setGiftPointer(event.pointerId);
  }

  function releaseGift({pointerId}) {
    setGiftPointer(current => current === pointerId ? null : current);
  }

  function moveGift(event) {
    if (giftPointer !== event.pointerId) return;
    const {left, top, right, bottom} = event.currentTarget.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
      releaseGift(event);
    }
  }

  return <div className="map-host" ref={host}>
    <div className="map-stage">
      <div className={'map-screen map-screen--' + platform} style={{
        transform: `scale(${scale})`, height: frameHeight, '--map-bottom-offset': frameHeight - 844 + 'px',
      }}>
        <div className="interactive-map" tabIndex={0} aria-label="Карта, перетащите для перемещения"
          style={{'--map-x': offset.x + 'px', '--map-y': offset.y + 'px'}}
          onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} onKeyDown={key}>
          <BaseMap vipIds={vipIds} />
        </div>
        {!salesClosed && <button className="map-entry" type="button" onClick={launch} aria-label="Подарить Blink VIP"
          data-pressed={giftPointer !== null || undefined}
          onPointerDown={pressGift} onPointerMove={moveGift} onPointerUp={releaseGift}
          onPointerCancel={releaseGift} onPointerLeave={releaseGift} onLostPointerCapture={releaseGift}>
          <img src={giftIcon} width="44" height="44" alt="" />
        </button>}
        <button className="map-hex" type="button" aria-disabled="true" aria-label="Гексы">
          <img className="hex-entry-tile" src={hexTile} width="44" height="49" alt="" />
          <img className="hex-entry-plus" src={hexPlus} width="16" height="16" alt="" />
        </button>
        <button className="map-event" type="button" aria-disabled="true" aria-label="Новогодняя ситуативка">
          <img className="map-event-art" src={eventIcon} width="95" height="111" alt="" />
        </button>
        <TabBar current="map" platform={platform} unread={unread} onChats={chat} />
        {platform === 'android' && <><StatusBar platform={platform} /><HomeIndicator /></>}
      </div>
    </div>
  </div>;
}
