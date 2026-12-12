const projects = new Set(['zvault', 'microask', 'survey-bot']);
const maxBodyBytes = 2048;

async function readForm(request) {
  const reader = request.body.getReader();
  const bytes = new Uint8Array(maxBodyBytes);
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (length + value.length > maxBodyBytes) {
        await reader.cancel();
        return null;
      }
      bytes.set(value, length);
      length += value.length;
    }
    return new URLSearchParams(new TextDecoder().decode(bytes.subarray(0, length)));
  } finally {
    reader.releaseLock();
  }
}

function reply(request, status, message, project) {
  const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
  if (status === 405) headers.Allow = 'POST';
  if (status === 429) headers['Retry-After'] = '60';
  if (request.headers.get('Accept') === 'application/json') {
    return Response.json({ joined: status === 200, message }, { status, headers });
  }

  headers['Content-Type'] = 'text/html; charset=utf-8';
  headers['Content-Security-Policy'] = "default-src 'none'; style-src 'self'; base-uri 'none'; frame-ancestors 'none'";
  const back = projects.has(project) ? '/projects/' + project + '/' : '/#work';
  const title = status === 200 ? 'You are on the list' : 'Waitlist signup';
  const action = status === 200 ? 'Explore more projects' : 'Back to project';
  return new Response(
    '<!doctype html><html lang="en"><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<title>' + title + '</title><link rel="stylesheet" href="/assets/site.css">' +
    '<main class="frame"><article class="reading"><h1>' + title + '</h1><p>' + message +
    '</p><a class="text-link" href="' + (status === 200 ? '/#work' : back) + '">' +
    action + '</a></article></main></html>',
    { status, headers },
  );
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/waitlist') return env.ASSETS.fetch(request);
    if (request.method !== 'POST') return reply(request, 405, 'Use a project signup form to join.');
    if (request.headers.get('Origin') !== url.origin) {
      return reply(request, 403, 'Use the signup form on this site to join.');
    }
    if (!request.body || request.headers.get('Content-Type')?.split(';')[0] !== 'application/x-www-form-urlencoded') {
      return reply(request, 415, 'Use a project signup form to join.');
    }

    let project;
    try {
      const key = request.headers.get('CF-Connecting-IP') || 'unknown-client';
      const { success } = await env.SIGNUP_LIMIT.limit({ key });
      if (!success) return reply(request, 429, 'Too many signup attempts. Try again in a minute.');

      const fields = await readForm(request);
      if (!fields) return reply(request, 413, 'The signup form was too large.');
      project = fields.get('project');
      if (!projects.has(project) || fields.get('website')) {
        return reply(request, 400, 'This signup could not be accepted.');
      }

      const email = (fields.get('email') ?? '').trim().toLowerCase();
      if (email.length > 254 || !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email)) {
        return reply(request, 422, 'Please check your email address and try again.', project);
      }

      await env.WAITLIST.prepare(
        'INSERT INTO waitlist_entries (project, email) VALUES (?, ?) ON CONFLICT (project, email) DO NOTHING',
      ).bind(project, email).run();
      return reply(request, 200, 'We will email you when early access opens.', project);
    } catch {
      return reply(request, 503, 'Your spot could not be confirmed. Please try again in a moment.', project);
    }
  },
};
