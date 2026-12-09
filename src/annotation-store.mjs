const storageKey = 'blink-vip-gift-ny-annotations-v1';

export function readAnnotations() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved?.rows) && saved.submitted && (saved.rows.length === 0 || saved.packet?.id)) {
      return saved;
    }
  } catch {}
  return {rows: [], packet: null, submitted: {}};
}

export function writeAnnotations(next) {
  localStorage.setItem(storageKey, JSON.stringify(next));
}

export function isAnnotationStorageEvent(event) {
  return event.storageArea === localStorage && (event.key === storageKey || event.key === null);
}

function sourceUrl(screen) {
  const url = new URL(location.pathname, location.origin);
  const params = new URLSearchParams(location.search);
  for (const [key, allowed] of [
    ['view', ['product']],
    ['platform', ['ios', 'android']],
    ['box', ['fuchsia', 'crystal', 'lime']],
  ]) {
    if (allowed.includes(params.get(key))) url.searchParams.set(key, params.get(key));
  }
  url.hash = '#/' + screen;
  return url.href;
}

export function updateRows(store, rows, screen, revision) {
  const packet = rows.length ? {
    id: crypto.randomUUID(),
    sourceUrl: sourceUrl(screen),
    revision,
    annotations: rows.map(({id, screen, element, text, state, revision}) => ({id, screen, element, text, state, revision})),
  } : null;
  return {...store, rows, packet};
}

export function readReceipt(detail) {
  if (typeof detail !== 'string') return null;
  try {
    const receipt = JSON.parse(detail);
    if (typeof receipt?.id !== 'string') return null;
    if (['sending', 'queued', 'error'].includes(receipt.status)) return receipt;
    if (receipt.status === 'delivered' && typeof receipt.messageId === 'string' && receipt.messageId.trim()) {
      return receipt;
    }
  } catch {}
  return null;
}
