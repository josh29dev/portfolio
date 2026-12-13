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

const source = article.querySelector('.note-markdown');
if (source) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Load Markdown view';
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  menu.querySelector('div').append(button);
  menu.append(status);

  button.addEventListener('click', async () => {
    button.disabled = true;
    status.textContent = 'Loading Markdown view…';
    try {
      const { renderMarkdown } = await import('/assets/note-markdown.js');
      await renderMarkdown(source);
      button.textContent = 'Markdown view loaded';
      status.textContent = 'Markdown view loaded.';
    } catch (error) {
      console.warn('Using the static note content.', error);
      status.textContent = 'Could not load the Markdown view. The article is still available below.';
      button.disabled = false;
    }
  });
}
