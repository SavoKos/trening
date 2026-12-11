// Trening push server: sends the "rest is over" notification to the phone at the right moment,
// also when the app is in the background or the phone is locked.
// One Durable Object per phone keeps its push subscription and one alarm for the running rest timer.
import { DurableObject } from 'cloudflare:workers';
import { encryptPayload, vapidAuth, b64uDecode } from './webpush.js';

const ORIGINS = ['https://savokos.github.io', 'http://localhost:5173'];
// push services of Apple, Google, Mozilla and Microsoft; nothing else is ever called
const PUSH_HOSTS = /(^|\.)push\.apple\.com$|^fcm\.googleapis\.com$|(^|\.)push\.services\.mozilla\.com$|(^|\.)notify\.windows\.com$/;
const ROUTES = new Set(['/sub', '/unsub', '/at', '/cancel']);

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': ORIGINS.includes(origin) ? origin : ORIGINS[0],
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
      Vary: 'Origin',
    };
    const reply = (text, status = 200) => new Response(text, { status, headers: cors });
    if (req.method === 'OPTIONS') return reply(null, 204);
    const path = new URL(req.url).pathname;
    if (req.method !== 'POST' || !ROUTES.has(path)) return reply('not found', 404);
    let body;
    try { body = JSON.parse(await req.text()); } catch { return reply('bad json', 400); }
    if (!body || typeof body.id !== 'string' || !/^[a-z0-9]{16,40}$/.test(body.id)) return reply('bad id', 400);
    const res = await env.PUSHER.get(env.PUSHER.idFromName(body.id)).handle(path, body);
    return reply(res, res === 'ok' ? 200 : 400);
  },
};

export class Pusher extends DurableObject {
  async handle(path, b) {
    const st = this.ctx.storage;
    if (path === '/sub') {
      const s = b.sub || {}, k = s.keys || {};
      let ok = false;
      try {
        const u = new URL(s.endpoint);
        // DEV=1 only in local tests (.dev.vars), for a fake push service on localhost
        ok = (u.protocol === 'https:' && PUSH_HOSTS.test(u.hostname)) || (this.env.DEV === '1' && u.protocol === 'http:' && u.hostname === 'localhost');
      } catch {}
      if (!ok) return 'bad endpoint';
      if (b64uLen(k.p256dh) !== 65 || b64uLen(k.auth) !== 16) return 'bad keys';
      await st.put('sub', { endpoint: s.endpoint, p256dh: k.p256dh, auth: k.auth });
      return 'ok';
    }
    if (path === '/unsub') {
      await st.deleteAlarm();
      await st.deleteAll();
      return 'ok';
    }
    // requests can arrive out of order: only the newest one counts
    const v = Number(b.v) || 0;
    if (v < ((await st.get('v')) || 0)) return 'ok';
    await st.put('v', v);
    if (path === '/cancel') {
      await st.deleteAlarm();
      await st.delete('msg');
      return 'ok';
    }
    const at = Number(b.at), now = Date.now();
    if (!(at > now - 5000 && at < now + 3600e3)) return 'bad time';
    await st.put('msg', {
      at,
      title: String(b.title || 'Trening').slice(0, 80),
      body: String(b.body || '').slice(0, 160),
    });
    await st.setAlarm(Math.max(at, now));
    return 'ok';
  }

  async alarm() {
    const st = this.ctx.storage;
    const [sub, msg] = [await st.get('sub'), await st.get('msg')];
    if (!sub || !msg) return;
    // a rest alarm more than a minute late is no use any more
    if (Date.now() - msg.at > 60000) { await st.delete('msg'); return; }
    const res = await sendPush(this.env, sub, JSON.stringify({ title: msg.title, body: msg.body, at: msg.at }));
    // visible with `npx wrangler tail`; only the push service's status and reason, never the subscription
    if (!res.ok) console.log('push failed', res.status, (await res.text()).slice(0, 200));
    if (res.status === 404 || res.status === 410) { await st.deleteAll(); return; } // the phone dropped this subscription
    if (res.status === 429 || res.status >= 500) throw new Error('push service ' + res.status); // alarms retry on their own
    await st.delete('msg');
  }
}

function b64uLen(s) {
  try { return typeof s === 'string' ? b64uDecode(s).length : 0; } catch { return 0; }
}

async function sendPush(env, sub, payload) {
  const body = await encryptPayload(sub.p256dh, sub.auth, new TextEncoder().encode(payload));
  const auth = await vapidAuth(new URL(sub.endpoint).origin, env.VAPID_SUBJECT, env.VAPID_PUBLIC, env.VAPID_PRIVATE);
  return fetch(sub.endpoint, {
    method: 'POST',
    headers: {
      Authorization: auth,
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      TTL: '60',
      Urgency: 'high',
    },
    body,
  });
}
