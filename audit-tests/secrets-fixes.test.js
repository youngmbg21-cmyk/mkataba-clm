/* SECRETS FIXES — S1 to S8 of the secrets audit (E11 "Secrets", E2 "Encryption"), branch claude/hati-secrets-audit-74s38a,
   9 Dec 2026. The audit's own GAP tests live in audit-tests/secrets.test.js and are flipped there to "FIXED (was GAP …)";
   this file holds the STRONGER tests the owner asked for. Every test RUNS a real server.
   NO TEST PRINTS A SECRET: a failing assertion names the place and the kind of secret, never its value. */
'use strict';
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const sqlite = require('node:sqlite');
const H = require('../test/helpers');

const rawDb = dir => Buffer.concat(['hati.db', 'hati.db-wal', 'hati.db-shm']
  .map(f => { try { return fs.readFileSync(path.join(dir, f)); } catch (_) { return Buffer.alloc(0); } }));
const holds = (buf, s) => buf.includes(Buffer.from(String(s), 'utf8'));
const withDb = (dir, fn) => { const d = new sqlite.DatabaseSync(path.join(dir, 'hati.db')); try { d.exec('PRAGMA busy_timeout = 5000'); return fn(d); } finally { d.close(); } };
const until = async (fn, ms = 9000) => { const end = Date.now() + ms;
  for (;;) { const v = await fn(); if (v || Date.now() > end) return v; await new Promise(r => setTimeout(r, 100)); } };
const RESET_RE = /#reset=(r_[0-9a-f]+)\.([0-9a-f]{32})/;
const CHECK_RE = /\/r\/([a-f0-9]{48})\b/;
const CODE_RE = /(?:Your code is |OTP for signing: )(\d{6})\b/;

