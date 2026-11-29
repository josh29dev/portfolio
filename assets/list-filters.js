for (const list of document.querySelectorAll('[data-filter-list]')) {
  const filters = list.querySelector('[data-filters]');
  const entries = [...list.querySelectorAll('[data-tags]')];
  const buttons = [...list.querySelectorAll('[data-tag]')];
  const status = filters.querySelector('[role="status"]');
  let current = '';

  for (const button of buttons) {
    button.addEventListener('click', () => {
      const tag = button.dataset.tag;
      current = current === tag ? '' : tag;
      const focusWouldDisappear = button.closest('[data-tags]');
      let count = 0;
      for (const entry of entries) {
        entry.hidden = current !== '' && !entry.dataset.tags.split(' ').includes(current);
        if (!entry.hidden) count++;
      }
      for (const control of buttons) {
        control.setAttribute('aria-pressed', String(control.dataset.tag === current));
      }
      if (focusWouldDisappear?.hidden) filters.querySelector('[aria-pressed="true"]').focus();
      status.textContent = 'Showing ' + count + ' of ' + entries.length + ' links.';
    });
  }
  filters.hidden = false;
}
