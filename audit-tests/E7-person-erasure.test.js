/* E7 — KEEPING AND DELETING: ERASE A PERSON ON REQUEST, KEEPING THE HISTORY. Security round 2, 7 Dec 2026.
   The checklist's fix: "Add person-level erasure that keeps the history." Retention per stream and legal hold existed;
   nothing could take one person's details out on request. These tests ask POST /api/people/erase (admins only) to
   erase an outside contact, a signer on a signed agreement, a member, and a contact on a contract under legal hold,
   then read the database FILE itself — every table, every text column — to prove the name, email and phone are gone
   everywhere they were stored, while the history stays readable ("A former member" / "An outside contact"), a signed
   agreement's signatures and wording are kept exactly as signed, the hold is respected, and the erasure is recorded.
   Who must not: an editor, a restricted editor, a Viewer, someone signed out, an admin on themselves, and an email
   path that would bypass a member's account removal. */
const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const sqlite = require('node:sqlite');
const H = require('../test/helpers');

const PIA = { name: 'Pia Kontakt', email: 'pia.kontakt@outside.example', phone: '+46 70 123 45 67' };
const SVEN = { name: 'Sven Signer', email: 'sven.signer@sign.example', phone: '0701 98 76 54' };
const FIONA = { name: 'Fiona Fjord', email: 'fiona.fjord@example.co.ke' };
const HANNA = { name: 'Hanna Hold', email: 'hanna.hold@hold.example' };

