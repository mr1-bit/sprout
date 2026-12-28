// Sprout reminders: a Cloudflare Worker. Needs a KV binding called SUBS and an hourly cron trigger.
// Schedule: first reminder after 3 days away, then every 3 to 5 days (random),
// nothing after 14 days away. Opening the app starts the cycle again.
const DAY = 86400000;
const FIRST = 3, MIN_GAP = 3, MAX_GAP = 5, STOP = 14;
const HOURS = [10, 20]; // only send between these hours, in the user's own time zone
// Only real push services, so nobody can point the server at another site.
const PUSH_HOSTS = /^(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/;

const b64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const utf8 = s => new TextEncoder().encode(s);
const ALG = { name: 'ECDSA', namedCurve: 'P-256' };

// The signing keys are created on first use and kept in KV.
async function keys(env) {
  let k = await env.SUBS.get('vapid', 'json');
  if (!k) {
    const pair = await crypto.subtle.generateKey(ALG, true, ['sign', 'verify']);
    k = { publicKey: b64(await crypto.subtle.exportKey('raw', pair.publicKey)),
          privateKey: await crypto.subtle.exportKey('jwk', pair.privateKey) };
    await env.SUBS.put('vapid', JSON.stringify(k));
  }
  return k;
}

// A push with no payload: the app's service worker supplies the text, so nothing needs encrypting.
async function send(endpoint, k, now, subject) {
  const head = b64(utf8(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const body = b64(utf8(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 43200, sub: subject })));
  const key = await crypto.subtle.importKey('jwk', k.privateKey, ALG, false, ['sign']);
  const sig = b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, utf8(head + '.' + body)));
  return fetch(endpoint, { method: 'POST', headers: { TTL: '86400', Authorization: `vapid t=${head}.${body}.${sig}, k=${k.publicKey}` } });
}

function localHour(now, zone) {
  try { return +new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: zone }).format(now); }
  catch (e) { return new Date(now).getUTCHours(); }
}

const idFor = async endpoint => 'sub:' + b64(await crypto.subtle.digest('SHA-256', utf8(endpoint)));

export async function remind(env, now = Date.now()) {
  const k = await keys(env);
  let cursor;
  do {
    const page = await env.SUBS.list({ prefix: 'sub:', cursor });
    for (const { name } of page.keys) {
      const s = await env.SUBS.get(name, 'json');
      if (!s || !s.next || now < s.next) continue;
      if (now - s.lastActive > STOP * DAY + DAY / 2) { // half a day of grace for the quiet hours
        await env.SUBS.put(name, JSON.stringify({ ...s, next: null }));
        continue;
      }
      const hour = localHour(now, s.zone);
      if (hour < HOURS[0] || hour >= HOURS[1]) continue;
      try {
        const res = await send(s.endpoint, k, now, env.CONTACT || 'mailto:reminders@example.com');
        if (res.status === 404 || res.status === 410) { await env.SUBS.delete(name); continue; }
        if (!res.ok) { console.log('push failed', res.status, await res.text()); continue; } // retried next hour
      } catch (e) { console.log('push failed', e.message); continue; }
      const next = now + (MIN_GAP + Math.random() * (MAX_GAP - MIN_GAP)) * DAY;
      await env.SUBS.put(name, JSON.stringify({ ...s, next: next - s.lastActive > STOP * DAY ? null : next }));
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
}

export default {
  async fetch(request, env) {
    const cors = { 'Access-Control-Allow-Origin': env.ALLOW_ORIGIN || '*',
      'Access-Control-Allow-Methods': 'GET,POST,DELETE', 'Access-Control-Allow-Headers': 'Content-Type' };
    const reply = (body, status = 200) => new Response(body, { status, headers: cors });
    if (request.method === 'OPTIONS') return reply(null, 204);
    const path = new URL(request.url).pathname;
    if (request.method === 'GET' && path === '/key') return reply((await keys(env)).publicKey);
    if (path !== '/sub' && path !== '/test') return reply('Not found', 404);
    let data, url;
    try { data = await request.json(); url = new URL(data.endpoint); } catch (e) { return reply('Bad request', 400); }
    if (url.protocol !== 'https:' || !PUSH_HOSTS.test(url.hostname) || data.endpoint.length > 1000) return reply('Bad endpoint', 400);
    const id = await idFor(data.endpoint);
    if (path === '/test') { // sends one push right away, only to a device that has reminders on
      if (request.method !== 'POST') return reply('Not allowed', 405);
      if (!(await env.SUBS.get(id))) return reply('Turn reminders off and on again first', 404);
      const res = await send(data.endpoint, await keys(env), Date.now(), env.CONTACT || 'mailto:reminders@example.com');
      return res.ok ? reply('ok') : reply(`Push service said ${res.status}: ${(await res.text()).slice(0, 200)}`, 502);
    }
    if (request.method === 'DELETE') await env.SUBS.delete(id);
    else if (request.method === 'POST') {
      const now = Date.now();
      await env.SUBS.put(id, JSON.stringify({ endpoint: data.endpoint, zone: String(data.zone || 'UTC').slice(0, 60),
        lastActive: now, next: now + FIRST * DAY }));
    } else return reply('Not allowed', 405);
    return reply('ok');
  },
  async scheduled(event, env, ctx) { ctx.waitUntil(remind(env)); },
};
