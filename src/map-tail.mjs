export const tailAtlas = {columns:12, frames:120, frameWidth:150, frameHeight:232, duration:2000};

// iOS NativePinTailNode and MapGeo, release-1.77-24136.
export function tailPlacement({speed, speedAge, heading, mapBearing = 0, tier = 'full', bodySide = 52}) {
  if (!(speed >= 15 && speedAge < 60 && heading >= 0) || tier === 'minimal') return null;
  const scale = .84 * bodySide / 52;
  const angle = ((heading - mapBearing) % 360 + 360) % 360;
  return {width:76 * scale, height:114 * scale, angle};
}

export function tailFrameAt(elapsed) {
  return Math.floor((elapsed % tailAtlas.duration) * tailAtlas.frames / tailAtlas.duration);
}
