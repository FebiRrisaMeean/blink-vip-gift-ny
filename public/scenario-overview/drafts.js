import {copyText, localRecords, makeButton, resetCopy} from './review-storage.js';

const store = localRecords('blink-vip-gift.scenario-overview.drafts.v1');
const list = document.querySelector('#draft-list');
const create = document.querySelector('.new-draft');
const editor = document.querySelector('#draft-editor');
const form = editor.querySelector('form');
const name = document.querySelector('#draft-name');
const prompt = document.querySelector('#draft-prompt');
const status = editor.querySelector('.storage-status');
const pageStatus = document.querySelector('#review-status');
let selectedId;

function edit(draft) {
  selectedId = draft.id;
  name.value = draft.title;
  prompt.value = draft.prompt;
  status.textContent = '';
  resetCopy(editor);
  editor.showModal();
  name.focus();
  name.select();
}

function render() {
  list.replaceChildren();
  for (const draft of store.read()) {
    const tile = makeButton(draft.title, 'draft-tile');
    tile.dataset.draftId = draft.id;
    tile.addEventListener('click', () => edit(draft));
    list.append(tile);
  }
}

create.addEventListener('click', () => {
  const drafts = store.read();
  let number = drafts.reduce((latest, draft) => Math.max(latest, draft.number ?? 0), 0) + 1;
  while (drafts.some(draft => draft.title === `Новый экран ${number}`)) number += 1;
  const draft = {id: crypto.randomUUID(), number, title: `Новый экран ${number}`, prompt: ''};
  if (!store.change(current => [...current, draft], pageStatus)) return;
  render();
  edit(draft);
});

form.addEventListener('submit', event => {
  event.preventDefault();
  const title = name.value.trim();
  if (!title) {
    status.textContent = 'Введи название экрана';
    name.focus();
    return;
  }
  if (!store.change(drafts => drafts.map(draft => draft.id === selectedId
    ? {...draft, title, prompt: prompt.value}
    : draft), status)) return;
  render();
  editor.close();
});

document.querySelector('#copy-prompt').addEventListener('click', () => {
  if (prompt.value) copyText(editor, prompt.value, 'Промпт скопирован');
  else {
    resetCopy(editor);
    editor.querySelector('.copy-status').textContent = 'Введи промпт для копирования';
    prompt.focus();
  }
});

document.querySelector('#delete-draft').addEventListener('click', () => {
  if (!store.change(drafts => drafts.filter(draft => draft.id !== selectedId), status)) return;
  render();
  editor.close();
});

editor.addEventListener('close', () => {
  const tile = [...list.children].find(button => button.dataset.draftId === selectedId);
  (tile ?? create).focus({preventScroll: true});
});

store.onChange(render);
render();
