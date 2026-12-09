/* A FAKE NETWORK AT THE FUNCTION BOUNDARY — loaded into a TEST server only, with NODE_OPTIONS="--require <this file>"
   (fix round of Rules 12–14, 9 Dec 2026). The owner's rule: "Do NOT loosen the rule that refuses addresses on this
   machine, not even behind a test switch that could be set in production. Inject a fake network layer at the function
   boundary instead." So nothing in the server changes and no setting is read by it: this file, which ships in no
   server and is loaded only by the audit tests, stands in for two of node's own functions for names under
   .hati-test.example and nothing else.

   · dns.lookup — a name listed in FAKE_NET_DNS answers the addresses given there; a list of lists answers one list per
     lookup, in turn (a name that rebinds). Every other name is node's own lookup.
   · https.request — a request to such a name first asks the server's OWN `lookup` (webhookGuardedLookup, the guard under
     test, unchanged) to resolve it. Refused → the request fails as a refused socket would, and nothing is recorded as
     delivered. Approved → no socket is opened; the request is written to FAKE_NET_LOG (one JSON line: host, path,
     headers, body, the address the guard approved, the time) and answered with the status in FAKE_NET_HOSTS, after its
     delay (a slow address), its reply `bodyBytes` long if given (a destroyed reply then ends as node's does: no 'end').
   · crypto.timingSafeEqual — counted, never changed: each call adds one line to FAKE_NET_TSE (the two lengths), so a test
     can prove a key or signature path really compares in constant time by running it. */
const fs = require('node:fs');
const dns = require('node:dns');
const https = require('node:https');
const crypto = require('node:crypto');
const { EventEmitter } = require('node:events');

const SUFFIX = '.hati-test.example';
const ours = h => String(h || '').toLowerCase().endsWith(SUFFIX);
const json = v => { try { return JSON.parse(v || '{}') || {}; } catch (_) { return {}; } };
const DNS = json(process.env.FAKE_NET_DNS), HOSTS = json(process.env.FAKE_NET_HOSTS);
const LOG = process.env.FAKE_NET_LOG || '', TSE = process.env.FAKE_NET_TSE || '';
const turns = new Map();

const realLookup = dns.lookup;
dns.lookup = function fakeLookup(hostname, options, cb) {
  const done = typeof cb === 'function' ? cb : options;
  const opts = typeof cb === 'function' && options && typeof options === 'object' ? options : {};
  const h = String(hostname || '').toLowerCase();
  if (!ours(h)) return realLookup.apply(dns, arguments);
  const plan = DNS[h];
  if (!plan) return process.nextTick(done, Object.assign(new Error('getaddrinfo ENOTFOUND ' + h), { code: 'ENOTFOUND' }));
  let list = plan;
  if (Array.isArray(plan[0])) { const n = turns.get(h) || 0; turns.set(h, n + 1); list = plan[Math.min(n, plan.length - 1)]; }
  const addrs = list.map(a => ({ address: a, family: a.includes(':') ? 6 : 4 }));
  /* each answer given is written down, so a test can prove the guard really asked (and was not simply never reached) */
  if (LOG) fs.appendFileSync(LOG, JSON.stringify({ lookup: h, answer: list, at: Date.now() }) + '\n');
  process.nextTick(() => opts.all ? done(null, addrs) : done(null, addrs[0].address, addrs[0].family));
};

const realRequest = https.request;
https.request = function fakeRequest(options, cb) {
  const o = typeof options === 'string' || options instanceof URL ? new URL(options) : options || {};
  const host = String(o.hostname || o.host || '').toLowerCase();
  /* `real: true` — the name is resolved by the fake DNS (through the server's guard), but the request is node's own: a real
     socket to whatever the guard approves, so a test can prove a local listener is never reached */
  if (!ours(host) || (HOSTS[host] && HOSTS[host].real)) return realRequest.apply(https, arguments);
  const req = new EventEmitter();
  let ended = false, timer = null, gone = false;
  const fail = e => { if (gone) return; gone = true; if (timer) clearTimeout(timer); req.emit('error', e); };
  req.setTimeout = (ms, fn) => { timer = setTimeout(() => { if (!gone) fn(); }, ms); return req; };
  req.destroy = e => { fail(e || new Error('destroyed')); return req; };
  req.write = () => true;
  req.end = body => {
    if (ended) return; ended = true;
    const lookup = typeof o.lookup === 'function' ? o.lookup : dns.lookup;
    /* the server's own guard decides, exactly as it would on a real socket */
    lookup(host, {}, (err, address) => {
      if (err) return fail(Object.assign(new Error(err.message), { code: 'EREFUSED' }));
      const plan = HOSTS[host] || {};
      const at = Date.now();
      setTimeout(() => {
        if (gone) return;
        if (LOG) fs.appendFileSync(LOG, JSON.stringify({ host, path: o.path || '/', headers: o.headers || {}, body: String(body || ''), address, at, answeredAt: Date.now() }) + '\n');
        const res = new EventEmitter();
        res.statusCode = Number(plan.status) || 200;
        /* as node's own reply: once destroyed, no more data and NO 'end' — only 'close' */
        let destroyed = false;
        res.destroy = () => { if (!destroyed) { destroyed = true; process.nextTick(() => res.emit('close')); } return res; };
        gone = true; if (timer) clearTimeout(timer);
        if (typeof cb === 'function') cb(res);
        /* `bodyBytes` — a reply that long, sent in 4 KB pieces (an answer past the server's cap) */
        const reply = plan.bodyBytes ? Buffer.alloc(Number(plan.bodyBytes), 0x61) : Buffer.from('ok');
        process.nextTick(() => {
          for (let i = 0; i < reply.length && !destroyed; i += 4096) res.emit('data', reply.subarray(i, i + 4096));
          if (!destroyed) { res.emit('end'); res.emit('close'); }
        });
      }, Number(plan.delayMs) || 0);
    });
  };
  return req;
};

const realTse = crypto.timingSafeEqual;
crypto.timingSafeEqual = function countedTse(a, b) {
  if (TSE) { try { fs.appendFileSync(TSE, (a && a.length) + ',' + (b && b.length) + '\n'); } catch (_) { /* counting only */ } }
  return realTse.apply(crypto, arguments);
};
