const article = document.querySelector('.note-reading');
const menu = article.querySelector('.reader-menu');

for (const [key, value] of [['format', 'site'], ['alignment', 'justify']]) {
  const button = menu.querySelector('[data-reader="' + key + '"]');
  const storageKey = 'joshua-note-' + key;
  const update = enabled => {
    article.dataset[key] = enabled ? value : '';
    button.setAttribute('aria-pressed', String(key === 'format' ? !enabled : enabled));
  };

  try { update(localStorage.getItem(storageKey) === value); } catch {}
  button.addEventListener('click', () => {
    const enabled = article.dataset[key] !== value;
    update(enabled);
    try { localStorage.setItem(storageKey, article.dataset[key]); } catch {}
  });
}
menu.hidden = false;

const source = document.querySelector('.note-markdown');
if (source) {
  import('/assets/note-markdown.js')
    .then(({ renderMarkdown }) => renderMarkdown(source))
    .catch(error => console.warn('Using the static note content.', error));
}
