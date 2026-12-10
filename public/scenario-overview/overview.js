const cards = [...document.querySelectorAll('[data-frame]')];
const sectionLinks = [...document.querySelectorAll('a[href^="#"]')];
const dialog = document.querySelector('#zoom');
const dialogTitle = dialog.querySelector('h2');
const dialogImage = dialog.querySelector('img');
const dialogCaption = dialog.querySelector('p');

// The published page's base URL is used for assets. Section links use the document URL.
for (const link of sectionLinks) {
  link.href = new URL(link.hash, location.href).href;
}

let review;
if (new URLSearchParams(location.search).get('view') !== 'share') {
  const revision = new URL(import.meta.url).search;
  const [{initReview}] = await Promise.all([
    import('./review.js' + revision),
    import('./drafts.js' + revision),
  ]);
  review = initReview(cards, dialog);
  document.querySelector('.drafts').hidden = false;
}
for (const card of cards) {
  card.querySelector('.frame-image').addEventListener('click', event => {
    const original = card.querySelector('img');
    if (review?.active && event.detail > 0) {
      if (event.target === original) review.place(card, original, event);
      return;
    }
    dialogTitle.textContent = card.querySelector('h3').textContent;
    dialogImage.src = original.src;
    dialogImage.alt = original.alt;
    dialogCaption.textContent = card.querySelector('.frame-caption p').textContent;
    review?.showZoom(card);
    dialog.showModal();
  });
}
dialog.querySelector('.zoom-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const {left, right, top, bottom} = dialog.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
    dialog.close();
  }
});

for (const button of document.querySelectorAll('[data-close]')) {
  button.addEventListener('click', () => button.closest('dialog').close());
}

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
