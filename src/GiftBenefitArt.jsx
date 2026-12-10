import React, {useEffect, useId, useRef} from 'react';

const asset = './assets/vip-benefits/';

// Stage coordinates and layers from https://blinkmap.com/ru/vip.
function place(left, top, width, height, rotation) {
  return {
    position: 'absolute', left, top, width, height,
    ...(rotation === undefined ? {} : {transform: `rotate(${rotation}deg)`, transformOrigin: 'top left'}),
  };
}

function ArtImage({file, ...props}) {
  return <img src={asset + file} alt="" decoding="async" draggable={false} {...props} />;
}

function GuestsArt({animate}) {
  return <>
    <div className="benefit-eyes" style={place(154.19, 4.78, 91.41, 91.41, 7.65)}>
      <div className="benefit-eyes-sweep"><div className="benefit-eyes-bob">
        <ArtImage file={animate ? 'eyes-views.webp' : 'eyes.png'} />
      </div></div>
    </div>
    <div className="benefit-guests">
      <div className="benefit-guest benefit-guest-crop" style={{
        ...place(20.94, 62.08, 145.65, 145.65), maskPosition: '-143.683px -234.234px',
      }}>
        <ArtImage file="avatar-female-1.png" />
      </div>
      <ArtImage className="benefit-guest" file="avatar-male-1.png" style={{
        ...place(59.56, 23.47, 194.19, 194.19), maskPosition: '-182.301px -195.617px',
      }} />
      <ArtImage className="benefit-guest" file="avatar-female-2.png" style={{
        ...place(168.79, 34.5, 182.06, 182.06), maskPosition: '-291.535px -206.652px',
      }} />
    </div>
  </>;
}

const dustColors = ['#ffffff', '#f2f5fa', '#e3e9f2', '#cfd8e6', '#bcc7d8', '#eaf1ff'];
const dustSize = 200;
const dustCenter = dustSize / 2;
const turn = 2 * Math.PI;
const randomBetween = (min, max) => min + Math.random() * (max - min);

function dustSprite(spark, size, color, pixelRatio) {
  const radius = size / 2;
  const core = radius / (spark ? 3.8 : 13);
  const extent = spark ? radius - core : 0;
  const pad = Math.ceil(radius + extent + 2);
  const image = document.createElement('canvas');
  image.width = image.height = Math.ceil(pad * 2 * pixelRatio);
  const ctx = image.getContext('2d');
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, pad * pixelRatio, pad * pixelRatio);
  ctx.shadowBlur = radius - core;
  ctx.shadowColor = spark ? '#e2eeff' : color;
  ctx.fillStyle = spark ? '#fffffff7' : color;
  if (spark) {
    const bend = core * .16;
    for (let axis = 0; axis < 2; axis++) {
      ctx.beginPath();
      ctx.moveTo(0, -core);
      ctx.quadraticCurveTo(bend, 0, 0, 0);
      ctx.quadraticCurveTo(-bend, 0, 0, -core);
      ctx.moveTo(0, core);
      ctx.quadraticCurveTo(bend, 0, 0, 0);
      ctx.quadraticCurveTo(-bend, 0, 0, core);
      ctx.fill();
      ctx.rotate(Math.PI / 2);
    }
  }
  ctx.beginPath();
  ctx.arc(0, 0, spark ? core * .22 : core, 0, turn);
  ctx.fill();
  return {image, pad};
}