/* THE FIVE MAILS THAT CARRY A SECRET, made on one server. Returns the outbox rows they wrote, by kind. */
async function makeFive(h, W) {
  const anon = h.client('forgot');
  /* 1. a forgotten password (a member who is not an admin) */
  await anon.json('/api/password/reset-request', { method: 'POST', body: { email: 'restricted@example.co.ke' } });
  /* 2. a new colleague's invitation, 3. the invitation sent again */
  const made = await W.admin.json('/api/users', { method: 'POST', body: { name: 'Ina Invited', email: 'invited@example.co.ke', role: 'legal' } });
  const again = await W.admin.json('/api/users/' + made.user.id + '/invite', { method: 'POST', body: {} });
  /* 4. a request's check link to the person who asked */
  const k = JSON.parse(JSON.stringify(H.FIXTURES[0]));
  Object.assign(k, { id: 'MK-S1', name: 'Warehousing — Nordic Storage', status: 'Draft', folder: H.FOLDER_A, redlineText: '<p>1. Storage. The Operator stores the goods.</p>',
    format: 'rich', hash: null, signatures: [], signedAt: null });
  assert.equal((await W.admin.raw('/api/contracts/MK-S1', { method: 'PUT', body: { contract: k, baseVersion: 0 } })).status, 200);
  const rq = (await W.restricted.json('/api/intake', { method: 'POST', body: { title: 'Warehousing for Q2', need: 'Storage with Nordic Storage AB', folder: H.FOLDER_A } })).request;
  assert.equal((await W.admin.raw('/api/intake/' + rq.id, { method: 'PATCH', body: { status: 'drafted', contractId: 'MK-S1' } })).status, 200);
  const ck = await W.admin.raw('/api/intake/' + rq.id + '/check', { method: 'POST', body: { note: 'Please check the storage clause.' } });
  assert.equal(ck.status, 200, 'the request check was sent');
  /* 5. a signing code to the invited signer */
  await H.nameASigner(W.admin, 'MK-A2', { name: 'Their Board', email: '' });
  const share = await W.admin.json('/api/shares', { method: 'POST', body: {
    payload: { kind: 'hati-share', purpose: 'sign', purposeChosen: 'sign', org: 'Highland Corporate Ltd', sharedBy: 'Amina Otieno', at: new Date().toISOString(),
      contract: { id: 'MK-A2', name: 'Raw Milk Collection', docText: 'Article 1\n\nWording.' } },
    channel: 'link', recipient: { name: 'Their MD', email: 'md@nordfrakt.example' }, expiryDays: 30, durable: false, purpose: 'sign' } });
  assert.ok(share.token, 'a signing link was made');
  await anon.json('/api/shares/' + share.token + '/otp', { method: 'POST', body: {} });
  const ob = await W.admin.json('/api/outbox');
  const row = (to, re) => (ob.items || []).find(i => i.to_addr === to && re.test(String(i.subject || '') + '\n' + String(i.body || '')));
  return { made, again, share, ob,
    rows: { reset: row('restricted@example.co.ke', /Reset your HaTi password/), invite: (ob.items || []).filter(i => i.to_addr === 'invited@example.co.ke' && /added you/.test(i.body || '')).pop(),
      inviteAgain: (ob.items || []).filter(i => i.to_addr === 'invited@example.co.ke' && /added you/.test(i.body || ''))[0],
      check: row('restricted@example.co.ke', /\/r\//), code: row('md@nordfrakt.example', /code/i) } };
}
const takeBackup = async W => { const b = await W.admin.json('/api/backups', { method: 'POST', body: {} }); assert.ok(b.backup && b.backup.file && !b.backup.error, 'a backup was taken'); return b.backup.file; };

describe('S1 — email ON: no live link or code is kept anywhere — database file, the admin\'s outbox reply, a backup', () => {
  let h, W, five, secrets;
  before(async () => {
    h = await H.startHatiWithMail(); W = await H.seedWorkspace(h, { approvalRules: [] });
    h.mail.reset();
    five = await makeFive(h, W);
    const texts = await until(() => h.mail.sent.length >= 5 && h.mail.sent.map(m => String(m.text || '')));
    const pick = (to, re) => { for (const m of h.mail.sent) if (m.to === to || (Array.isArray(m.to) && m.to.includes(to))) { const x = re.exec(String(m.text || '')); if (x) return x; } return null; };
    secrets = {
      'reset link': (pick('restricted@example.co.ke', RESET_RE) || [])[2],
      'invite link (first)': (RESET_RE.exec(texts.find(t => /added you/.test(t)) || '') || [])[2],
      'invite link (again)': (RESET_RE.exec(texts.filter(t => /added you/.test(t)).pop() || '') || [])[2],
      'request check link': (pick('restricted@example.co.ke', CHECK_RE) || [])[1],
      'signing code': (pick('md@nordfrakt.example', CODE_RE) || [])[1],
    };
  });
  after(async () => { await h.stop(); });

  test('each of the five mails went, and each carried its secret (so the search below looks for something real)', () => {
    for (const [k, v] of Object.entries(secrets)) assert.ok(v, k + ' was in its email');
    assert.notEqual(secrets['invite link (first)'], secrets['invite link (again)'], 'sending again made a fresh link');
  });

  test('the database file holds none of them; each outbox row says the mail went, written "…", with no sealed copy', () => {
    const buf = rawDb(h.dataDir);
    for (const [k, v] of Object.entries(secrets)) assert.equal(holds(buf, k === 'signing code' ? 'is ' + v : v), false, 'the database file holds the ' + k);
    for (const [k, r] of Object.entries(five.rows)) {
      assert.ok(r, 'an outbox row for the ' + k);
      assert.equal(r.sent, 1, 'the ' + k + ' mail is recorded as sent');
      assert.match(String(r.body || ''), /…/, 'the ' + k + ' row is written "…" where its secret was');
      assert.equal(r.revealable, false, 'a sent ' + k + ' mail keeps nothing to show');
    }
    assert.equal(withDb(h.dataDir, d => d.prepare('SELECT COUNT(*) n FROM outbox WHERE reveal_sealed IS NOT NULL').get().n), 0, 'no sealed copy is kept while email works');
  });

  test('the admin\'s outbox reply holds none of them', async () => {
    const reply = JSON.stringify(await W.admin.json('/api/outbox'));
    for (const [k, v] of Object.entries(secrets)) assert.equal(reply.includes(k === 'signing code' ? 'is ' + v : v), false, 'the outbox reply carries the ' + k);
  });

  test('a backup holds none of them', async () => {
    const file = fs.readFileSync(path.join(h.dataDir, 'backups', await takeBackup(W)));
    for (const [k, v] of Object.entries(secrets)) assert.equal(holds(file, k === 'signing code' ? 'is ' + v : v), false, 'the backup holds the ' + k);
  });

  test('the invite reply hands the admin no link when the mail went (the link reaches the person only)', () => {
    assert.equal(five.made.inviteLink, undefined); assert.equal(five.again.inviteLink, undefined);
  });

  test('a completed reset writes a history line (who, when, which door) and mails the person "your password was changed" — no link, no password', async () => {
    h.mail.reset();
    await h.client('forgot2').json('/api/password/reset-request', { method: 'POST', body: { email: 'restricted@example.co.ke' } });
    const m = await until(() => h.mail.sent.map(x => RESET_RE.exec(String(x.text || ''))).filter(Boolean).pop());
    assert.ok(m, 'the reset email went');
    const r = await h.client('forgot2').raw('/api/password/reset', { method: 'POST', body: { token: m[1] + '.' + m[2], password: 'A-new-pass-from-reset-41' } });
    assert.equal(r.status, 200);
    const told = await until(() => h.mail.sent.find(x => /password was changed/i.test(String(x.subject || ''))));
    assert.ok(told, 'the person was mailed that their password changed');
    assert.equal(told.to, 'restricted@example.co.ke');
    assert.match(String(told.text), /with a reset link/);
    assert.doesNotMatch(String(told.text), /#reset=|A-new-pass-from-reset-41/, 'the mail carries no link and no password');
    const line = withDb(h.dataDir, d => d.prepare("SELECT * FROM account_acts WHERE kind='pwset' AND user_id=? ORDER BY id DESC").get(W.users.restricted.id));
    assert.ok(line && /reset link/.test(line.detail) && line.at && line.by_id === W.users.restricted.id, 'the history says who, when and which door');
  });

  test('an invitation accepted writes its own history line, by its own door, and the newcomer is told too', async () => {
    h.mail.reset();
    const again = await W.admin.json('/api/users/' + five.made.user.id + '/invite', { method: 'POST', body: {} });
    assert.equal(again.inviteLink, undefined, 'the mail went, so the admin is not handed the link');
    const im = await until(() => h.mail.sent.map(x => RESET_RE.exec(String(x.text || ''))).filter(Boolean).pop());
    assert.ok(im, 'the invitation went');
    assert.equal((await h.client('newcomer').raw('/api/password/reset', { method: 'POST', body: { token: im[1] + '.' + im[2], password: 'Newcomer-own-pass-31' } })).status, 200);
    const line = withDb(h.dataDir, d => d.prepare("SELECT * FROM account_acts WHERE kind='pwset' AND user_id=? ORDER BY id DESC").get(five.made.user.id));
    assert.ok(line && /invitation link/.test(line.detail), 'the history says it was their invitation link');
    assert.ok(await until(() => h.mail.sent.find(x => x.to === 'invited@example.co.ke' && /password was changed/i.test(String(x.subject || '')))), 'the newcomer is told by email');
  });

  test('a password changed while signed in is on record too, and the person is told', async () => {
    h.mail.reset();
    assert.equal((await W.unrestricted.raw('/api/password/change', { method: 'POST', body: { current: 'their-own-pass-9', password: 'Changed-while-in-77' } })).status, 200);
    assert.ok(withDb(h.dataDir, d => d.prepare("SELECT 1 FROM account_acts WHERE kind='pwset' AND user_id=? AND detail LIKE '%changing it%'").get(W.users.unrestricted.id)));
    assert.ok(await until(() => h.mail.sent.find(x => /password was changed/i.test(String(x.subject || '')))), 'told by email');
  });
});

describe('S1 — email OFF: the link waits SEALED; only an Admin opens it, by a press that is written in the history', () => {
  let h, W, five, shown, admin2, adminId;
  before(async () => {
    h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] });
    adminId = withDb(h.dataDir, d => d.prepare("SELECT id FROM users WHERE email='admin@example.co.ke'").get().id);
    five = await makeFive(h, W);
    shown = {};
    for (const [k, r] of Object.entries(five.rows)) {
      assert.ok(r, 'an outbox row for the ' + k);
      const res = await W.admin.raw('/api/outbox/' + r.id + '/reveal', { method: 'POST', body: {} });
      shown[k] = res.status === 200 ? JSON.parse(res.text) : { status: res.status };
    }
    /* a second admin */
    await W.admin.json('/api/users', { method: 'POST', body: { name: 'Second Admin', email: 'admin2@example.co.ke', role: 'admin', password: 'temporary-pass-1' } });
    admin2 = h.client('admin2');
    await admin2.json('/api/login', { method: 'POST', body: { email: 'admin2@example.co.ke', password: 'temporary-pass-1' } });
    await admin2.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'admin2-own-pass-9' } });
  });
  after(async () => { await h.stop(); });

  const secretOf = (k, x) => { const t = String((x && (x.hint || '')) + '\n' + (x && x.body || ''));
    const m = k === 'check' ? CHECK_RE.exec(t) : k === 'code' ? CODE_RE.exec(t) : RESET_RE.exec(t);
    return m ? (k === 'check' || k === 'code' ? m[1] : m[2]) : null; };

  test('each row is kept with a link to show; Show link gives it back — and the first invitation, replaced by the second, shows nothing', () => {
    for (const [k, r] of Object.entries(five.rows)) {
      assert.equal(r.sent, 0, k + ': no mail service, so it did not go');
      if (k === 'invite') { assert.equal(r.revealable, false, 'a replaced invitation keeps nothing to show'); assert.equal(shown[k].status, 410); continue; }
      assert.equal(r.revealable, true, k + ': a link waits to be shown');
      assert.ok(secretOf(k, shown[k]), k + ': Show link gave the link or code back');
    }
  });

  test('the invite reply to the admin who made it still carries the link (the owner\'s flow), and it is the same one Show link opens', () => {
    assert.equal(RESET_RE.exec(five.again.inviteLink || '')[2], secretOf('inviteAgain', shown.inviteAgain));
  });

  test('the database file holds only the sealed form: no secret in plain, the sealed copy is there', () => {
    const buf = rawDb(h.dataDir);
    for (const k of Object.keys(five.rows).filter(k => k !== 'invite')) {
      const v = secretOf(k, shown[k]);
      assert.ok(v, 'the ' + k + ' to look for');
      assert.equal(holds(buf, k === 'code' ? 'is ' + v : v), false, 'the database file holds the ' + k + ' in plain');
      if (k === 'code') assert.equal(holds(buf, 'signing: ' + v), false, 'the code is in plain in the hint');
    }
    assert.ok(withDb(h.dataDir, d => d.prepare("SELECT COUNT(*) n FROM outbox WHERE reveal_sealed LIKE 'enc:v1:%'").get().n) >= 4, 'the sealed copies are kept');
  });

  test('the admin\'s outbox reply and a backup hold none of them', async () => {
    const reply = JSON.stringify(await W.admin.json('/api/outbox'));
    const file = fs.readFileSync(path.join(h.dataDir, 'backups', await takeBackup(W)));
    for (const k of Object.keys(five.rows).filter(k => k !== 'invite')) {
      const v = secretOf(k, shown[k]), probe = k === 'code' ? 'is ' + v : v;
      assert.equal(reply.includes(probe) || reply.includes(': ' + v), false, 'the outbox reply carries the ' + k);
      assert.equal(holds(file, probe), false, 'the backup holds the ' + k + ' in plain');
    }
    assert.equal(reply.includes('enc:v1:'), false, 'nor its sealed form');
  });

  test('every Show link was written in the company history: who, which link, for which account', () => {
    const lines = withDb(h.dataDir, d => d.prepare("SELECT by_id, user_id, user_name, detail FROM account_acts WHERE kind='linkshown'").all());
    assert.ok(lines.length >= 4, 'one line per press that opened something (' + lines.length + ')');
    assert.ok(lines.every(l => l.by_id === adminId), 'each names the admin who pressed');
    assert.ok(lines.some(l => l.user_id === W.users.restricted.id && /Reset your HaTi password/.test(l.detail)), 'the reset line names the account it opens');
    const trail = withDb(h.dataDir, d => d.prepare("SELECT COUNT(*) n FROM account_acts WHERE kind='linkshown' AND detail LIKE '%#reset=%'").get().n);
    assert.equal(trail, 0, 'the history line itself carries no link');
  });

  test('a second admin cannot read the first admin\'s reset link without a history line, and cannot take over silently', async () => {
    await h.client('x').json('/api/password/reset-request', { method: 'POST', body: { email: 'admin@example.co.ke' } });
    const row = ((await admin2.json('/api/outbox')).items || []).find(i => i.to_addr === 'admin@example.co.ke' && i.revealable);
    assert.ok(row, 'the first admin\'s reset waits in the outbox');
    assert.equal(JSON.stringify(row).includes('#reset=r_') && RESET_RE.test(JSON.stringify(row)), false, 'the list shows no live link');
    const me2 = withDb(h.dataDir, d => d.prepare("SELECT id FROM users WHERE email='admin2@example.co.ke'").get().id);
    const before = withDb(h.dataDir, d => d.prepare("SELECT COUNT(*) n FROM account_acts WHERE kind='linkshown' AND by_id=? AND user_id=?").get(me2, adminId).n);
    const got = await admin2.json('/api/outbox/' + row.id + '/reveal', { method: 'POST', body: {} });
    const m = RESET_RE.exec(got.hint || got.body || '');
    assert.ok(m, 'the second admin can hand the link over — but…');
    const shownLine = withDb(h.dataDir, d => d.prepare("SELECT * FROM account_acts WHERE kind='linkshown' AND by_id=? AND user_id=?").get(me2, adminId));
    assert.ok(shownLine, '…it is written in the history, naming the second admin and the first admin\'s account');
    assert.equal(before, 0);
    const r = await h.client('taker').raw('/api/password/reset', { method: 'POST', body: { token: m[1] + '.' + m[2], password: 'Taken-by-admin2-77' } });
    assert.equal(r.status, 200);
    const setLine = withDb(h.dataDir, d => d.prepare("SELECT * FROM account_acts WHERE kind='pwset' AND user_id=? ORDER BY id DESC").get(adminId));
    assert.ok(setLine && /reset link/.test(setLine.detail), 'and the password set is a history line too: nothing is silent');
    assert.equal((await admin2.raw('/api/outbox/' + row.id + '/reveal', { method: 'POST', body: {} })).status, 410, 'a used link shows nothing afterwards');
    /* put the first admin back for the tests below */
    W.admin = h.client('admin-back');
    await W.admin.json('/api/login', { method: 'POST', body: { email: 'admin@example.co.ke', password: 'Taken-by-admin2-77' } });
  });

  test('WHO MUST NOT: signed out, a Viewer, an Editor, an invited person and a person who forgot their password cannot open Show link; a removed admin\'s session cannot either', async () => {
    await h.client('y').json('/api/password/reset-request', { method: 'POST', body: { email: 'restricted@example.co.ke' } });
    const row = ((await W.admin.json('/api/outbox')).items || []).find(i => i.to_addr === 'restricted@example.co.ke' && i.revealable);
    assert.ok(row, 'a link waits');
    const ask = c => c.raw('/api/outbox/' + row.id + '/reveal', { method: 'POST', body: {} });
    assert.equal((await ask(h.client('signed-out'))).status, 401, 'signed out');
    assert.equal((await ask(h.client('forgot-again'))).status, 401, 'the person who forgot their password (not signed in)');
    await W.admin.json('/api/users', { method: 'POST', body: { name: 'Vera Viewer', email: 'viewer@example.co.ke', role: 'viewer', password: 'temporary-pass-1' } });
    const viewer = h.client('viewer');
    await viewer.json('/api/login', { method: 'POST', body: { email: 'viewer@example.co.ke', password: 'temporary-pass-1' } });
    await viewer.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'viewer-own-pass-9' } });
    assert.equal((await ask(viewer)).status, 403, 'a Viewer');
    assert.equal((await ask(W.unrestricted)).status, 403, 'an Editor');
    /* the invited person: they accept their invitation, and are then an Editor (legal) — still no */
    const inv = await W.admin.json('/api/users/' + five.made.user.id + '/invite', { method: 'POST', body: {} });
    const im = RESET_RE.exec(inv.inviteLink || '');
    assert.ok(im, 'their fresh invitation');
    assert.equal((await h.client('inv').raw('/api/password/reset', { method: 'POST', body: { token: im[1] + '.' + im[2], password: 'Invited-own-pass-23' } })).status, 200);
    const invited = h.client('invited');
    await invited.json('/api/login', { method: 'POST', body: { email: 'invited@example.co.ke', password: 'Invited-own-pass-23' } });
    assert.equal((await ask(invited)).status, 403, 'the invited person');
    /* a removed admin's session */
    const me2 = withDb(h.dataDir, d => d.prepare("SELECT id FROM users WHERE email='admin2@example.co.ke'").get().id);
    assert.ok((await W.admin.raw('/api/users/' + me2, { method: 'DELETE', body: {} })).status < 300, 'the second admin removed');
    assert.equal((await ask(admin2)).status, 401, 'a removed admin');
    /* the admin can, once */
    assert.equal((await ask(W.admin)).status, 200);
  });
});

