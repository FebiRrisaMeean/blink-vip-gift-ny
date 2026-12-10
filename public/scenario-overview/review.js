import {copyText, localRecords, makeButton, resetCopy} from './review-storage.js';

const store = localRecords('blink-vip-gift.scenario-overview.notes.v1');
const percent = new Intl.NumberFormat('ru-RU', {style: 'percent', maximumFractionDigits: 1});

function positionLabel({x, y}) {
  return `${percent.format(x)} слева · ${percent.format(y)} сверху`;
}

function frameURL(anchor) {
  return new URL(`#${anchor}`, location.href).href;
}

export function initReview(cards, zoom) {
  const listDialog = document.querySelector('#notes');
  const list = document.querySelector('#note-list');
  const toggle = document.querySelector('.notes-toggle');
  const copy = document.querySelector('#copy-notes');
  const editor = document.querySelector('#note-editor');
  const form = editor.querySelector('form');
  const text = document.querySelector('#note-text');
  const deleteButton = document.querySelector('#delete-note');
  const status = editor.querySelector('.storage-status');
  const zoomImage = zoom.querySelector('img');
  const zoomNote = zoom.querySelector('.zoom-note');
  const previews = new Map();
  let zoomCard;
  let active = false;
  let controlPressed = false;
  let selectedNote;
  let returnFocus;
  let sources;

  const resize = new ResizeObserver(entries => {
    for (const entry of entries) alignMarkers(previews.get(entry.target));
  });

  function addPreview(container, image) {
    const layer = document.createElement('div');
    layer.className = 'note-markers';
    layer.hidden = true;
    container.append(layer);
    const preview = {container, image, layer};
    previews.set(container, preview);
    previews.set(image, preview);
    resize.observe(container);
    resize.observe(image);
    return preview;
  }

  function alignMarkers({container, image, layer}) {
    if (layer.hidden || !image.getClientRects().length) return;
    const frame = container.getBoundingClientRect();
    const pixels = image.getBoundingClientRect();
    layer.style.left = `${pixels.left - frame.left}px`;
    layer.style.top = `${pixels.top - frame.top}px`;
    layer.style.width = `${pixels.width}px`;
    layer.style.height = `${pixels.height}px`;
  }

  const cardPreviews = new Map(cards.map(card => {
    const button = card.querySelector('.frame-image');
    const preview = document.createElement('div');
    preview.className = 'frame-preview';
    button.replaceWith(preview);
    preview.append(button);
    return [card.id, addPreview(preview, button.querySelector('img'))];
  }));
  const zoomPreview = addPreview(zoomImage.parentElement, zoomImage);

  function renderMarkers(notes, preview) {
    const {layer} = preview;
    layer.replaceChildren();
    layer.hidden = !active || !notes.length;
    if (layer.hidden) return;
    for (const note of notes) {
      const marker = makeButton('●', 'note-marker');
      marker.style.left = `${note.x * 100}%`;
      marker.style.top = `${note.y * 100}%`;
      marker.setAttribute('aria-label', `Открыть замечание: ${note.text}`);
      marker.title = note.text;
      marker.dataset.noteId = note.id;
      marker.addEventListener('click', () => edit(note, marker));
      layer.append(marker);
    }
    alignMarkers(preview);
  }

  function removeNote(id, feedback) {
    if (!store.change(records => records.filter(note => note.id !== id), feedback)) return false;
    render();
    resetCopy(listDialog);
    return true;
  }

  function render() {
    const notes = store.read();
    const byFrame = new Map();
    for (const note of notes) {
      if (!byFrame.has(note.anchor)) byFrame.set(note.anchor, []);
      byFrame.get(note.anchor).push(note);
    }
    for (const [anchor, preview] of cardPreviews) {
      renderMarkers(byFrame.get(anchor) ?? [], preview);
    }
    renderMarkers(byFrame.get(zoomCard?.id) ?? [], zoomPreview);
    list.replaceChildren();
    for (const note of notes) {
      const row = document.createElement('li');
      const link = document.createElement('a');
      link.href = frameURL(note.anchor);
      link.textContent = note.title;
      link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const card = document.getElementById(note.anchor);
        if (!card) return;
        event.preventDefault();
        listDialog.close();
        const branch = card.closest('details');
        if (branch) branch.open = true;
        if (location.href !== link.href) history.pushState(history.state, '', link.href);
        const target = findNoteButton(cardPreviews.get(note.anchor).layer, note.id);
        (target ?? card.querySelector('.frame-image')).focus({preventScroll: true});
        card.scrollIntoView({block: 'start'});
      });
      const position = document.createElement('p');
      position.className = 'review-meta';
      position.textContent = positionLabel(note);
      const body = document.createElement('p');
      body.className = 'note-body';
      body.textContent = note.text;
      const actions = document.createElement('div');
      actions.className = 'review-actions';
      const change = makeButton('Изменить');
      change.dataset.noteId = note.id;
      change.addEventListener('click', () => edit(note, change));
      const remove = makeButton('Удалить');
      remove.addEventListener('click', () => {
        const copyStatus = listDialog.querySelector('.copy-status');
        if (!removeNote(note.id, copyStatus)) return;
        (list.querySelector('a') ?? listDialog.querySelector('[data-close]')).focus();
      });
      actions.append(change, remove);
      row.append(link, position, body, actions);
      list.append(row);
    }
    document.querySelector('#notes-empty').hidden = notes.length > 0;
    copy.disabled = !notes.length;
  }

  function setActive(value) {
    active = value;
    document.body.classList.toggle('review-active', active);
    if (!active && document.activeElement === toggle) {
      document.querySelector('.toolbar nav a').focus({preventScroll: true});
    }
    if (!active && zoom.open && zoom.contains(document.activeElement)) {
      zoom.querySelector('.zoom-close').focus({preventScroll: true});
    }
    toggle.hidden = !active;
    zoomNote.hidden = !active;
    render();
  }

  function edit(note, origin) {
    selectedNote = note;
    returnFocus = origin;
    document.querySelector('#note-title').textContent = note.id ? 'Изменить замечание' : 'Новое замечание';
    document.querySelector('#note-location').textContent = `${note.title} · ${positionLabel(note)}`;
    text.value = note.text ?? '';
    deleteButton.hidden = !note.id;
    status.textContent = '';
    editor.showModal();
    text.focus();
  }

  function place(card, image, event) {
    const rect = image.getBoundingClientRect();
    if (!image.naturalWidth || !rect.width || !rect.height) return;
    const x = event ? (event.clientX - rect.left) / rect.width : 0.5;
    const y = event ? (event.clientY - rect.top) / rect.height : 0.5;
    if (x < 0 || x > 1 || y < 0 || y > 1) return;
    const frame = card.dataset.frame;
    sources ??= fetch(new URL('./catalog.json', document.baseURI), {cache: 'no-cache'})
      .then(response => {
        if (!response.ok) throw new Error(`Catalog unavailable: HTTP ${response.status}`);
        return response.json();
      })
      .then(catalog => new Map(catalog.frames.map(entry => [entry.id, entry.source])))
      .catch(() => {
        sources = undefined;
      });
    edit({
      frame,
      anchor: card.id,
      title: card.querySelector('h3').textContent,
      route: card.querySelector('.frame-route')?.textContent,
      x,
      y,
    }, zoom.open ? document.activeElement : card.querySelector('.frame-image'));
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const message = text.value.trim();
    if (!message) {
      status.textContent = 'Введи текст замечания';
      text.focus();
      return;
    }
    const selection = selectedNote;
    const source = selection.source ?? (await sources)?.get(selection.frame);
    if (!editor.open || selectedNote !== selection) return;
    const note = {...selection, source, id: selection.id ?? crypto.randomUUID(), text: message};
    if (!store.change(records => selection.id
      ? records.map(entry => entry.id === selection.id ? note : entry)
      : [...records, note], status)) return;
    render();
    resetCopy(listDialog);
    editor.close();
  });

  deleteButton.addEventListener('click', () => {
    if (selectedNote?.id && removeNote(selectedNote.id, status)) editor.close();
  });

  editor.addEventListener('close', () => {
    if (returnFocus?.isConnected && returnFocus !== document.body) {
      returnFocus.focus({preventScroll: true});
      return;
    }
    const context = listDialog.open ? listDialog : zoom.open ? zoom : document.getElementById(selectedNote.anchor);
    const target = context && findNoteButton(context, selectedNote.id);
    (target ?? context?.querySelector('button'))?.focus({preventScroll: true});
  });

  function findNoteButton(container, noteId) {
    return [...container.querySelectorAll('[data-note-id]')].find(button => button.dataset.noteId === noteId);
  }

  toggle.addEventListener('click', () => {
    resetCopy(listDialog);
    listDialog.showModal();
  });
  copy.addEventListener('click', () => {
    const notes = store.read();
    if (!notes.length) return;
    const packet = notes.map(({id, title, frame, anchor, route, source, x, y, text: message}) => ({
      id, title, frame, anchor, url: frameURL(anchor), route, source, x, y, text: message,
    }));
    copyText(listDialog, JSON.stringify(packet, null, 2), 'Замечания скопированы');
  });

  zoomImage.addEventListener('click', event => {
    if (active && zoomCard) place(zoomCard, zoomImage, event);
  });
  zoomNote.addEventListener('click', () => place(zoomCard, zoomImage));

  function modalEditing() {
    return document.querySelector('dialog[open]:not(#zoom)');
  }

  window.addEventListener('keydown', event => {
    if (event.key === 'Control') {
      if (!event.repeat) {
        controlPressed = !controlPressed && !modalEditing() &&
          !event.altKey && !event.metaKey && !event.shiftKey;
      }
      return;
    }
    controlPressed = false;
    if (event.key === 'Escape' && active && !modalEditing()) {
      event.preventDefault();
      setActive(false);
    }
  });
  window.addEventListener('keyup', event => {
    if (event.key !== 'Control') return;
    const toggleMode = controlPressed && !event.ctrlKey && !modalEditing();
    controlPressed = false;
    if (toggleMode) setActive(!active);
  });
  window.addEventListener('pointerdown', () => { controlPressed = false; }, true);
  window.addEventListener('blur', () => { controlPressed = false; });

  store.onChange(render);
  render();

  return {
    get active() { return active; },
    place,
    showZoom(card) {
      zoomCard = card;
      renderMarkers(store.read().filter(note => note.anchor === card.id), zoomPreview);
    },
  };
}