describe('E7 — a person erased on request, the history kept', () => {
  let h, W;
  const dbPath = () => path.join(h.dataDir, 'hati.db');
  const db = fn => { const d = new sqlite.DatabaseSync(dbPath()); try { d.exec('PRAGMA busy_timeout = 5000'); return fn(d); } finally { d.close(); } };
  const rec = id => db(d => JSON.parse(d.prepare('SELECT json FROM contracts WHERE id=?').get(id).json));
  const ver = id => db(d => d.prepare('SELECT version FROM contracts WHERE id=?').get(id).version);
  /* EVERY place in the database file a needle still stands: every table (search indexes included), every column,
     contracts' JSON read key by key. `allow(table, col, keyPath)` names what the law keeps. */
  const leftovers = (needles, allow = () => false) => db(d => {
    const hits = [];
    const low = needles.map(n => String(n).toLowerCase());
    const has = v => typeof v === 'string' && low.some(n => v.toLowerCase().includes(n));
    for (const t of d.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r => r.name)) {
      let rows; try { rows = d.prepare(`SELECT * FROM "${t}"`).all(); } catch (_) { continue; }
      for (const row of rows) for (const [col, v] of Object.entries(row)) {
        const s = typeof v === 'string' ? v : (v instanceof Uint8Array ? Buffer.from(v).toString('utf8') : null);
        if (!has(s)) continue;
        if (t === 'contracts' && col === 'json') {
          const walk = (x, p) => { if (typeof x === 'string') { if (has(x) && !allow(t, col, p, row.id)) hits.push(`contracts[${row.id}].${p}`); return; }
            if (x && typeof x === 'object') for (const [k, y] of Object.entries(x)) walk(y, p ? p + '.' + k : k); };
          walk(JSON.parse(s), '');
        } else if (t === 'contract_history' && (col === 'changes' || col === 'columns')) {
          /* a history row's before/after is a COPY of the record: it may keep exactly what the record keeps (the
             agreement's wording, the signatures), judged by the same rule on the same path; anything else is a hit */
          const pathOf = p => p.replace(/^record\.(before|after)\./, '').replace(/\.(before|after)(?=\.|$)/, '').replace(/^\.|\.appended\.\d+/g, '');
          const walk = (x, p) => { if (typeof x === 'string') { if (has(x) && !allow('contracts', 'json', pathOf(p), row.contract_id)) hits.push(`contract_history[${row.id}].${p}`); return; }
            if (x && typeof x === 'object') for (const [k, y] of Object.entries(x)) walk(y, p ? p + '.' + k : k); };
          let j; try { j = JSON.parse(s); } catch (_) { j = undefined; }
          if (j === undefined) { if (!allow(t, col, '', row.id)) hits.push(`${t}.${col}`); } else walk(j, '');
        } else if (!allow(t, col, '', row.id)) hits.push(`${t}.${col}`);
      }
    }
    return hits;
  });
  /* Rule 8 deep audit (8 Dec 2026): an erase is PREVIEWED, with a reason, and that exact preview confirmed; one whose
     person acted in the history waits for a different admin (W.admin2), who confirms the preview made again for them.
     A refusal at the preview is the answer, as the one-step route's refusal was. */
  const erase = async (client, body) => {
    const p = await client.raw('/api/people/erase/preview', { method: 'POST', body: { reason: 'request', ...body } });
    if (p.status !== 200) return p;
    const r = await client.raw('/api/people/erase', { method: 'POST', body: { previewId: p.json.previewId, confirm: p.json.confirm } });
    if (r.status !== 202) return r;
    const p2 = await W.admin2.json(`/api/people/erase/requests/${r.json.eraseId}/preview`, { method: 'POST', body: {} });
    return W.admin2.raw(`/api/people/erase/requests/${r.json.eraseId}/confirm`, { method: 'POST', body: { confirm: p2.confirm } });
  };

  before(async () => {
    h = await H.startHati();
    W = await H.seedWorkspace(h, { approvalRules: [] });
    const now = new Date().toISOString();
    /* PIA, an outside contact, everywhere a contact is kept: the contract's address book, its trail, its notes, a link,
       a note from her side, the outbox, the search index — and named in the agreement's own WORDING */
    const a2 = await W.admin.json('/api/contracts/MK-A2'); delete a2._v;
    await H.plantRecord(h, { ...a2, counterpartyEmail: PIA.email, counterpartyName: PIA.name,
      redlineText: `SUPPLY AGREEMENT\n\nArticle 1 Notices\n\nNotices go to ${PIA.name} at ${PIA.email}.`, format: 'text',
      participants: [{ id: 'pt-pia', name: PIA.name, email: PIA.email.toUpperCase(), phone: PIA.phone, role: 'cpmain', main: true }],
      comments: [{ id: 'cm1', user: PIA.name, text: `${PIA.name} asked for 45 days; call her on ${PIA.phone}.`, at: now }],
      audit: (a2.audit || []).concat([{ at: now, user: 'Amina Otieno', action: 'Sent', detail: `Sent to ${PIA.name} (${PIA.email})` }]) });
    /* SVEN signed MK-A1 (a signed agreement): his signature, the route he signed on, and an address-book row */
    const a1 = await W.admin.json('/api/contracts/MK-A1'); delete a1._v;
    await H.plantRecord(h, { ...a1,
      signatures: [{ id: 'sig-sven', name: SVEN.name, email: SVEN.email, party: 'counterparty', at: now, method: 'typed' }],
      signerPlan: [{ id: 'sg-sven', party: 'counterparty', order: 1, name: SVEN.name, email: SVEN.email, signed: true, signedAt: now }],
      participants: [{ id: 'pt-sven', name: SVEN.name, email: SVEN.email, phone: SVEN.phone, role: 'cpsign' }] });
    /* HANNA, a contact on a contract under legal hold */
    await H.plantRecord(h, { ...H.fixtureContract('MK-H1', 'Disputed Haulage', 'Haul Co', H.FOLDER_A, 500000, 'Under Review'),
      hold: { at: now, by: 'Amina Otieno', why: 'dispute' }, participants: [{ id: 'pt-h', name: HANNA.name, email: HANNA.email, role: 'cpmain' }] });
    db(d => {
      d.prepare(`INSERT INTO share_messages (contract_id, token, side, author, topic, body, at) VALUES (?,?,?,?,?,?,?)`)
        .run('MK-A2', 'tok-pia', 'counterparty', PIA.name, 'general', `Hello, this is ${PIA.name}. Write to ${PIA.email}.`, now);
      d.prepare(`INSERT INTO shares (token, payload, created_at, contract_id, recipient_name, recipient_email) VALUES (?,?,?,?,?,?)`)
        .run('tok-pia', JSON.stringify({ contract: { id: 'MK-A2', counterpartyName: PIA.name, counterpartyEmail: PIA.email }, to: PIA.email }), now, 'MK-A2', PIA.name, PIA.email);
      d.prepare(`INSERT INTO outbox (id, to_addr, subject, body, created_at) VALUES (?,?,?,?,?)`)
        .run('ob-pia', PIA.email, `Your link, ${PIA.name}`, `Dear ${PIA.name},\nHere is the agreement. Call ${PIA.phone} with questions.`, now);
      d.prepare(`INSERT INTO outbox (id, to_addr, subject, body, created_at) VALUES (?,?,?,?,?)`)
        .run('ob-hanna', HANNA.email, 'About the haulage', `Dear ${HANNA.name}`, now);
    });
    /* FIONA, a member who used Jambo (copilot_log keeps her address) */
    const made = await W.admin.json('/api/users', { method: 'POST', body: { name: FIONA.name, email: FIONA.email, role: 'legal', password: 'temporary-pass-1' } });
    W.fionaId = made.user.id;
    W.fiona = h.client('fiona');
    await W.fiona.json('/api/login', { method: 'POST', body: { email: FIONA.email, password: 'temporary-pass-1' } });
    await W.fiona.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'fiona-own-pass-9' } });
    const chat = await W.fiona.raw('/api/ai/chat', { method: 'POST', body: { messages: [{ role: 'user', content: 'What is MK-A2 about?' }] } });
    assert.equal(chat.status, 200, 'Fiona asked Jambo once');
    await W.fiona.raw('/api/me/items', { method: 'POST', body: { kind: 'note', title: 'my own note', text: 'private' } });
    /* a second admin, who confirms an erase of someone who acted in the history (Rule 8 D7) */
    await W.admin.json('/api/users', { method: 'POST', body: { name: 'Second Admin', email: 'second.admin@example.co.ke', role: 'admin', password: 'temporary-pass-1' } });
    W.admin2 = h.client('admin2');
    await W.admin2.json('/api/login', { method: 'POST', body: { email: 'second.admin@example.co.ke', password: 'temporary-pass-1' } });
    await W.admin2.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'second-own-pass-9' } });
    /* a Viewer, for the refusals */
    await W.admin.json('/api/users', { method: 'POST', body: { name: 'Vera Viewer', email: 'vera@example.co.ke', role: 'viewer', password: 'temporary-pass-1' } });
    W.viewer = h.client('vera');
    await W.viewer.json('/api/login', { method: 'POST', body: { email: 'vera@example.co.ke', password: 'temporary-pass-1' } });
    await W.viewer.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'vera-own-pass-9' } });
  });
  after(async () => { await h.stop(); });

  test('who must not: an editor, a restricted editor, a Viewer, the signed-out, an admin on themselves, and odd values', async () => {
    const before = leftovers([PIA.email]).length;
    assert.equal((await erase(W.unrestricted, { email: PIA.email, kind: 'contact' })).status, 403, 'an editor');
    assert.equal((await erase(W.restricted, { email: PIA.email, kind: 'contact' })).status, 403, 'a restricted editor');
    assert.equal((await erase(W.viewer, { email: PIA.email, kind: 'contact' })).status, 403, 'a Viewer');
    assert.equal((await erase(h.client('nobody'), { email: PIA.email, kind: 'contact' })).status, 401, 'signed out');
    const boot = await W.admin.json('/api/bootstrap');
    assert.ok(boot.me && boot.me.id, 'the admin\'s own id');
    assert.equal((await erase(W.admin, { userId: boot.me.id })).status, 400, 'an admin cannot erase themselves');
    assert.equal((await erase(W.admin, { email: 'not-an-address', kind: 'contact' })).status, 400, 'not an address');
    assert.equal((await erase(W.admin, { email: '', kind: 'contact' })).status, 400, 'empty');
    assert.equal((await erase(W.admin, {})).status, 400, 'missing');
    assert.equal((await erase(W.admin, { email: PIA.email })).status, 400, 'former member or outside contact must be said');
    assert.equal((await erase(W.admin, { email: PIA.email, kind: 'contact', userId: 0 })).status, 400, 'a number is no user id');
    assert.equal((await erase(W.admin, { userId: 'u_nobody' })).status, 404, 'no such member');
    /* the email door cannot skip a member's account removal */
    const r = await erase(W.admin, { email: FIONA.email.toUpperCase(), kind: 'former' });
    assert.equal(r.status, 409, 'a member is erased from their sheet, so the account ends first');
    assert.equal(leftovers([PIA.email]).length, before, 'no refusal changed anything');
    assert.ok(leftovers([FIONA.email]).length > 0, 'Fiona is untouched by the refused request');
  });

  test('an outside contact: name, email and phone gone from every table; the history reads "An outside contact"', async () => {
    const v0 = ver('MK-A2');
    const r = await erase(W.admin, { email: PIA.email, kind: 'contact' });
    assert.equal(r.status, 200, JSON.stringify(r.json));
    assert.equal(r.json.found, true);
    assert.ok(r.json.contracts.includes('MK-A2'), 'MK-A2 was cleared');
    assert.match(r.json.placeholder.email, /^erased-[0-9a-f]+@erased\.invalid$/);
    assert.equal(r.json.placeholder.name, 'An outside contact');
    /* the whole file: only the agreement's own wording may still name her */
    const left = leftovers([PIA.name, PIA.email, PIA.phone, '701234567'], (t, col, p, id) => t === 'contracts' && id === 'MK-A2' && p === 'redlineText'
      || /^contracts_fts/.test(t));
    assert.deepEqual(left, [], 'nothing else still names her');
    const c = rec('MK-A2');
    assert.ok(c.redlineText.includes(PIA.name), 'the agreement\'s wording is kept as written');
    assert.equal(c.participants[0].name, 'An outside contact');
    assert.equal(c.participants[0].email, r.json.placeholder.email);
    assert.ok(!c.participants[0].phone, 'her phone is gone');
    assert.equal(c.counterpartyName, 'An outside contact');
    assert.match(c.comments[0].text, /^An outside contact asked for 45 days; call her on \.$/, 'the note still reads, without her');
    const sent = c.audit.find(a => a.action === 'Sent');
    assert.equal(sent.detail, `Sent to An outside contact (${r.json.placeholder.email})`, 'the trail line still says what happened');
    const last = c.audit[c.audit.length - 1];
    assert.equal(last.action, 'Personal details erased', 'the erasure is on the contract\'s own trail');
    assert.ok(ver('MK-A2') > v0, 'the record was rewritten under a new version (an open page reloads it)');
    db(d => {
      assert.equal(d.prepare("SELECT author FROM share_messages WHERE token='tok-pia'").get().author, 'An outside contact', 'her note keeps its place, not her name');
      const s = d.prepare("SELECT recipient_name, recipient_email FROM shares WHERE token='tok-pia'").get();
      assert.deepEqual([s.recipient_name, s.recipient_email], ['An outside contact', r.json.placeholder.email]);
      const o = d.prepare("SELECT to_addr, subject FROM outbox WHERE id='ob-pia'").get();
      assert.deepEqual([o.to_addr, o.subject], [r.json.placeholder.email, 'Your link, An outside contact'], 'the outbox keeps the send, not her address');
      const act = d.prepare("SELECT * FROM account_acts WHERE kind='erased' ORDER BY id DESC").get();
      assert.ok(act && act.user_name === 'An outside contact' && act.by_name === 'Amina Otieno', 'the erasure is on the company trail');
      assert.ok(!JSON.stringify(act).toLowerCase().includes('pia'), 'the trail row never keeps what it erased');
    });
    /* the one search no longer finds her (it is read again whole) */
    const s = await W.admin.json('/api/hati-search?q=' + encodeURIComponent(PIA.name));
    const named = (s.hits || []).filter(x => x.kind !== 'clause' && /pia/i.test(JSON.stringify(x)));
    assert.deepEqual(named, [], 'only the agreement\'s own wording still says her name: no note, person, history or contract-record hit');
  });

  test('a signer of a signed agreement: the signature and what was signed are kept exactly; the rest goes, and it is said', async () => {
    const was = rec('MK-A1');
    const r = await erase(W.admin, { email: SVEN.email, kind: 'contact' });   /* his phone is read off his row (D3) */
    assert.equal(r.status, 200);
    assert.deepEqual(r.json.kept.signed, ['MK-A1'], 'the answer says the signed record kept his signature');
    const c = rec('MK-A1');
    assert.deepEqual(c.signatures, was.signatures, 'the signature record is never silently altered');
    assert.deepEqual(c.signerPlan, was.signerPlan, 'nor the route he signed on');
    assert.equal(c.redlineText, was.redlineText, 'nor the signed wording');
    assert.equal(c.status, 'Signed'); assert.equal(c.hash, was.hash, 'the seal is untouched');
    assert.equal(c.participants[0].name, 'An outside contact', 'the address book is cleared');
    assert.ok(!c.participants[0].phone, 'his phone is gone');
    const last = c.audit[c.audit.length - 1];
    assert.equal(last.action, 'Personal details erased');
    assert.match(last.detail, /signature and what was signed are kept exactly as signed/, 'the trail says why the signature stays');
    const left = leftovers([SVEN.name, SVEN.email, SVEN.phone], (t, col, p, id) => t === 'contracts' && id === 'MK-A1' && /^(signatures|signerPlan)\./.test(p));
    assert.deepEqual(left, [], 'outside the signature record, nothing names him');
  });

  test('a contract on legal hold is not touched until the hold is released, and the answer says so', async () => {
    const v0 = ver('MK-H1'), j0 = JSON.stringify(rec('MK-H1'));
    const r = await erase(W.admin, { email: HANNA.email, kind: 'contact' });   /* her name is read off her row (D3) */
    assert.equal(r.status, 200);
    assert.deepEqual(r.json.kept.held, ['MK-H1'], 'the held contract is named as kept');
    assert.equal(ver('MK-H1'), v0); assert.equal(JSON.stringify(rec('MK-H1')), j0, 'the held record is byte for byte the same');
    /* outside the hold she is gone */
    db(d => assert.equal(d.prepare("SELECT to_addr FROM outbox WHERE id='ob-hanna'").get().to_addr, r.json.placeholder.email));
  });

  test('a member: the account ends as Remove ends it, their own rows go, Jambo\'s log keeps the turn as "A former member"', async () => {
    const logBefore = db(d => d.prepare('SELECT COUNT(*) n FROM copilot_log WHERE user_id=?').get(W.fionaId).n);
    assert.ok(logBefore >= 1, 'her Jambo turn is on the log');
    const r = await erase(W.admin, { userId: W.fionaId });
    assert.equal(r.status, 200, JSON.stringify(r.json));
    assert.equal(r.json.removed, true, 'the account ended');
    assert.equal(r.json.placeholder.name, 'A former member');
    assert.equal((await W.fiona.raw('/api/bootstrap')).status, 401, 'her session is gone');
    db(d => {
      assert.equal(d.prepare('SELECT COUNT(*) n FROM users WHERE id=?').get(W.fionaId).n, 0);
      assert.equal(d.prepare('SELECT COUNT(*) n FROM my_items WHERE user_id=?').get(W.fionaId).n, 0, 'her private notes are deleted');
      const log = d.prepare('SELECT user_email FROM copilot_log WHERE user_id=?').all(W.fionaId);
      assert.equal(log.length, logBefore, 'the log keeps the turn (the history stays)');
      assert.ok(log.every(x => x.user_email === r.json.placeholder.email), 'without her address');
      const added = d.prepare("SELECT user_name FROM account_acts WHERE kind='added' AND user_id=?").get(W.fionaId);
      assert.equal(added.user_name, 'A former member', 'the trail still says a member was added');
    });
    assert.deepEqual(leftovers([FIONA.name, FIONA.email]), [], 'nothing anywhere names her');
  });

  test('a namesake: a contact who shares a member\'s name is erased beside her address only; the member keeps theirs', async () => {
    const a2 = rec('MK-A2');
    await H.plantRecord(h, { ...a2, participants: a2.participants.concat([{ id: 'pt-nv', name: 'No Values Legal', email: 'namesake@outside.example', role: 'cpsign' }]) });
    const r = await erase(W.admin, { email: 'namesake@outside.example', kind: 'contact' });
    assert.equal(r.status, 200);
    assert.equal(r.json.nameShared, true, 'the answer says the name is also a member\'s');
    const row = rec('MK-A2').participants.find(p => p.id === 'pt-nv');
    assert.deepEqual([row.name, row.email], ['An outside contact', r.json.placeholder.email], 'her own row is cleared');
    db(d => {
      assert.equal(d.prepare("SELECT COUNT(*) n FROM users WHERE name='No Values Legal'").get().n, 1, 'the member is untouched');
      assert.ok(d.prepare("SELECT COUNT(*) n FROM account_acts WHERE user_name='No Values Legal'").get().n >= 1, 'and so is their own trail');
    });
  });

  test('an address nobody holds: nothing changes, and the answer says nothing was found', async () => {
    const before = db(d => d.prepare('SELECT SUM(version) v FROM contracts').get().v);
    const r = await erase(W.admin, { email: 'never-here@nowhere.example', kind: 'former' });
    assert.equal(r.status, 200);
    assert.equal(r.json.found, false);
    assert.deepEqual([r.json.rows, r.json.contracts.length], [0, 0]);
    assert.equal(db(d => d.prepare('SELECT SUM(version) v FROM contracts').get().v), before);
  });

  /* E7 MEETS RULE 8: the history table only grows — the erasure is the one hand allowed to rewrite a row's personal
     details, only while it holds the permit, and every rewrite is written down by the database itself */
  test('the history after an erasure: rewrites logged, no permit left behind, a hand edit still refused', async () => {
    db(d => {
      assert.equal(d.prepare('SELECT COUNT(*) n FROM history_permit').get().n, 0, 'the permit does not outlive the erasure');
      const logged = d.prepare('SELECT history_id, contract_id, reason, actor FROM history_redactions').all();
      assert.ok(logged.length > 0, 'each rewritten history row is written down');
      assert.ok(logged.every(x => x.reason === 'erase'), 'each says why');
      assert.ok(logged.every(x => x.actor && JSON.parse(x.actor).kind), 'and who did it');
      const id = d.prepare('SELECT id FROM contract_history ORDER BY id DESC LIMIT 1').get().id;
      assert.throws(() => d.prepare("UPDATE contract_history SET changes='{}' WHERE id=?").run(id), /add-only/, 'no permit: refused');
      assert.throws(() => d.prepare('DELETE FROM contract_history WHERE id=?').run(id), /add-only/, 'a delete: refused');
      assert.throws(() => d.prepare('DELETE FROM history_redactions').run(), /add-only/, 'the redaction log cannot be emptied');
      assert.throws(() => d.prepare("UPDATE history_redactions SET reason='x'").run(), /add-only/, 'nor rewritten');
      /* a different angle: even WITH a permit planted, a row's time, kind, contract and versions never move */
      d.exec('BEGIN');
      try {
        /* since Rule 8 D1 (8 Dec 2026) a permit must name an erase record; one that does not is refused */
        assert.throws(() => d.prepare("INSERT INTO history_permit (id, reason) VALUES (1, 'erase')").run(), /names its erase record/);
        d.prepare("INSERT INTO history_permit (id, reason, erase_id) VALUES (1, 'erase', 'planted')").run();
        assert.throws(() => d.prepare("UPDATE contract_history SET at='2000-01-01T00:00:00Z' WHERE id=?").run(id), /add-only/, 'the time never moves');
        assert.throws(() => d.prepare("UPDATE contract_history SET kind='create' WHERE id=?").run(id), /add-only/, 'nor the kind');
        assert.throws(() => d.prepare("UPDATE contract_history SET contract_id='MK-ZZ' WHERE id=?").run(id), /add-only/, 'nor the contract');
        assert.throws(() => d.prepare('UPDATE contract_history SET version_after=version_after+1 WHERE id=?').run(id), /add-only/, 'nor the version');
      } finally { d.exec('ROLLBACK'); }
    });
  });
});