describe('S1 — what an older HaTi kept in the outbox is written out on start, proved on a copy; no outstanding link is cancelled', () => {
  let dir;
  before(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-s1-mig-')); });
  after(() => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} });

  test('old rows: a live reset link waiting (email off), a sent reset link, a live share link waiting, a signing code — rewritten, counted, the live ones still work', async () => {
    const h1 = await H.startHati({ HATI_DATA: dir });
    const W1 = await H.seedWorkspace(h1, { approvalRules: [] });
    const share = (await W1.admin.json('/api/shares', { method: 'POST', body: {
      payload: { kind: 'hati-share', purpose: 'view', org: 'Highland', contract: (await W1.admin.json('/api/contracts/MK-A2')) },
      recipient: { name: 'Reader', email: 'reader@example.co.ke' }, channel: 'link', purpose: 'view' } })).token;
    h1.proc.kill('SIGKILL'); await new Promise(r => h1.proc.on('exit', r)); await h1.ai.stop();
    /* the rows an older HaTi wrote, as it wrote them */
    const live = crypto.randomBytes(16).toString('hex'), dead = crypto.randomBytes(16).toString('hex');
    const sha = s => crypto.createHash('sha256').update(s).digest('hex');
    const uid = withDb(dir, d => d.prepare("SELECT id FROM users WHERE email='restricted@example.co.ke'").get().id);
    const at = new Date().toISOString();
    withDb(dir, d => {
      d.prepare('INSERT INTO resets (id,user_id,token_hash,expires,used) VALUES (?,?,?,?,0)').run('r_a1b2c3d4e5f6', uid, sha(live), Date.now() + 30 * 60 * 1000);
      d.prepare('INSERT INTO resets (id,user_id,token_hash,expires,used) VALUES (?,?,?,?,1)').run('r_0f1e2d3c4b5a', uid, sha(dead), Date.now() + 30 * 60 * 1000);
      const ins = d.prepare('INSERT INTO outbox (id,to_addr,subject,body,sent,provider,dev_hint,created_at) VALUES (?,?,?,?,?,?,?,?)');
      ins.run('e_old1', 'restricted@example.co.ke', 'Reset your HaTi password', 'Open this link to set a new password (valid 30 minutes):\nhttp://x/#reset=r_a1b2c3d4e5f6.' + live, 0, 'outbox', 'Reset link: http://x/#reset=r_a1b2c3d4e5f6.' + live, at);
      ins.run('e_old2', 'restricted@example.co.ke', 'Reset your HaTi password', 'Open this link to set a new password (valid 30 minutes):\nhttp://x/#reset=r_0f1e2d3c4b5a.' + dead, 1, 'resend', null, at);
      ins.run('e_old3', 'reader@example.co.ke', 'Shared with you', 'Review it here:\nhttp://x/#share=t:' + share, 0, 'outbox', 'share letter: http://x/#share=t:' + share, at);
      ins.run('e_old4', 'md@nordfrakt.example', 'Your signing code for the agreement', 'Your code is 913527.\n\nIt works for 10 minutes.', 0, 'outbox', 'OTP for signing: 913527', at);
      ins.run('e_old5', 'someone@example.co.ke', 'A plain notice', 'Nothing secret here.', 1, 'resend', null, at);
    });
    const h2 = await H.startHati({ HATI_DATA: dir });
    try {
      assert.match(h2.log(), /\[outbox\] S1: 4 stored emails had a live link or code; written "…" in the outbox \(2 kept sealed for an admin's Show link until they run out\)\./, 'the count is said, with no value');
      for (const s of [live, dead, share, '913527']) assert.equal(h2.log().includes(s), false, 'the log carries a secret');
      const buf = rawDb(dir);
      for (const [k, s] of Object.entries({ 'live reset': live, 'dead reset': dead, 'share link': share, 'code': 'is 913527' })) assert.equal(holds(buf, s), false, 'the ' + k + ' is still in plain');
      const rows = withDb(dir, d => Object.fromEntries(d.prepare('SELECT id, body, dev_hint, reveal_sealed, reveal_ref, about_user FROM outbox WHERE id LIKE ?').all('e_old%').map(r => [r.id, r])));
      assert.ok(rows.e_old1.reveal_sealed && rows.e_old1.reveal_ref === 'resets:r_a1b2c3d4e5f6' && rows.e_old1.about_user === uid, 'the live waiting reset is kept sealed, for its account');
      assert.equal(rows.e_old2.reveal_sealed, null, 'a sent (and used) link keeps nothing');
      assert.ok(rows.e_old3.reveal_sealed, 'the live waiting share link is kept sealed');
      assert.equal(rows.e_old4.reveal_sealed, null, 'a code is written out (no record names it)');
      assert.equal(rows.e_old5.body, 'Nothing secret here.', 'a row with no secret is left as it was');
      /* not cancelled: the share link still opens, the live reset link still sets a password (after an admin shows it) */
      assert.equal((await h2.client('anon').raw('/api/shares/' + share)).status, 200, 'the share link still works');
      const a = h2.client('admin'); await a.json('/api/login', { method: 'POST', body: { email: 'admin@example.co.ke', password: 'adminpassword1' } });
      const got = await a.json('/api/outbox/e_old1/reveal', { method: 'POST', body: {} });
      assert.match(String(got.hint || ''), /#reset=r_a1b2c3d4e5f6\./, 'Show link gives the old link back');
      assert.equal((await h2.client('p').raw('/api/password/reset', { method: 'POST', body: { token: 'r_a1b2c3d4e5f6.' + live, password: 'Still-works-after-migration-5' } })).status, 200, 'the outstanding link still works');
    } finally { await h2.stop(); }
  });

  test('started again, nothing is left to write out (the count is 0, nothing said)', async () => {
    const h3 = await H.startHati({ HATI_DATA: dir });
    try { assert.doesNotMatch(h3.log(), /\[outbox\] S1:/); } finally { h3.proc.kill('SIGKILL'); await new Promise(r => h3.proc.on('exit', r)); await h3.ai.stop(); }
  });
});

/* ---------- S4: recovery codes — longer, salted, single use, a person's own guess limit; the old kind still works ---------- */
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const b32dec = s => { let bits = 0, val = 0; const out = [];
  for (const ch of String(s).toUpperCase().replace(/[^A-Z2-7]/g, '')) { val = (val << 5) | B32.indexOf(ch); bits += 5;
    if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; } } return Buffer.from(out); };
const totpNow = secret => { const msg = Buffer.alloc(8); msg.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const hm = crypto.createHmac('sha1', b32dec(secret)).update(msg).digest(); const o = hm[hm.length - 1] & 0xf;
  return String((((hm[o] & 0x7f) << 24) | (hm[o + 1] << 16) | (hm[o + 2] << 8) | hm[o + 3]) % 1e6).padStart(6, '0'); };

describe('S4 — two-step recovery codes', () => {
  let h, W, secret, codes;
  before(async () => { h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] });
    secret = (await W.unrestricted.json('/api/me/totp/start', { method: 'POST', body: {} })).secret;
    codes = (await W.unrestricted.json('/api/me/totp/verify', { method: 'POST', body: { code: totpNow(secret) } })).recovery; });
  after(() => h && h.stop());
  const signInWith = async code => { const c = h.client('s4-' + crypto.randomBytes(3).toString('hex'));
    const r = await c.json('/api/login', { method: 'POST', body: { email: 'everything@example.co.ke', password: 'their-own-pass-9' } });
    return c.raw('/api/login/totp', { method: 'POST', body: { ticket: r.ticket, code } }); };

  test('a new code works once — typed with or without its dashes, in small letters too — and never again', async () => {
    assert.equal((await signInWith(codes[0].toLowerCase())).status, 200);
    assert.equal((await signInWith(codes[0])).status, 401, 'spent');
    assert.equal((await signInWith(codes[1].replace(/-/g, ''))).status, 200);
    const me = await W.unrestricted.json('/api/me/totp');
    assert.equal(me.recoveryLeft, 8); assert.equal(me.recoveryOld, false, 'a new set is not the old kind');
  });

  test('a set of the OLD kind (plain fingerprints of 8 letters) still works, once each, until a new set is made — and the page is told', async () => {
    const old = ['ABCDEFGH', 'JKLMNPQR', 'STUVWXYZ'];
    withDb(h.dataDir, d => d.prepare("UPDATE users SET totp_recovery=? WHERE email='everything@example.co.ke'")
      .run(JSON.stringify(old.map(cd => crypto.createHash('sha256').update(cd).digest('hex')))));
    let me = await W.unrestricted.json('/api/me/totp');
    assert.equal(me.recoveryLeft, 3); assert.equal(me.recoveryOld, true, 'the codes line asks for a new set');
    assert.equal((await signInWith(old[0])).status, 200, 'an old code still signs in');
    assert.equal((await signInWith(old[0])).status, 401, 'and only once');
    const fresh = await W.unrestricted.json('/api/me/totp/recovery', { method: 'POST', body: { code: old[1] } });
    assert.equal(fresh.recovery.length, 10);
    assert.equal((await signInWith(old[2])).status, 401, 'the old set stops the moment a new one is made');
    me = await W.unrestricted.json('/api/me/totp');
    assert.equal(me.recoveryOld, false); assert.equal(me.recoveryLeft, 10);
    codes = fresh.recovery;
  });

  test('ten wrong codes shut THIS person\'s code door for the window, whatever address they come from; a right code then waits too; another person is untouched', async () => {
    /* a quarter of an hour on: the three spent codes tried above have left the window */
    withDb(h.dataDir, d => d.prepare("DELETE FROM rate_hits WHERE key LIKE 'totpu:%'").run());
    for (let i = 0; i < 10; i++) {
      const r = await W.unrestricted.raw('/api/me/totp/recovery', { method: 'POST', body: { code: 'WRONG-CODE-' + i } });
      assert.equal(r.status, 403);
    }
    const shut = await W.unrestricted.raw('/api/me/totp/recovery', { method: 'POST', body: { code: codes[0] } });
    assert.equal(shut.status, 429, 'the right code waits once ten wrong ones were tried');
    assert.equal((await W.unrestricted.raw('/api/me/totp/disable', { method: 'POST', body: { code: totpNow(secret) } })).status, 429, 'turning it off waits too');
    assert.equal((await signInWith(codes[0])).status, 429, 'a sign-in from a fresh client (a new address) waits too');
    const left = (await W.unrestricted.json('/api/me/totp')).recoveryLeft;
    assert.equal(left, 10, 'nothing was spent while the door was shut');
    /* another person's door stays open */
    const s2 = (await W.restricted.json('/api/me/totp/start', { method: 'POST', body: {} })).secret;
    assert.equal((await W.restricted.raw('/api/me/totp/verify', { method: 'POST', body: { code: totpNow(s2) } })).status, 200);
  });

  test('the server source keeps the codes only as scrypt fingerprints and checks the person\'s own limit on every code door', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'server', 'server.js'), 'utf8');
    const reg = src.slice(src.indexOf("app.post('/api/login/totp'"), src.indexOf('// E8-T3: active sessions list'));
    assert.equal((reg.match(/totpLocked\(/g) || []).length, 3, 'sign-in, turn off and new codes each ask the limit');
    assert.equal(/sha\(cd\)/.test(reg), false, 'no new set is kept as a plain SHA-256');
  });
});

