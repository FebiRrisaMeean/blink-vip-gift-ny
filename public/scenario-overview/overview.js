const chooser = [...document.querySelectorAll('[data-platform]')];
const cards = [...document.querySelectorAll('[data-frame]')];
const links = [...document.querySelectorAll('[data-route]')];
const sectionLinks = [...document.querySelectorAll('a[href^="#"]')];
const dialog = document.querySelector('#zoom');
const dialogTitle = dialog.querySelector('h2');
const dialogImage = dialog.querySelector('img');
const dialogCaption = dialog.querySelector('p');
const chapterMap = 'https://febirrisameean.github.io/blink-vip-gift-ny/';

// The published page's base URL is used for assets. Section links use the document URL.
function bindSectionLinks() {
  for (const link of sectionLinks) {
    link.href = new URL(link.hash, location.href).href;
  }
}

function applyPlatform(id) {
  const label = chooser.find(button => button.dataset.platform === id).textContent;
  for (const button of chooser) {
    button.setAttribute('aria-pressed', String(button.dataset.platform === id));
  }
  for (const card of cards) {
    const image = card.querySelector('img');
    image.src = `./frames/${id}-${card.dataset.frame}.webp`;
    image.alt = `${card.querySelector('h3').textContent} · ${label}`;
  }
  for (const link of links) {
    const url = new URL(chapterMap);
    url.searchParams.set('platform', id);
    url.searchParams.set('theme', link.dataset.theme);
    url.hash = '/' + link.dataset.route;
    link.href = url;
  }
}

bindSectionLinks();
const initialUrl = new URL(location.href);
if (initialUrl.searchParams.get('platform') === 'android') applyPlatform('android');

for (const button of chooser) {
  button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') return;
    const id = button.dataset.platform;
    applyPlatform(id);
    if (self.origin !== 'null') {
      const url = new URL(location.href);
      url.searchParams.set('platform', id);
      history.replaceState(null, '', url);
      bindSectionLinks();
    }
  });
}

for (const card of cards) {
  card.querySelector('button').addEventListener('click', () => {
    const original = card.querySelector('img');
    dialogTitle.textContent = card.querySelector('h3').textContent;
    dialogImage.src = original.src;
    dialogImage.alt = original.alt;
    dialogCaption.textContent = card.querySelector('.frame-caption p').textContent;
    dialog.showModal();
  });
}
dialog.querySelector('button').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const {left, right, top, bottom} = dialog.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
    dialog.close();
  }
});

function openLinkedDetails() {
  const target = document.getElementById(location.hash.slice(1));
  const group = target?.closest('details');
  if (group && !group.open) {
    group.open = true;
    target.scrollIntoView();
  }
}
openLinkedDetails();
window.addEventListener('hashchange', openLinkedDetails);
