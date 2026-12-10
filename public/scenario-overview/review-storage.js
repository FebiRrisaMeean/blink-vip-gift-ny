export function localRecords(key) {
  function read() {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  }

  return {
    read,
    change(transform, status) {
      try {
        localStorage.setItem(key, JSON.stringify(transform(read())));
        status.textContent = '';
        return true;
      } catch {
        status.textContent = 'Не удалось сохранить изменения в этом браузере';
        return false;
      }
    },
    onChange(render) {
      window.addEventListener('storage', event => {
        if (event.key === key || event.key === null) render();
      });
    },
  };
}

export function makeButton(label, className = 'review-button') {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = label;
  return button;
}

export function resetCopy(dialog) {
  dialog.querySelector('.copy-status').textContent = '';
  const fallback = dialog.querySelector('.copy-fallback');
  fallback.hidden = true;
  fallback.value = '';
}

export async function copyText(dialog, text, success) {
  resetCopy(dialog);
  const status = dialog.querySelector('.copy-status');
  try {
    await navigator.clipboard.writeText(text);
    if (dialog.open) status.textContent = success;
  } catch {
    if (!dialog.open) return;
    const fallback = dialog.querySelector('.copy-fallback');
    status.textContent = 'Буфер обмена недоступен. Скопируй выделенный текст';
    fallback.hidden = false;
    fallback.value = text;
    fallback.focus();
    fallback.select();
  }
}
