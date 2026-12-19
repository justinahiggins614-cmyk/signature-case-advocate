/* ELF cloud brain backend — Cloudflare Worker, deploy-ready.
   Secrets (encrypted, never in page source):
     LLM_KEY     provider API key (required for /chat)
     SITE_TOKEN  shared token the app sends as x-elf-token (recommended)
   Vars:
     LLM_URL     OpenAI-compatible endpoint
                 default https://api.groq.com/openai/v1/chat/completions
     MODEL       default llama-3.3-70b-versatile
     ALLOWED_ORIGIN  exact origin, e.g.
                 https://justinahiggins614-cmyk.github.io
   Endpoints: GET /health, GET /capabilities, POST /chat {messages}
   The Worker never sends email, never files anything. It only thinks.
   Approval gates stay in the client + with the user. */
const MAX_BODY = 128 * 1024;
function cors(req, env) {
  const origin = req.headers.get('Origin') || '';
  const allowed = (env.ALLOWED_ORIGIN || '').trim();
  const ok = allowed && origin === allowed;
  return {
    'Access-Control-Allow-Origin': ok ? origin : 'null',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,x-elf-token',
    'Vary': 'Origin'
  };
}
function json(obj, status, headers) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: Object.assign({ 'Content-Type': 'application/json',
      'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' }, headers || {})
  });
}
function timingSafeEqual(a, b) {
  a = String(a || ''); b = String(b || '');
  if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const headers = cors(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (url.pathname === '/health')
      return json({ ok: true, service: 'elf-cloud-brain', llmConfigured: !!env.LLM_KEY }, 200, headers);
    if (url.pathname === '/capabilities')
      return json({ chat: true, model: env.MODEL || 'llama-3.3-70b-versatile',
        sendsEmail: false, filesComplaints: false,
        note: 'Thinks only. Exact-approval gate stays with the user.' }, 200, headers);
    if (url.pathname !== '/chat' || req.method !== 'POST')
      return json({ error: 'not found' }, 404, headers);
    if (env.SITE_TOKEN && !timingSafeEqual(req.headers.get('x-elf-token'), env.SITE_TOKEN))
      return json({ error: 'unauthorized' }, 401, headers);
    if (!env.LLM_KEY)
      return json({ error: 'LLM_KEY secret not set on backend' }, 503, headers);
    const raw = await req.text();
    if (raw.length > MAX_BODY) return json({ error: 'body too large' }, 413, headers);
    let body; try { body = JSON.parse(raw); } catch (e) {
      return json({ error: 'invalid json' }, 400, headers); }
    const messages = Array.isArray(body.messages) ? body.messages.slice(-16) : null;
    if (!messages || !messages.length ||
        !messages.every(m => m && ['system','user','assistant'].includes(m.role) &&
                             typeof m.content === 'string' && m.content.length <= 12000))
      return json({ error: 'invalid messages' }, 400, headers);
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 25000);
    try {
      const r = await fetch(env.LLM_URL || 'https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST', signal: ctl.signal,
        headers: { 'Content-Type': 'application/json',
                   'Authorization': 'Bearer ' + env.LLM_KEY },
        body: JSON.stringify({ model: env.MODEL || 'llama-3.3-70b-versatile',
          messages, temperature: 0.7, max_tokens: 1200 })
      });
      clearTimeout(timer);
      if (!r.ok) return json({ error: 'provider ' + r.status }, 502, headers);
      const j = await r.json();
      const text = j.choices && j.choices[0] && j.choices[0].message &&
                   j.choices[0].message.content;
      if (!text) return json({ error: 'empty provider reply' }, 502, headers);
      return json({ text, source: 'cloud' }, 200, headers);
    } catch (e) {
      clearTimeout(timer);
      return json({ error: 'provider unreachable' }, 502, headers);
    }
  }
};