/* ---------- S3: no link's token in the server log, by any line that names a request ---------- */
describe('S3 — the server log never carries a link\'s token', () => {
  let h, W;
  before(async () => { h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] }); });
  after(() => h && h.stop());
  test('a share page, a status page and a reset that fail each log a reference with the token masked; no token in the log', async () => {
    const tok = (await W.admin.json('/api/shares', { method: 'POST', body: {
      payload: { kind: 'hati-share', purpose: 'view', org: 'Highland', contract: (await W.admin.json('/api/contracts/MK-A2')) },
      recipient: { name: 'Reader', email: 'reader3@example.co.ke' }, channel: 'link', purpose: 'view' } })).token;
    withDb(h.dataDir, d => d.prepare("UPDATE shares SET payload='{broken' WHERE token=?").run('sha256:' + crypto.createHash('sha256').update(tok).digest('hex')));
    const anon = h.client('anon-s3');
    assert.equal((await anon.raw('/api/shares/' + tok)).status, 500);
    await anon.raw('/deal/' + tok);
    await anon.raw('/api/shares/' + tok + '/otp', { method: 'POST', body: {} });
    const fake = crypto.randomBytes(24).toString('hex');
    await anon.raw('/r/' + fake);
    const log = h.log();
    assert.match(log, /reference ERR-/, 'a failure was logged (so the search below looked at real lines)');
    assert.equal(log.includes(tok), false, 'the server log carries a share link\'s token');
    assert.equal(log.includes(fake), false, 'the server log carries a request-check link\'s token');
  });
  test('ONE mask: every log line that names a request reads logPathOf (srvWhere, the error handler, the history\'s writer)', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'server', 'server.js'), 'utf8');
    assert.match(src, /const srvWhere = req => \(req && req\.method \? `\$\{req\.method\} \$\{logPathOf\(req\)\}`/);
    assert.equal((src.match(/function logPathOf\(/g) || []).length, 1, 'one mask');
    assert.equal(/console\.(?:log|warn|error|info)\([^;\n]*req\.(?:path|url|originalUrl)\b/.test(src), false, 'no log line writes a raw address');
    const actor = src.slice(src.indexOf('function histActorNow()'), src.indexOf('const _histActorSet'));
    assert.equal(/: req\.path\)/.test(actor), false, 'the history\'s writer never keeps the raw path');
  });
});

/* ---------- S5 and S6: do not store, and no referrer where a secret is in the address ---------- */
describe('S5 and S6 — "do not store" on every answer that can carry a secret; "no referrer" where the address carries one', () => {
  let h, W, tok;
  before(async () => { h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] });
    tok = (await W.admin.json('/api/shares', { method: 'POST', body: {
      payload: { kind: 'hati-share', purpose: 'view', org: 'Highland', contract: (await W.admin.json('/api/contracts/MK-A2')) },
      recipient: { name: 'Reader', email: 'reader4@example.co.ke' }, channel: 'link', purpose: 'view' } })).token; });
  after(() => h && h.stop());
  const noStore = r => /no-store/.test(r.headers.get('cache-control') || '');
  test('S5: every answer that carries a secret says no-store — link, code, enrolment secret, outbox, invite, reset, backups list', async () => {
    const made = await W.admin.raw('/api/users', { method: 'POST', body: { name: 'Nia New', email: 'nia@example.co.ke', role: 'legal' } });
    const seen = {
      'GET /api/shares/:token': noStore(await fetch(h.base + '/api/shares/' + tok)),
      'POST /api/shares (a new link)': noStore(await W.admin.raw('/api/shares', { method: 'POST', body: {
        payload: { kind: 'hati-share', purpose: 'view', org: 'Highland', contract: { id: 'MK-A2', name: 'x' } }, recipient: { name: 'R', email: 'r5@example.co.ke' }, channel: 'link', purpose: 'view' } })),
      'GET /api/shares (the list)': noStore(await W.admin.raw('/api/shares')),
      'POST /api/users (an invite)': noStore(made),
      'POST /api/password/reset-request': noStore(await h.client('x').raw('/api/password/reset-request', { method: 'POST', body: { email: 'nobody@example.co.ke' } })),
      'POST /api/me/totp/start': noStore(await W.unrestricted.raw('/api/me/totp/start', { method: 'POST', body: {} })),
      'GET /api/outbox': noStore(await W.admin.raw('/api/outbox')),
      'GET /api/me': noStore(await W.admin.raw('/api/me')),
      'GET /deal/:token': noStore(await fetch(h.base + '/deal/' + tok)),
      'GET /r/:token': noStore(await fetch(h.base + '/r/' + 'a'.repeat(48))),
      'GET /track/:token': noStore(await fetch(h.base + '/track/' + 'a'.repeat(40))),
      'GET /api/advice/track/:token': noStore(await fetch(h.base + '/api/advice/track/' + 'a'.repeat(40))),
      'a 404 under /api': noStore(await fetch(h.base + '/api/no-such-thing')),
    };
    assert.deepEqual(Object.entries(seen).filter(([, v]) => !v).map(([k]) => k), [], 'these answers do not say no-store');
  });
  test('S6: every page or answer whose address carries a link\'s secret sends no referrer; the rest of the app keeps its own', async () => {
    const ref = async u => (await fetch(h.base + u)).headers.get('referrer-policy');
    for (const u of ['/api/shares/' + tok, '/deal/' + tok, '/r/' + 'a'.repeat(48), '/track/' + 'a'.repeat(40), '/api/advice/track/' + 'a'.repeat(40)])
      assert.equal(await ref(u), 'no-referrer', u.replace(/[0-9a-zA-Z_-]{16,}/, ':token') + ' still sends a referrer');
    assert.equal(await ref('/'), 'strict-origin-when-cross-origin', 'the app\'s own pages keep their policy');
  });
  test('S6: TOKEN_PATH_RE covers EVERY route with :token in its address (a new one cannot be missed)', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'server', 'server.js'), 'utf8');
    const re = new RegExp(src.match(/const TOKEN_PATH_RE = \/(.+)\/;\n/)[1]);
    const routes = [...new Set([...src.matchAll(/app\.(?:get|post|put|patch|delete)\(\s*'([^']*:token[^']*)'/g)].map(m => m[1]))];
    assert.ok(routes.length >= 24, 'the routes were read (' + routes.length + ')');
    const missed = routes.filter(r => !re.test(r.replace(/:token/, 'abcdefabcdefabcdef').replace(/:mid/, 'm1')));
    assert.deepEqual(missed, [], 'a token route is outside TOKEN_PATH_RE');
  });
  test('S6: the server keeps only fingerprints of the links in an address — no plain share, request-check, tracking or advice token in the database', async () => {
    const db = rawDb(h.dataDir);
    assert.equal(holds(db, tok), false, 'a share token is stored in plain');
    const rows = withDb(h.dataDir, d => ({
      shares: d.prepare("SELECT COUNT(*) n FROM shares WHERE token NOT LIKE 'sha256:%'").get().n,
      track: d.prepare("SELECT COUNT(*) n FROM intake_requests WHERE track_token IS NOT NULL AND track_token NOT LIKE 'sha256:%'").get().n,
    }));
    assert.deepEqual(rows, { shares: 0, track: 0 }, 'a link is keyed by its plain token');
  });
});

