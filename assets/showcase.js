const slides = document.querySelector('.work-slides');

if (slides) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  for (const link of document.querySelectorAll('.work-index a')) {
    const slide = document.getElementById(link.hash.slice(1));
    if (!slides.contains(slide)) continue;
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      slides.scrollTo({
        left: slides.scrollLeft + slide.getBoundingClientRect().left
          - slides.getBoundingClientRect().left - slides.clientLeft,
        behavior: reducedMotion.matches ? 'instant' : 'smooth',
      });
    });
  }
}

if (slides) {
  const tabs = [...document.querySelectorAll('.work-index a')];
  const updateCurrent = () => {
    const active = Math.round(slides.scrollLeft / slides.clientWidth);
    tabs.forEach((tab, index) => {
      if (index === active) tab.setAttribute('aria-current', 'true');
      else tab.removeAttribute('aria-current');
    });
  };
  slides.addEventListener('scroll', updateCurrent, { passive: true });
  updateCurrent();
}

const status = document.querySelector('.social-status');
if (status && navigator.clipboard?.writeText) {
  for (const link of document.querySelectorAll('.social-links a')) {
    link.target = '_blank';
    link.rel = 'noopener';
    const name = link.getAttribute('aria-label');
    link.title = 'Open and copy ' + name + ' link';
    link.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(link.href);
        status.textContent = name + ' link copied.';
      } catch {
        status.textContent = 'Could not copy the ' + name + ' link.';
      }
    });
  }
}
