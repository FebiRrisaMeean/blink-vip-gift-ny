import React, {useId} from 'react';

// Outline and highlight from the VIP nickname on blinkmap.com/ru/vip.
export function VipNicknameText({children, animate, x = 0, y = 13.5, ...props}) {
  const id = useId();
  const stroke = `${id}-foil`;
  const glint = `${id}-glint`;
  return <svg {...props} aria-hidden="true" fill="#000" paintOrder="stroke" strokeLinejoin="round" strokeLinecap="round">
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
    <text x={x} y={y} stroke={`url(#${stroke})`}>{children}</text>
    {animate && <text x={x} y={y} stroke={`url(#${glint})`}>{children}</text>}
  </svg>;
}