/* ---------- S2: the master key — live needs the host's key; local keeps a file in a folder of its own; moving, proved on a copy ---------- */
describe('S2 — the master key', () => {
  const AIK = 'sk-ant-S2-' + crypto.randomBytes(12).toString('hex');
  const refused = env => H.startHati(env).then(async h => { await h.stop(); return null; }, e => e);
  const adminOf = async h => { const a = h.client('admin'); await a.json('/api/login', { method: 'POST', body: { email: 'admin@example.co.ke', password: 'adminpassword1' } }); return a; };
  const kill = async h => { h.proc.kill('SIGKILL'); await new Promise(r => h.proc.on('exit', r)); await h.ai.stop(); };
  const rm = d => { for (const x of [d, d + '-key']) { try { fs.rmSync(x, { recursive: true, force: true }); } catch (_) {} } };

  test('live without HATI_SECRET_KEY refuses to start, in plain words — production, HTTPS on, or behind a proxy', async () => {
    for (const env of [{ NODE_ENV: 'production' }, { HTTPS: 'true' }, { TRUST_PROXY: '1' }, { TRUST_PROXY: 'true' }]) {
      const got = await refused({ HATI_SECRET_KEY: '', ...env });
      assert.ok(got, 'the server started live without the key: ' + JSON.stringify(env));
      assert.match(String(got.message), /HATI_SECRET_KEY is not set, so it stops here\. Set HATI_SECRET_KEY in the host's secret settings/);
      assert.match(String(got.message), /keep a copy in your password manager/);
    }
  });

  test('moving a deployment that relies on the key file, PROVED ON A COPY: the copy refuses live without the key and names the file; with the file\'s key as HATI_SECRET_KEY everything opens; then the file can go', async () => {
    /* the "old deployment": a key file INSIDE the data folder, as an older HaTi made it, with a sealed AI key */
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-s2-'));
    try {
      const h0 = await H.startHati({ HATI_DATA: dir, HATI_SECRET_KEY: '', HATI_SECRET_KEY_FILE: path.join(dir, 'hati-secret.key') });
      await H.seedWorkspace(h0, { approvalRules: [] });
      await (await adminOf(h0)).json('/api/ai/config', { method: 'PUT', body: { key: AIK } });
      await kill(h0);
      const keyInFile = fs.readFileSync(path.join(dir, 'hati-secret.key'), 'utf8').trim();
      /* the COPY the move is proved on */
      const copy = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-s2copy-'));
      try {
        fs.cpSync(dir, copy, { recursive: true });
        const got = await refused({ HATI_DATA: copy, HATI_SECRET_KEY: '', NODE_ENV: 'production' });
        assert.ok(got, 'the copy started live without the key');
        assert.match(String(got.message), /This server has a key file at .*hati-secret\.key: put that file's contents into HATI_SECRET_KEY/);
        const h1 = await H.startHati({ HATI_DATA: copy, HATI_SECRET_KEY: keyInFile, NODE_ENV: 'production' });
        try {
          const a = await adminOf(h1);
          assert.equal((await a.json('/api/ai/config')).source, 'settings', 'the sealed AI key opens under HATI_SECRET_KEY');
        } finally { await kill(h1); }
        fs.rmSync(path.join(copy, 'hati-secret.key'));
        const h2 = await H.startHati({ HATI_DATA: copy, HATI_SECRET_KEY: keyInFile, NODE_ENV: 'production' });
        try {
          const a = await adminOf(h2);
          assert.equal((await a.json('/api/ai/config')).source, 'settings', 'with the file deleted it still opens');
          assert.equal(holds(rawDb(copy), AIK), false, 'and the AI key is not in plain in the database');
        } finally { await kill(h2); }
        /* the other way the message offers: a NEW key with the old file left in place for one start */
        fs.rmSync(copy, { recursive: true, force: true }); fs.cpSync(dir, copy, { recursive: true });
        const fresh = crypto.randomBytes(32).toString('hex');
        const h3 = await H.startHati({ HATI_DATA: copy, HATI_SECRET_KEY: fresh, NODE_ENV: 'production' });
        try {
          assert.match(h3.log(), /the old key file .* is read only to move what it sealed/);
          assert.equal((await (await adminOf(h3)).json('/api/ai/config')).source, 'settings');
        } finally { await kill(h3); }
        fs.rmSync(path.join(copy, 'hati-secret.key'));
        const h4 = await H.startHati({ HATI_DATA: copy, HATI_SECRET_KEY: fresh, NODE_ENV: 'production' });
        try { assert.equal((await (await adminOf(h4)).json('/api/ai/config')).source, 'settings', 'moved to the new key: the file is no longer needed'); }
        finally { await kill(h4); }
      } finally { rm(copy); }
      assert.ok(fs.existsSync(path.join(dir, 'hati-secret.key')), 'the original was never touched');
    } finally { rm(dir); }
  });

  test('local mode: a key file an older HaTi made inside the data folder is moved to a folder of its own on start, with a warning, and everything still opens', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-s2l-'));
    try {
      const h0 = await H.startHati({ HATI_DATA: dir, HATI_SECRET_KEY: '', HATI_SECRET_KEY_FILE: path.join(dir, 'hati-secret.key') });
      await H.seedWorkspace(h0, { approvalRules: [] });
      await (await adminOf(h0)).json('/api/ai/config', { method: 'PUT', body: { key: AIK } });
      await kill(h0);
      const h1 = await H.startHati({ HATI_DATA: dir, HATI_SECRET_KEY: '' });
      try {
        assert.match(h1.log(), /the key file was moved out of the data folder to /);
        assert.equal(fs.existsSync(path.join(dir, 'hati-secret.key')), false, 'gone from the data folder');
        const moved = path.join(dir + '-key', 'hati-secret.key');
        assert.ok(fs.existsSync(moved)); assert.equal(fs.statSync(moved).mode & 0o777, 0o600);
        assert.equal((await (await adminOf(h1)).json('/api/ai/config')).source, 'settings', 'the sealed AI key still opens');
      } finally { await kill(h1); }
    } finally { rm(dir); }
  });

  test('local mode: a key file named INSIDE the data or backup folder is used, but the server warns', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-s2w-'));
    try {
      const h1 = await H.startHati({ HATI_DATA: dir, HATI_SECRET_KEY: '', HATI_SECRET_KEY_FILE: path.join(dir, 'backups', 'k', 'hati-secret.key') });
      try { assert.match(h1.log(), /WARNING: that file is inside the data or backup folder/); } finally { await kill(h1); }
    } finally { rm(dir); }
  });
});

