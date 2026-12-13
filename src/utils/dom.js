export const $ = (selector) => document.querySelector(selector);

export function toast(text) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = text;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2000);
}

export function copy(text) {
  try {
    navigator.clipboard.writeText(text).then(
      () => toast('Скопировано'),
      () => toast('Не удалось скопировать')
    );
  } catch {
    toast('Не удалось скопировать');
  }
}