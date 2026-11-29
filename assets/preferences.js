const choices = {
  theme: [['paper', 'Paper'], ['ink', 'Ink'], ['moss', 'Moss'], ['slate', 'Slate'], ['cloud', 'Cloud'], ['warm', 'Warm']],
  type: [['editorial', 'Editorial'], ['modern', 'Modern'], ['mono', 'Mono'], ['atkinson', 'Atkinson Hyperlegible'], ['lora', 'Lora'], ['inter', 'Inter'], ['jetbrains', 'JetBrains Mono']],
  background: [['plain', 'Plain'], ['dots', 'Dots'], ['grid', 'Grid'], ['glow', 'Glow']],
};

for (const button of document.querySelectorAll('[data-cycle]')) {
  const key = button.dataset.cycle;
  const label = { theme: 'Theme', type: 'Font', background: 'Background' }[key];
  const values = choices[key];
  const root = document.documentElement;
  let index = Math.max(0, values.findIndex(([value]) => value === root.dataset[key]));
  const setLabel = () => {
    const text = label + ': ' + values[index][1] + '. Activate to cycle.';
    button.setAttribute('aria-label', text);
    button.title = text;
  };

  setLabel();
  button.addEventListener('click', () => {
    index = (index + 1) % values.length;
    const [value, name] = values[index];
    root.dataset[key] = value;
    try { localStorage.setItem('joshua-' + key, value); } catch {}
    setLabel();
    document.querySelector('#preference-status').textContent = label + ' changed to ' + name + '.';
  });
}

for (const select of document.querySelectorAll('[data-preference]')) {
  const key = select.dataset.preference;
  const root = document.documentElement;
  const label = key === 'type' ? 'Font' : 'Theme';
  let saved;
  try { saved = localStorage.getItem('joshua-' + key); } catch {}
  if (Array.from(select.options).some(option => option.value === saved)) {
    select.value = saved;
  }
  root.dataset[key] = select.value;

  select.addEventListener('change', () => {
    root.dataset[key] = select.value;
    try { localStorage.setItem('joshua-' + key, select.value); } catch {}
    document.querySelector('#preference-status').textContent =
      label + ' changed to ' + select.selectedOptions[0].text + '.';
  });
}