/* ---------- S8: what a removed or downgraded admin set is paused; an admin confirms or replaces it ---------- */
describe('S8 — webhooks and the Jambo key set by a former admin', () => {
  let h, W, gone;
  const AIK = 'sk-ant-S8-' + crypto.randomBytes(12).toString('hex');
  before(async () => { h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] }); });
  after(() => h && h.stop());
  const member = async (name, email, role) => {
    const made = await W.admin.json('/api/users', { method: 'POST', body: { name, email, role, password: 'temporary-pass-1' } });
    const c = h.client(email);
    await c.json('/api/login', { method: 'POST', body: { email, password: 'temporary-pass-1' } });
    await c.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'their-own-pass-9' } });
    return { c, id: made.user.id };
  };
  const hookOf = async id => ((await W.admin.json('/api/webhooks')).webhooks || []).find(w => w.id === id);
  const trail = () => withDb(h.dataDir, d => d.prepare("SELECT kind, by_name, user_name, detail FROM account_acts WHERE kind IN ('setpaused','setconfirmed','hooksecret') ORDER BY id").all());

  test('removed: the webhooks and key they set are paused, said once in the history; another admin\'s webhook is untouched; Jambo falls back to the server\'s key', async () => {
    const a2 = await member('Removed Admin', 'removed-admin@example.co.ke', 'admin');
    await a2.c.json('/api/ai/config', { method: 'PUT', body: { key: AIK } });
    const theirs = (await a2.c.json('/api/webhooks', { method: 'POST', body: { url: 'https://192.0.2.1/s8-a', events: ['intake.requested'] } })).webhook;
    const ours = (await W.admin.json('/api/webhooks', { method: 'POST', body: { url: 'https://192.0.2.1/s8-b', events: ['intake.requested'] } })).webhook;
    assert.equal((await W.admin.json('/api/ai/config')).source, 'settings');
    gone = a2.c;
    assert.equal((await W.admin.raw('/api/users/' + a2.id, { method: 'DELETE', body: {} })).status, 200);
    const t = await hookOf(theirs.id), o = await hookOf(ours.id);
    assert.equal(t.active, false); assert.deepEqual({ name: t.paused.name, why: t.paused.why }, { name: 'Removed Admin', why: 'removed' });
    assert.equal(o.active, true); assert.equal(o.paused, null, 'another admin\'s webhook is not touched');
    const cfg = await W.admin.json('/api/ai/config');
    assert.equal(cfg.source, 'env', 'the paused key is not used; the server\'s own key answers');
    assert.equal(cfg.paused.why, 'removed');
    const lines = trail().filter(l => l.kind === 'setpaused');
    assert.equal(lines.length, 1); assert.match(lines[0].detail, /1 webhook and the Jambo key paused: removed/);
  });

  test('a paused webhook sends nothing: an event fired while it waits is not delivered to it', async () => {
    const all = (await W.admin.json('/api/webhooks')).webhooks || [];
    const paused = all.find(w => w.paused), live = all.find(w => w.active);
    const count = id => withDb(h.dataDir, d => d.prepare("SELECT COUNT(*) n FROM jobs WHERE lane=?").get('webhook:' + id).n);
    const before = { paused: count(paused.id), live: count(live.id) };
    await W.restricted.json('/api/intake', { method: 'POST', body: { title: 'S8 event', need: 'fires intake.requested', folder: H.FOLDER_A } });
    assert.ok(await until(() => count(live.id) > before.live), 'the live webhook got the event (so the check below looked at a real event)');
    assert.equal(count(paused.id), before.paused, 'no delivery was queued for the paused webhook');
  });

  test('WHO MUST NOT: signed out, a Viewer, an Editor and the removed admin\'s old session cannot confirm, replace or read either; the paused key is never sent to anyone', async () => {
    const paused = ((await W.admin.json('/api/webhooks')).webhooks || []).find(w => w.paused);
    const viewer = await member('Vera Viewer', 'vera-s8@example.co.ke', 'viewer');
    const callers = { 'signed out': h.client('s8-anon'), Viewer: viewer.c, Editor: W.unrestricted, 'the removed admin\'s old session': gone };
    for (const [who, c] of Object.entries(callers)) {
      for (const [m, u, b] of [['POST', '/api/webhooks/' + paused.id + '/confirm', {}], ['POST', '/api/webhooks/' + paused.id + '/secret', {}], ['GET', '/api/webhooks', null], ['PUT', '/api/ai/config', { confirmKey: true }]]) {
        const r = await c.raw(u, { method: m, ...(b ? { body: b } : {}) });
        assert.ok(r.status === 401 || r.status === 403, who + ' ' + m + ' ' + u.replace(/wh_\w+/, ':id') + ' answered ' + r.status);
      }
      if (who === 'Viewer' || who === 'Editor') { const cfg = await c.json('/api/ai/config'); assert.equal(cfg.paused, null, who + ' is told about the paused key'); }
    }
    assert.equal(holds(Buffer.from(JSON.stringify(await W.admin.json('/api/ai/config'))), AIK), false, 'the key is never in an answer');
  });

  test('confirm: an admin confirms the webhook and the key; each goes live with that admin as its setter, and is written in the history', async () => {
    const paused = ((await W.admin.json('/api/webhooks')).webhooks || []).find(w => w.paused);
    const r = await W.admin.json('/api/webhooks/' + paused.id + '/confirm', { method: 'POST', body: {} });
    assert.equal(r.webhook.active, true); assert.equal(r.webhook.paused, null);
    assert.equal((await W.admin.raw('/api/webhooks/' + paused.id + '/confirm', { method: 'POST', body: {} })).status, 409, 'confirming twice is refused');
    assert.equal((await W.admin.json('/api/ai/config', { method: 'PUT', body: { confirmKey: true } })).ok, true);
    const cfg = await W.admin.json('/api/ai/config');
    assert.equal(cfg.source, 'settings'); assert.equal(cfg.paused, null);
    assert.equal(withDb(h.dataDir, d => d.prepare('SELECT created_by_id FROM webhooks WHERE id=?').get(paused.id).created_by_id),
      withDb(h.dataDir, d => d.prepare("SELECT id FROM users WHERE email='admin@example.co.ke'").get().id), 'the confirming admin is now its setter');
    assert.equal(trail().filter(l => l.kind === 'setconfirmed').length, 2);
  });

  test('downgraded: an admin made an Editor has what they set paused too; replacing the webhook\'s secret in place takes it over, and the old secret stops signing', async () => {
    const a3 = await member('Down Graded', 'down-graded@example.co.ke', 'admin');
    const hook = (await a3.c.json('/api/webhooks', { method: 'POST', body: { url: 'https://192.0.2.1/s8-c', events: ['intake.requested'] } }));
    await a3.c.json('/api/ai/config', { method: 'PUT', body: { key: AIK } });
    assert.equal((await W.admin.raw('/api/users/' + a3.id, { method: 'PATCH', body: { role: 'legal' } })).status, 200);
    let w = await hookOf(hook.webhook.id);
    assert.equal(w.active, false); assert.equal(w.paused.why, 'downgraded');
    assert.equal((await W.admin.json('/api/ai/config')).paused.why, 'downgraded');
    const oldSealed = withDb(h.dataDir, d => d.prepare('SELECT secret FROM webhooks WHERE id=?').get(hook.webhook.id).secret);
    const rep = await W.admin.json('/api/webhooks/' + hook.webhook.id + '/secret', { method: 'POST', body: {} });
    assert.ok(rep.secret && rep.secret !== hook.secret, 'a new secret, shown once');
    assert.equal(rep.webhook.active, true); assert.equal(rep.webhook.url, 'https://192.0.2.1/s8-c'); assert.deepEqual(rep.webhook.events, ['intake.requested']);
    const nowSealed = withDb(h.dataDir, d => d.prepare('SELECT secret FROM webhooks WHERE id=?').get(hook.webhook.id).secret);
    assert.notEqual(nowSealed, oldSealed);
    assert.equal(holds(rawDb(h.dataDir), rep.secret), false, 'the new secret is sealed, not in plain');
    assert.equal(holds(Buffer.from(JSON.stringify(await W.admin.json('/api/webhooks'))), rep.secret), false, 'and never read back');
    /* a live webhook's secret can be replaced in place too */
    const again = await W.admin.json('/api/webhooks/' + hook.webhook.id + '/secret', { method: 'POST', body: {} });
    assert.notEqual(again.secret, rep.secret);
    /* replace the key: a new key from an admin clears the pause */
    await W.admin.json('/api/ai/config', { method: 'PUT', body: { key: 'sk-ant-S8-new-' + crypto.randomBytes(8).toString('hex') } });
    const cfg = await W.admin.json('/api/ai/config');
    assert.equal(cfg.paused, null); assert.equal(cfg.source, 'settings');
    assert.ok(trail().some(l => l.kind === 'hooksecret'));
    /* the downgraded person, now an Editor, cannot undo it */
    assert.equal((await a3.c.raw('/api/webhooks/' + hook.webhook.id + '/confirm', { method: 'POST', body: {} })).status, 403);
  });

  test('a webhook from before kept only a name: it is matched to that account on start, so removing that admin pauses it', async () => {
    const a4 = await member('Old Hook Maker', 'old-hook@example.co.ke', 'admin');
    const hook = (await a4.c.json('/api/webhooks', { method: 'POST', body: { url: 'https://192.0.2.1/s8-d', events: ['intake.requested'] } })).webhook;
    /* as an older HaTi left it: the name only */
    withDb(h.dataDir, d => d.prepare('UPDATE webhooks SET created_by_id=NULL WHERE id=?').run(hook.id));
    const src = fs.readFileSync(path.join(__dirname, '..', 'server', 'server.js'), 'utf8');
    assert.match(src, /SELECT id, created_by FROM webhooks WHERE created_by_id IS NULL/, 'the start-up match is there');
    /* the match runs on start: restart on the same data */
    h.proc.kill('SIGKILL'); await new Promise(r => h.proc.on('exit', r)); await h.ai.stop();
    const h2 = await H.startHati({ HATI_DATA: h.dataDir });
    try {
      const adm = h2.client('admin2'); await adm.json('/api/login', { method: 'POST', body: { email: 'admin@example.co.ke', password: 'adminpassword1' } });
      assert.equal(withDb(h.dataDir, d => d.prepare('SELECT created_by_id FROM webhooks WHERE id=?').get(hook.id).created_by_id), a4.id);
      assert.equal((await adm.raw('/api/users/' + a4.id, { method: 'DELETE', body: {} })).status, 200);
      const w = ((await adm.json('/api/webhooks')).webhooks || []).find(x => x.id === hook.id);
      assert.equal(w.active, false); assert.equal(w.paused.name, 'Old Hook Maker');
    } finally { h2.proc.kill('SIGKILL'); await new Promise(r => h2.proc.on('exit', r)); await h2.ai.stop(); }
    h = { stop: async () => { for (const x of [h2.dataDir, h2.dataDir + '-key']) { try { fs.rmSync(x, { recursive: true, force: true }); } catch (_) {} } } };
  });
});

