import React, {useEffect, useId, useRef} from 'react';
import tracks from './assets/vip-compact-46.json';
import {useReducedMotion} from './useReducedMotion.js';

// iOS UserNameView, release-1.77-24136. The fill stays above both outline layers.
const strokeStops = [
  [0, '#b1cbe0'], [.18, '#eaeff3'], [.31, '#c2d4e1'], [.49, '#ffebfa'],
  [.62, '#fff3fc'], [.79, '#bdb7e2'], [.95, '#deebf6'],
];
const shimmerWidth = 130;
const shimmerSpeed = 154;
const shimmerStep = 1000 / 12;
const activeBands = new Set();
let shimmerTimer;

function advanceBand() {
  const absoluteTime = performance.timeOrigin + performance.now();
  const sample = Math.floor(absoluteTime / shimmerStep) * shimmerStep;
  const offset = (sample * shimmerSpeed / 1000) % shimmerWidth;
  for (const band of activeBands) band.setAttribute('gradientTransform', `translate(${offset})`);
}

export function VipNickname({name}) {
  const id = useId();
  const band = useRef(null);
  const reduced = useReducedMotion();
  const lowerName = name.toLocaleLowerCase('ru');

  useEffect(() => {
    if (reduced) return;
    const current = band.current;
    activeBands.add(current);
    advanceBand();
    shimmerTimer ??= setInterval(advanceBand, shimmerStep);
    return () => {
      activeBands.delete(current);
      if (activeBands.size === 0) {
        clearInterval(shimmerTimer);
        shimmerTimer = undefined;
      }
    };
  }, [reduced]);

  return <span className="vip-nickname">
    <span className="vip-nickname-reserve">{lowerName}</span>
    <svg data-vip-shimmer={reduced ? 'static' : '12fps'} aria-hidden="true">
      <defs>
        <text id={id + '-name'} x="4" y="15">{lowerName}</text>
        <linearGradient id={id + '-silver'} x1="100%" y1="0" x2="0" y2="0">
          {strokeStops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
        </linearGradient>
        {!reduced && <linearGradient id={id + '-shimmer'} ref={band} gradientUnits="userSpaceOnUse"
          x1="0" y1="0" x2={shimmerWidth} y2="0" spreadMethod="repeat">
          {[0,.33,.5,.67,1].map((offset, index) =>
            <stop key={offset} offset={offset} stopColor="#fff" stopOpacity={index === 2 ? 1 : 0} />)}
        </linearGradient>}
      </defs>
      <use href={'#' + id + '-name'} fill="none" stroke={`url(#${id}-silver)`} strokeWidth="6" strokeLinejoin="round" />
      {!reduced && <use href={'#' + id + '-name'} fill="none" stroke={`url(#${id}-shimmer)`} strokeWidth="6" strokeLinejoin="round" />}
      <use href={'#' + id + '-name'} fill="#000" />
    </svg>
  </span>;
}

const renderScale = 3;
const canvasSide = 80;
const sprites = new Map();

function drawSpark(ctx, center, radius) {
  ctx.beginPath();
  for (let ray = 0; ray < 4; ray++) {
    ctx.save();
    ctx.translate(center, center);
    ctx.rotate(ray * Math.PI / 2);
    ctx.moveTo(0, -radius * 2.6);
    ctx.quadraticCurveTo(radius * .4, 0, 0, 0);
    ctx.quadraticCurveTo(-radius * .4, 0, 0, -radius * 2.6);
    ctx.closePath();
    ctx.restore();
  }
  ctx.fill();
  ctx.beginPath();
  ctx.arc(center, center, radius * .5, 0, 2 * Math.PI);
  ctx.fill();
}

// Match the white palette of VipSparklesSprite, rasterized once at 3×.
function sprite({spark, diameter}) {
  const key = spark ? diameter : 'dot';
  if (sprites.has(key)) return sprites.get(key);

  const side = diameter + 2;
  const bitmap = document.createElement('canvas');
  bitmap.width = bitmap.height = Math.ceil(side * renderScale);
  const ctx = bitmap.getContext('2d');
  const center = side / 2;
  ctx.scale(renderScale, renderScale);
  if (spark) {
    ctx.fillStyle = 'rgba(255,255,255,.32)';
    drawSpark(ctx, center, diameter / 5.2);
    ctx.fillStyle = '#fff';
    drawSpark(ctx, center, diameter / 5.2 * .55);
  } else {
    const cloud = ctx.createRadialGradient(center, center, 0, center, center, diameter / 2);
    cloud.addColorStop(0, '#fff');
    cloud.addColorStop(.29, '#fff');
    cloud.addColorStop(.42, 'rgba(255,255,255,.32)');
    cloud.addColorStop(.62, 'rgba(255,255,255,0)');
    ctx.fillStyle = cloud;
    ctx.fillRect(0, 0, side, side);
  }
  const rendered = {bitmap, side};
  sprites.set(key, rendered);
  return rendered;
}

function laterKey(keys, time) {
  let lo = 1;
  let hi = keys.length - 1;
  while (lo < hi) {
    const middle = (lo + hi) >>> 1;
    if (keys[middle][0] <= time) lo = middle + 1;
    else hi = middle;
  }
  return lo;
}

function between(a, b, time, component) {
  const distance = b[0] - a[0];
  const fraction = distance === 0 ? 1 : (time - a[0]) / distance;
  return a[component] + (b[component] - a[component]) * fraction;
}

export function VipAvatarSparkles() {
  const canvas = useRef(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const node = canvas.current;
    const ctx = node.getContext('2d');
    const angle = Math.floor(Math.random() * 4) * Math.PI / 2;
    const mirror = Math.random() < .5 ? -1 : 1;
    const layers = tracks.map(track => ({
      ...track,
      ...sprite(track),
      phase: Math.random(),
      stillFrame: track.still[Math.floor(Math.random() * track.still.length)],
    }));
    let request;

    function draw(now) {
      ctx.setTransform(1,0,0,1,0,0);
      ctx.clearRect(0,0,node.width,node.height);
      ctx.setTransform(renderScale,0,0,renderScale,node.width / 2,node.height / 2);
      ctx.rotate(angle);
      ctx.scale(mirror,1);
      for (const layer of layers) {
        let [x, y, opacity] = layer.stillFrame;
        if (!reduced) {
          const time = (now / 1000 / layer.duration + layer.phase) % 1;
          const p = laterKey(layer.position, time);
          const o = laterKey(layer.opacity, time);
          x = between(layer.position[p - 1], layer.position[p], time, 1);
          y = between(layer.position[p - 1], layer.position[p], time, 2);
          opacity = between(layer.opacity[o - 1], layer.opacity[o], time, 1);
        }
        ctx.globalAlpha = opacity * (layer.spark ? .97 : 1);
        ctx.drawImage(layer.bitmap, x - layer.side / 2, y - layer.side / 2, layer.side, layer.side);
      }
      if (!reduced) request = requestAnimationFrame(draw);
    }

    if (reduced) {
      draw(performance.now());
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(request);
      if (entry.isIntersecting) request = requestAnimationFrame(draw);
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(request);
    };
  }, [reduced]);

  return <canvas ref={canvas} className="vip-avatar-sparkles" aria-hidden="true"
    data-tracks={tracks.length} data-motion={reduced ? 'static' : 'animated'}
    width={canvasSide * renderScale} height={canvasSide * renderScale}
    style={{width:canvasSide, height:canvasSide}} />;
}
