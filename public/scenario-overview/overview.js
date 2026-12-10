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
