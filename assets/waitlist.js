const form = document.querySelector('.waitlist-form');
const panel = form.closest('.waitlist');
const email = form.elements.email;
const button = form.querySelector('button');
const error = panel.querySelector('#waitlist-error');
const status = panel.querySelector('#waitlist-status');

email.addEventListener('input', () => {
  email.removeAttribute('aria-invalid');
  error.textContent = '';
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (button.disabled) return;
  button.disabled = true;
  email.readOnly = true;
  error.textContent = '';
  status.textContent = 'Saving your spot…';

  try {
    const response = await fetch(form.action, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: new URLSearchParams(new FormData(form)),
      signal: AbortSignal.timeout(10000),
    });
    if (response.status === 429) {
      error.textContent = 'Too many signup attempts. Try again in a minute.';
      return;
    }
    if (response.status === 422) {
      email.setAttribute('aria-invalid', 'true');
      error.textContent = 'Please check your email address and try again.';
      email.focus();
      return;
    }
    if (!response.ok || (await response.json()).joined !== true) throw new Error('Signup failed');

    const [first, second] = panel.querySelectorAll('.waitlist-steps li');
    first.removeAttribute('aria-current');
    first.classList.add('step-complete');
    second.setAttribute('aria-current', 'step');
    form.reset();
    form.hidden = true;
    const success = panel.querySelector('.waitlist-success');
    success.hidden = false;
    success.querySelector('strong').focus();
  } catch {
    error.textContent = 'Your spot could not be confirmed. Please try again in a moment.';
  } finally {
    button.disabled = false;
    email.readOnly = false;
    status.textContent = '';
  }
});