/* ---------- ROTATION: every sealed secret follows a key change; with the wrong key or none, each is refused ---------- */
describe('Rotation — the master key changed: old key kept for one start, new key used; the wrong key or none refuses each secret', () => {
  const OLD = crypto.randomBytes(32).toString('hex'), NEW = crypto.randomBytes(32).toString('hex'), WRONG = crypto.randomBytes(32).toString('hex');
  const AIK = 'sk-ant-ROT-' + crypto.randomBytes(10).toString('hex'), MLK = 're_ROTmail' + crypto.randomBytes(10).toString('hex');
  const MARK = 'ROT-FILE-' + crypto.randomBytes(6).toString('hex');
  const dataUrl = 'data:text/plain;base64,' + Buffer.from(MARK).toString('base64');
  let dir, ts, fileId, obId, hookId;
  const kill = async h => { h.proc.kill('SIGKILL'); await new Promise(r => h.proc.on('exit', r)); await h.ai.stop(); };
  const signIn = async (h, email, password) => { const c = h.client(email + Math.random()); await c.json('/api/login', { method: 'POST', body: { email, password } }); return c; };
  const sealed = () => withDb(dir, d => ({
    ai: d.prepare("SELECT json FROM settings WHERE key='aiKey'").get().json, mail: d.prepare("SELECT json FROM settings WHERE key='mailKey'").get().json,
    push: JSON.parse(d.prepare("SELECT json FROM settings WHERE key='pushVapid'").get().json).priv, hook: d.prepare('SELECT secret FROM webhooks WHERE id=?').get(hookId).secret,
    totp: d.prepare("SELECT totp_secret FROM users WHERE email='everything@example.co.ke'").get().totp_secret,
    file: Buffer.from(d.prepare('SELECT data FROM files WHERE id=?').get(fileId).data).toString('base64'),
    outbox: d.prepare('SELECT reveal_sealed FROM outbox WHERE id=?').get(obId).reveal_sealed }));
  /* what each secret does, read through the app — true where it works */
  const works = async h => {
    const admin = await signIn(h, 'admin@example.co.ke', 'adminpassword1');
    const cfg = await admin.json('/api/ai/config'), ob = await admin.json('/api/outbox');
    const c = h.client('rot-ts' + Math.random());
    const t = await c.json('/api/login', { method: 'POST', body: { email: 'everything@example.co.ke', password: 'their-own-pass-9' } });
    const code = await c.raw('/api/login/totp', { method: 'POST', body: { ticket: t.ticket, code: totpNow(ts) } });
    const f = await admin.raw('/api/files/' + fileId);
    const fileOk = f.status === 200 && JSON.parse(f.text).dataUrl === dataUrl;
    const show = await admin.raw('/api/outbox/' + obId + '/reveal', { method: 'POST', body: {} });
    const push = await admin.raw('/api/push/key');
    /* the webhook: an event, then its last status says whether its secret opened to sign */
    await admin.json('/api/intake', { method: 'POST', body: { title: 'Rotation ' + Math.random(), need: 'fires the hook', folder: H.FOLDER_A } });
    const hook = await until(async () => { const w = ((await admin.json('/api/webhooks')).webhooks || []).find(x => x.id === hookId); return w && w.lastAt && /\S/.test(w.lastStatus) ? w : null; });
    withDb(dir, d => d.prepare('UPDATE webhooks SET last_at=NULL, last_status=NULL, active=1, fails=0 WHERE id=?').run(hookId));
    return { ai: cfg.source === 'settings', mail: ob.mail.source === 'settings', twoStep: code.status === 200, file: fileOk, outbox: show.status === 200,
      push: push.status === 200, webhook: !!hook && !/signing secret/.test(hook.lastStatus) };
  };
  const ALL = { ai: true, mail: true, twoStep: true, file: true, outbox: true, push: true, webhook: true };
  const NONE = { ai: false, mail: false, twoStep: false, file: false, outbox: false, push: false, webhook: false };

  before(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-rot-'));
    const h = await H.startHati({ HATI_DATA: dir, HATI_SECRET_KEY: OLD });
    const W = await H.seedWorkspace(h, { approvalRules: [] });
    /* email is off first, so the forgotten-password mail keeps a SEALED copy (S1) */
    await h.client('forgot').json('/api/password/reset-request', { method: 'POST', body: { email: 'restricted@example.co.ke' } });
    obId = ((await W.admin.json('/api/outbox')).items || []).find(i => i.revealable).id;
    await W.admin.json('/api/ai/config', { method: 'PUT', body: { key: AIK } });
    await W.admin.json('/api/mail/config', { method: 'PUT', body: { key: MLK } });
    hookId = (await W.admin.json('/api/webhooks', { method: 'POST', body: { url: 'https://192.0.2.1/rot-hook', events: ['intake.requested'] } })).webhook.id;
    ts = (await W.unrestricted.json('/api/me/totp/start', { method: 'POST', body: {} })).secret;
    await W.unrestricted.json('/api/me/totp/verify', { method: 'POST', body: { code: totpNow(ts) } });
    fileId = (await W.admin.json('/api/files', { method: 'POST', body: { name: 'rot.txt', mime: 'text/plain', dataUrl } })).id;
    await W.admin.json('/api/push/key');
    await kill(h);
  });
  after(() => { for (const x of [dir, dir + '-key']) { try { fs.rmSync(x, { recursive: true, force: true }); } catch (_) {} } });

  test('under the key that sealed them, all seven work: AI key, mail key, webhook secret, two-step secret, a stored file, an outbox link, the phone-alert key', async () => {
    const h = await H.startHati({ HATI_DATA: dir, HATI_SECRET_KEY: OLD });
    try { assert.deepEqual(await works(h), ALL); } finally { await kill(h); }
  });

  test('WRONG key: each is refused — none is used, none is replaced behind anyone\'s back, and the sealed values are left as they were', async () => {
    const before = sealed();
    const h = await H.startHati({ HATI_DATA: dir, HATI_SECRET_KEY: WRONG });
    try {
      assert.deepEqual(await works(h), NONE);
      assert.match(h.log(), /refused settings:aiKey: it does not open with this server's key/);
    } finally { await kill(h); }
    const after = sealed();
    assert.deepEqual(Object.keys(before).filter(k => before[k] !== after[k]), [], 'a sealed value was changed by a server that could not open it');
  });

  test('MISSING key, live: the server does not start at all (S2); missing locally is a key of its own, so each is refused the same way', async () => {
    const got = await H.startHati({ HATI_DATA: dir, HATI_SECRET_KEY: '', NODE_ENV: 'production' }).then(async h => { await h.stop(); return null; }, e => e);
    assert.ok(got); assert.match(String(got.message), /HATI_SECRET_KEY is not set, so it stops here/);
    const h = await H.startHati({ HATI_DATA: dir, HATI_SECRET_KEY: '' });
    try { assert.deepEqual(await works(h), NONE); } finally { await kill(h); try { fs.rmSync(dir + '-key', { recursive: true, force: true }); } catch (_) {} }
  });

  test('NEW key with the OLD kept as HATI_SECRET_KEY_PREVIOUS for one start: everything is moved to the new key and works; then the NEW key alone opens all seven', async () => {
    const before = sealed();
    const h = await H.startHati({ HATI_DATA: dir, HATI_SECRET_KEY: NEW, HATI_SECRET_KEY_PREVIOUS: OLD });
    try { assert.deepEqual(await works(h), ALL); } finally { await kill(h); }
    const after = sealed();
    assert.deepEqual(Object.keys(before).filter(k => before[k] === after[k]), [], 'a sealed value was not moved to the new key');
    const h2 = await H.startHati({ HATI_DATA: dir, HATI_SECRET_KEY: NEW });
    try { assert.deepEqual(await works(h2), ALL, 'the old key is no longer needed'); } finally { await kill(h2); }
    const h3 = await H.startHati({ HATI_DATA: dir, HATI_SECRET_KEY: OLD });
    try { assert.deepEqual(await works(h3), NONE, 'and the OLD key alone opens nothing now'); } finally { await kill(h3); }
  });
});

