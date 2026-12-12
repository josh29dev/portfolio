const choices = {
  theme: [['paper', 'Paper'], ['ink', 'Ink'], ['moss', 'Moss'], ['slate', 'Slate'], ['cloud', 'Cloud'], ['warm', 'Warm']],
  type: [['inter', 'Inter'], ['modern', 'Manrope'], ['atkinson', 'Atkinson Hyperlegible'], ['lora', 'Lora'], ['jetbrains', 'JetBrains Mono']],
  background: [['plain', 'Plain'], ['dots', 'Dots'], ['grid', 'Grid'], ['glow', 'Glow']],
  size: [['standard', '100%'], ['large', '112.5%'], ['extra-large', '125%']],
};

const sizeControls = document.querySelector('.preferences:has([data-cycle="type"])');
if (sizeControls) {
  const sizeButton = document.createElement('button');
  sizeButton.type = 'button';
  sizeButton.dataset.cycle = 'size';
  sizeControls.append(sizeButton);
}

try {
  const size = localStorage.getItem('joshua-size');
  if (choices.size.some(([value]) => value === size)) document.documentElement.dataset.size = size;
} catch {}

for (const button of document.querySelectorAll('[data-cycle]')) {
  const key = button.dataset.cycle;
  const label = { theme: 'Theme', type: 'Font', background: 'Background', size: 'Text size' }[key];
  const values = choices[key];
  const root = document.documentElement;
  if (key === 'type' && root.dataset.type === 'mono') root.dataset.type = 'jetbrains';
  let index = Math.max(0, values.findIndex(([value]) => value === root.dataset[key]));
  const setLabel = () => {
    if (key === 'size') button.textContent = values[index][1];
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