function NicknameDust() {
  const canvas = useRef(null);
  useEffect(() => {
    const node = canvas.current;
    const ctx = node.getContext('2d');
    if (!ctx) return;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    node.width = node.height = dustSize * pixelRatio;
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    const sprites = new Map();

    function spawn(particle, initial = false) {
      const spark = Math.random() < .42;
      const size = spark ? randomBetween(22, 29) : randomBetween(12, 16);
      const color = dustColors[Math.floor(Math.random() * dustColors.length)];
      const direction = Math.random() * turn;
      const speed = randomBetween(12, 27);
      const range = dustCenter * randomBetween(.6, .85);
      const radius = Math.random() * (initial ? range : dustCenter * .06);
      const quantized = Math.round(size * 2) / 2;
      const key = `${quantized}:${spark ? 'spark' : color}`;
      if (!sprites.has(key)) sprites.set(key, dustSprite(spark, quantized, color, pixelRatio));
      Object.assign(particle, {
        spark, size, color, range, sprite: sprites.get(key),
        x: Math.cos(direction) * radius, y: Math.sin(direction) * radius,
        vx: Math.cos(direction) * speed, vy: Math.sin(direction) * speed,
        rate: turn / randomBetween(.8, 2.1), phase: Math.random() * turn, trail: [],
      });
      return particle;
    }

    const particles = Array.from({length: 230}, () => spawn({}, true));
    let last = performance.now();
    let elapsed = 0;
    let trailTime = 0;
    let frame;
    function draw(now) {
      const delta = Math.min(.05, (now - last) / 1000);
      const damp = .87 ** delta;
      last = now;
      elapsed += delta;
      trailTime += delta;
      const recordTrail = trailTime >= 1 / 60;
      if (recordTrail) trailTime %= 1 / 60;
      ctx.clearRect(0, 0, dustSize, dustSize);
      for (const particle of particles) {
        particle.vx *= damp;
        particle.vy *= damp;
        particle.x += particle.vx * delta;
        particle.y += particle.vy * delta;
        const distance = Math.hypot(particle.x, particle.y) / particle.range;
        if (distance >= 1) {
          spawn(particle);
          continue;
        }
        const x = particle.x + dustCenter;
        const y = particle.y + dustCenter;
        const opacity = Math.min(1, (1 - distance) / .4) * (.6 + .4 * Math.sin(elapsed * particle.rate + particle.phase));
        if (recordTrail) {
          particle.trail.push([x, y]);
          if (particle.trail.length > 5) particle.trail.shift();
        }
        ctx.strokeStyle = particle.color;
        for (let index = 1; index < particle.trail.length; index++) {
          const strength = index / particle.trail.length;
          ctx.globalAlpha = opacity * .35 * strength;
          ctx.lineWidth = Math.max(.4, particle.size * .06 * strength);
          ctx.beginPath();
          ctx.moveTo(...particle.trail[index - 1]);
          ctx.lineTo(...particle.trail[index]);
          ctx.stroke();
        }
        const {image, pad} = particle.sprite;
        ctx.globalAlpha = particle.spark ? opacity ** 2 : opacity;
        ctx.drawImage(image, x - pad, y - pad, pad * 2, pad * 2);
      }
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);
  return <canvas className="benefit-dust" ref={canvas} style={place(78, 56, dustSize, dustSize)} />;
}

function NicknameArt({animate}) {
  const id = useId();
  const stroke = `${id}-foil`;
  const glint = `${id}-glint`;
  return <>
    <div className="benefit-phone">
      <ArtImage file="phone-screen.jpg" style={place(71.68, 127.38, 201.12, 174.1)} />
      <ArtImage file="phone-body.png" style={place(47.68, 93.94, 249.32, 200.91)} />
      {animate && <NicknameDust />}
    </div>
    <div style={place(121, 98.88, 114, 114)}>
      <div className="benefit-avatar"><ArtImage file="avatar-female-1.png" /></div>
      <div className="benefit-chip" style={place(-16.73, 101.64, 146.05, 31.09, -3)}>
        <ArtImage className="benefit-chip-foil" file="silver.jpg" />
        <ArtImage file="holo-chip.jpg" style={place(177.53, -44.93, 154, 154, 99.21)} />
        <div className="benefit-chip-icon" style={place(.86, .86, 29.36, 29.36)}>
          <ArtImage file="glyph-copy.svg" style={place(6.05, 6.04, 17.27, 17.27)} />
        </div>
        <span className="benefit-chip-label" style={place(37.14, 7.55, 102, 16)}>твой никнейм</span>
      </div>
    </div>
    <div style={place(117, 239, 110, 22)}>
      <svg className="benefit-nickname" width="122" height="22" viewBox="0 0 122 22" style={place(.58, 1.03, 122, 22)}>
        <defs>
          <linearGradient id={stroke}>
            <stop offset="0" stopColor="#b1cbe0" />
            <stop offset=".18" stopColor="#eaeff3" />
            <stop offset=".31" stopColor="#c2d4e1" />
            <stop offset=".49" stopColor="#ffebfa" />
            <stop offset=".62" stopColor="#fff3fc" />
            <stop offset=".79" stopColor="#bdb7e2" />
            <stop offset=".95" stopColor="#deebf6" />
          </linearGradient>
          {animate && <linearGradient id={glint} gradientUnits="userSpaceOnUse" x2="200" spreadMethod="repeat">
            <animateTransform attributeName="gradientTransform" type="translate" from="0 0" to="200 0"
              dur="1.3s" repeatCount="indefinite" />
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset=".42" stopColor="#fff" stopOpacity="0" />
            <stop offset=".50" stopColor="#fff" />
            <stop offset=".58" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>}
        </defs>
        <text x="0" y="13.5" stroke={`url(#${stroke})`}>твоё имя</text>
        {animate && <text x="0" y="13.5" stroke={`url(#${glint})`}>твоё имя</text>}
      </svg>
      <div className="benefit-nickname-star" style={place(87.96, -10, 32, 32, 18.13)}>
        <ArtImage file="star.png" />
      </div>
    </div>
  </>;
}

function FontArt() {
  return <>
    <div className="benefit-font-plate benefit-font-plate-small" style={place(109.77, 46.61, 123.48, 48.44, 2.27)}>
      <ArtImage file="satin.jpg" style={place(164.49, -26.27, 114.96, 205.86, 90)} />
      <ArtImage file="holo-font.jpg" style={place(120.72, -40.42, 124, 124, 87.73)} />
      <span style={place(5.6, 4.06, 110, 32)}>часто</span>
    </div>
    <div style={place(16.22, 98.83, 305.07, 71.78)}>
      <div className="benefit-font-shake">
        <div className="benefit-font-plate benefit-font-plate-large" style={place(0, 0, 305.07, 71.78, -3.16)}>
          <ArtImage file="satin.jpg" style={place(304.81, -38.94, 170.36, 305.07, 90)} />
          <ArtImage file="holo-font.jpg" style={place(313.49, -76.65, 309, 309, 93.16)} />
          <span style={place(14.51, 7.83, 276, 47)}>тряхаюсь</span>
          <div className="benefit-font-shine" />
        </div>
      </div>
    </div>
    <ArtImage file="shine.svg" style={place(262.7, 44.7, 66.6, 78.6)} />
  </>;
}

function StickersArt({animate}) {
  const badge = place(0, 5.1, 71.34, 33.58, -3);
  return <div className="benefit-stickers">
    <div style={place(14, 172.27, 143, 152, -23.17)}>
      <div style={place(31.28, 42.83, 84, 84, 3)}>
        <ArtImage file="sticker.png" style={place(-1.98, -1.98, 87.95, 87.95)} />
      </div>
      <div style={place(14, 1, 115, 151)}>
        <div className="benefit-sticker-film" style={place(0, 21, 115, 130)}>
          <ArtImage file="film.png" style={place(-27, -23.93, 211, 216)} />
        </div>
        <div style={place(0, 0, 115, 28)}>
          <ArtImage file="package-top.svg" style={place(0, 0, 115, 28)} />
          <ArtImage file="package-top-rect.svg" style={place(1.43, .17, 112.34, 26.01)} />
        </div>
      </div>
      <div style={place(13.65, 13.85, 73, 40, 1.78)}><ArtImage file="vip-badge.png" style={badge} /></div>
    </div>
    <div className="benefit-tail-case" style={place(188.87, 83, 163.16, 173.3, 23.42)}>
      <div className="benefit-tail" style={place(30.81, 37.62, 106.11, 124.27)}>
        <ArtImage file={animate ? 'tail.webp' : 'tail-still.png'} style={place(32.27, 155.75, 83.56, 122.89, -135.22)} />
      </div>
      <div style={place(0, .29, 163.16, 173.43)}><ArtImage className="benefit-case-cover" file="case.png" /></div>
    </div>
    <div style={place(204.85, 114.11, 73, 40, 24.78)}><ArtImage file="vip-badge.png" style={badge} /></div>
  </div>;
}

function SeasonalArt({animate}) {
  const poster = './assets/benefit-seasonal.webp';
  return <div className="benefit-seasonal">
    {animate
      ? <video src="./assets/benefit-seasonal.mp4" poster={poster} muted autoPlay loop playsInline />
      : <img src={poster} alt="" draggable={false} />}
  </div>;
}

const artForBenefit = {
  guests: GuestsArt, nickname: NicknameArt, font: FontArt, stickers: StickersArt, seasonal: SeasonalArt,
};

export function GiftBenefitArt({id, animate}) {
  const Art = artForBenefit[id];
  return <div className="benefit-stage" aria-hidden="true" data-animate={animate}>
    <Art animate={animate} />
  </div>;
}
