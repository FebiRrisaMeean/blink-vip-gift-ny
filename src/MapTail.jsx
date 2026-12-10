import React, {useEffect, useRef} from 'react';
import {tailAtlas, tailFrameAt, tailPlacement} from './map-tail.mjs';
import {useReducedMotion} from './useReducedMotion.js';

const atlasPath = './assets/marker-tail-default.png';
const {columns, frameWidth, frameHeight} = tailAtlas;

export default function MapTail({speed, speedAge, heading, mapBearing, tier, bodySide}) {
  const placement = tailPlacement({speed, speedAge, heading, mapBearing, tier, bodySide});
  const visible = Boolean(placement);
  const canvas = useRef(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    const ctx = node.getContext('2d');
    const image = new Image();
    let handle;
    let previous = -1;
    let start;

    function draw(now) {
      start ??= now;
      const frame = reduced ? 0 : tailFrameAt(now - start);
      if (frame !== previous) {
        ctx.clearRect(0, 0, frameWidth, frameHeight);
        ctx.drawImage(image, (frame % columns) * frameWidth, Math.floor(frame / columns) * frameHeight,
          frameWidth, frameHeight, 0, 0, frameWidth, frameHeight);
        node.dataset.frame = frame;
        previous = frame;
      }
      if (!reduced) handle = requestAnimationFrame(draw);
    }

    image.onload = () => { handle = requestAnimationFrame(draw); };
    image.src = atlasPath;
    return () => {
      image.onload = null;
      cancelAnimationFrame(handle);
    };
  }, [visible, reduced]);

  return placement && <canvas ref={canvas} className="map-tail" data-name="Trail" data-node-id="104231:70578"
    aria-hidden="true" width={frameWidth} height={frameHeight}
    style={{width:placement.width, height:placement.height, '--tail-heading':placement.angle + 'deg'}} />;
}