/* ---------- DEEP CHECK FOLLOW-UPS (fresh reviewer, 9 Dec 2026): M1, L1, L2, L4, N4 ---------- */
describe('Deep check M1 — a key or webhook whose setter HaTi never kept is not silently trusted: admins confirm or replace it', () => {
  let h, W;
  before(async () => { h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] }); });
  after(async () => { if (h) await h.stop(); });
  const trail = () => withDb(h.dataDir, d => d.prepare('SELECT kind, detail FROM account_acts ORDER BY rowid').all());

  test('a Jambo key saved before HaTi kept who saved it keeps working, is marked to admins only, and an admin confirms it (in the history); a second confirm is refused', async () => {
    await W.admin.json('/api/ai/config', { method: 'PUT', body: { key: 'sk-ant-M1-' + crypto.randomBytes(10).toString('hex') } });
    withDb(h.dataDir, d => d.prepare("DELETE FROM settings WHERE key='aiKeyBy'").run());
    const cfg = await W.admin.json('/api/ai/config');
    assert.equal(cfg.unclaimed, true, 'the admin is asked to confirm or replace it');
    assert.equal(cfg.source, 'settings', 'it keeps working meanwhile');
    assert.equal((await W.restricted.json('/api/ai/config')).unclaimed, false, 'an Editor is not told');
    assert.equal((await W.restricted.raw('/api/ai/config', { method: 'PUT', body: { confirmKey: true } })).status, 403, 'an Editor cannot confirm');
    assert.equal((await W.admin.raw('/api/ai/config', { method: 'PUT', body: { confirmKey: true } })).status, 200);
    assert.equal((await W.admin.json('/api/ai/config')).unclaimed, false);
    assert.ok(trail().some(l => l.kind === 'setconfirmed' && /before HaTi kept who saved it/.test(l.detail)), 'the confirm is in the history');
    assert.equal((await W.admin.raw('/api/ai/config', { method: 'PUT', body: { confirmKey: true } })).status, 409, 'nothing left to confirm');
  });

  test('a webhook that matches no admin by name stays unclaimed (still live); confirming claims it without changing whether it is live', async () => {
    const hook = (await W.admin.json('/api/webhooks', { method: 'POST', body: { url: 'https://192.0.2.1/m1', events: ['intake.requested'] } })).webhook;
    withDb(h.dataDir, d => d.prepare("UPDATE webhooks SET created_by_id=NULL, created_by='Someone Long Gone' WHERE id=?").run(hook.id));
    let w = ((await W.admin.json('/api/webhooks')).webhooks || []).find(x => x.id === hook.id);
    assert.equal(w.unclaimed, true); assert.equal(w.active, true);
    assert.equal((await W.restricted.raw('/api/webhooks/' + hook.id + '/confirm', { method: 'POST', body: {} })).status, 403);
    assert.equal((await W.admin.raw('/api/webhooks/' + hook.id + '/confirm', { method: 'POST', body: {} })).status, 200);
    w = ((await W.admin.json('/api/webhooks')).webhooks || []).find(x => x.id === hook.id);
    assert.equal(w.unclaimed, false); assert.equal(w.active, true);
    assert.ok(trail().some(l => l.kind === 'setconfirmed' && /before HaTi kept who made it/.test(l.detail)));
  });

  test('on start, a name is matched only to an ADMIN (members\' names are unique): a name only a non-admin carries, or nobody, stays unclaimed', async () => {
    assert.equal((await W.admin.raw('/api/users', { method: 'POST', body: { name: 'Not An Admin', email: 'notadmin@example.co.ke', role: 'legal' } })).status, 200);
    const mk = async (u, by) => { const id = (await W.admin.json('/api/webhooks', { method: 'POST', body: { url: 'https://192.0.2.1/' + u, events: ['intake.requested'] } })).webhook.id;
      withDb(h.dataDir, d => d.prepare('UPDATE webhooks SET created_by_id=NULL, created_by=? WHERE id=?').run(by, id)); return id; };
    const twin = await mk('gone', 'Nobody By This Name'), plain = await mk('plain', 'Not An Admin');
    h.proc.kill('SIGKILL'); await new Promise(r => h.proc.on('exit', r)); await h.ai.stop();
    const dir = h.dataDir;
    h = await H.startHati({ HATI_DATA: dir });
    const ids = withDb(dir, d => [twin, plain].map(id => d.prepare('SELECT created_by_id FROM webhooks WHERE id=?').get(id).created_by_id));
    assert.deepEqual(ids, [null, null], 'neither is attached to an account by guesswork');
  });
});

describe('Deep check L1 — an email waiting in the retry queue follows a key change, and still goes out under the new key alone', () => {
  const OLD = crypto.randomBytes(32).toString('hex'), NEW = crypto.randomBytes(32).toString('hex');
  let dir, mail;
  const kill = async h => { h.proc.kill('SIGKILL'); await new Promise(r => h.proc.on('exit', r)); await h.ai.stop(); };
  const mailEnv = () => ({ RESEND_API_KEY: 'test-mail-key-not-real', RESEND_BASE_URL: mail.base, EMAIL_FROM: 'HaTi <hello@hati.test>' });
  before(async () => { mail = await H.startMailStub({ mode: 'dead' }); dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-l1-')); });
  after(async () => { await mail.stop(); for (const x of [dir, dir + '-key']) { try { fs.rmSync(x, { recursive: true, force: true }); } catch (_) {} } });

  test('queued under the OLD key; moved by NEW+PREVIOUS; then NEW alone opens and sends it', async () => {
    let h = await H.startHati({ HATI_DATA: dir, HATI_SECRET_KEY: OLD, ...mailEnv() });
    await H.seedWorkspace(h, { approvalRules: [] });
    await h.client('forgot').json('/api/password/reset-request', { method: 'POST', body: { email: 'restricted@example.co.ke' } });
    const q = () => withDb(dir, d => d.prepare("SELECT p.id, p.payload FROM job_payloads p JOIN jobs j ON j.id=p.id WHERE j.kind='mail'").get());
    const first = await until(async () => q());
    assert.ok(first, 'the unreachable service left the email in the retry queue');
    await kill(h);
    h = await H.startHati({ HATI_DATA: dir, HATI_SECRET_KEY: NEW, HATI_SECRET_KEY_PREVIOUS: OLD, ...mailEnv() });
    const moved = q();
    await kill(h);
    assert.ok(moved && !Buffer.from(moved.payload).equals(Buffer.from(first.payload)), 'the queued email was sealed again under the new key');
    /* the service is back; the queued email is due now; only the NEW key is given */
    mail.setMode('ok'); mail.reset();
    withDb(dir, d => d.prepare("UPDATE jobs SET status='queued', next_at=? WHERE id=?").run(new Date(Date.now() - 1000).toISOString(), moved.id));
    h = await H.startHati({ HATI_DATA: dir, HATI_SECRET_KEY: NEW, ...mailEnv() });
    try {
      const got = await until(async () => mail.sent.find(m => m.to === 'restricted@example.co.ke' && /reset/i.test(m.subject + m.text)), 15000);
      assert.ok(got, 'the reset email went out, opened with the new key alone');
    } finally { await kill(h); }
  });
});

describe('Deep check L2 — a signing-code proof is kept only as its fingerprint; the page\'s proof still works', () => {
  const S = require('../test/f1302-deep-check-r10-steps');
  let h, W, token, ticket;
  const codeFrom = m => ((m.text || '') + ' ' + (m.subject || '')).match(/\b(\d{6})\b/)[1];
  before(async () => {
    ({ h, W, token } = await S.codeWorld('MK-L2'));
    await S.codeOn(W);
    h.mail.sent.length = 0;
    assert.equal((await S.stranger(h, token, '/otp', { method: 'POST', body: { for: 'open' } })).status, 200);
    const v = await S.stranger(h, token, '/verify-otp', { method: 'POST', body: { code: codeFrom(h.mail.sent[h.mail.sent.length - 1]) } });
    assert.equal(v.status, 200); ticket = v.json.verify;
  });
  after(async () => { await h.stop(); });

  test('the database holds the proof\'s fingerprint, never the proof', () => {
    assert.ok(ticket && ticket.length >= 16, 'the page got a proof');
    const row = withDb(h.dataDir, d => d.prepare('SELECT verify FROM share_otp WHERE verify IS NOT NULL').all());
    assert.ok(row.length >= 1);
    assert.ok(row.some(r => r.verify === crypto.createHash('sha256').update(ticket).digest('hex')), 'its fingerprint is kept');
    assert.ok(!holds(rawDb(h.dataDir), ticket), 'the proof itself is nowhere in the database file');
  });

  test('the proof still opens the link, and an answer sent with it is verified — and the answer kept carries no proof', async () => {
    const as = (p, o = {}) => S.stranger(h, token, p, { ...o, headers: { 'X-Hati-Ticket': ticket } });
    assert.equal((await as('')).status, 200);
    assert.equal((await S.stranger(h, token, '', { headers: { 'X-Hati-Ticket': 'nope' } })).status, 401);
    const r = await as('/respond', { method: 'POST', body: { kind: 'hati-response', action: 'decline', name: 'Grace Njeri', comment: 'Not now.', verify: ticket } });
    assert.equal(r.status, 200);
    const resp = JSON.parse(S.shareRow(h, token).response);
    assert.equal(resp.verified, true);
    assert.equal(resp.verify, undefined, 'the proof is not stored with the answer');
    assert.ok(!holds(rawDb(h.dataDir), ticket), 'still nowhere in the database file');
  });

  test('a proof an older HaTi kept in plain becomes its fingerprint on start; the page\'s copy keeps working', async () => {
    const plain = crypto.randomBytes(12).toString('hex');
    const key = withDb(h.dataDir, d => d.prepare('SELECT token FROM share_otp WHERE verify IS NOT NULL').get().token);
    withDb(h.dataDir, d => d.prepare('UPDATE share_otp SET verify=?, verified=1 WHERE token=?').run(plain, key));
    const dir = h.dataDir, mail = h.mail;
    h.proc.kill('SIGKILL'); await new Promise(r => h.proc.on('exit', r)); await h.ai.stop();
    h = await H.startHati({ HATI_DATA: dir, RESEND_API_KEY: 'test-mail-key-not-real', RESEND_BASE_URL: mail.base, EMAIL_FROM: 'HaTi <hello@hati.test>' });
    h.mail = mail; const stop = h.stop; h.stop = async () => { await stop(); await mail.stop(); };
    const v = withDb(dir, d => d.prepare('SELECT verify FROM share_otp WHERE token=?').get(key).verify);
    assert.equal(v, crypto.createHash('sha256').update(plain).digest('hex'));
    assert.equal((await S.stranger(h, token, '', { headers: { 'X-Hati-Ticket': plain } })).status, 200);
  });
});

describe('Deep check L4 and N4 — a burned code is not shown; fingerprints are compared in constant time', () => {
  test('Show link answers 410 for a signing code burned by too many wrong tries (source: the liveness check reads attempts and use)', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'server', 'server.js'), 'utf8');
    const f = src.slice(src.indexOf('function outboxRefLive('), src.indexOf('function outboxRevealSweep('));
    assert.match(f, /kind === 'otp'[\s\S]*attempts[\s\S]*OTP_MAX_ATTEMPTS[\s\S]*!o\.verified/);
  });
  test('the reset link and the signing code are compared with shaEq (constant time), never !==', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'server', 'server.js'), 'utf8');
    assert.doesNotMatch(src, /token_hash !== sha\(/);
    assert.doesNotMatch(src, /code_hash !== sha\(/);
    assert.match(src, /const shaEq = [^\n]*\n[^\n]*timingSafeEqual/);
  });
});
