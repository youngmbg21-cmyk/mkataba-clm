/* f1403 — FILL, THEN READ; NOTHING LEAVES BEFORE JAMBO HAS READ IT; DATES AND BLANKS THAT REACH THE PAPER (owner,
   2 Dec 2026, MK-520). The owner's picks: "Lock during redlines"; "Send anyway, with a reason" when Jambo cannot read;
   re-read "Only what changed"; our company in "Settings › Company". AT THE PARENT every check below fails.
     1 the stages run Arrive → Fill → Read → Negotiate → Sign → Live (the Dossier, the deal page, the phone: f1396, f1246)
     2 the server refuses every sending door until Jambo has read the version on file: a link (to negotiate, sign or look),
       Send to requester, a new review; a read stamps it; a change makes it stale and the re-read sends only what
       changed; where Jambo cannot read, a person sends anyway with a reason kept in the history
     3 a date typed 2027-03-01, 1 Mar 2027 or 01/03/2027 is kept as a date; a template's "Effective Date" and the
       record's start date are one fact, both ways
     4 the term, payment and notice days and the delivery term reach a company template's matching blanks at creation;
       a blank can take our company's details in one press
   WHO MUST NOT: anyone sends before the read (by any route, straight to the server too); anyone sends anyway while Jambo
   can read; anyone sends anyway without a reason; a Viewer sends anyway. */
'use strict';
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { startHati, startScriptedAi, seedWorkspace, FIXTURES } = require('./helpers');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const T = require('../js/templateform.js');

describe('f1403 2 the server: no send before the read', () => {
  let ai, h, W;
  const WORDS = '<p>1. Supply. The Supplier supplies cartons.</p><p>2. Price. The Buyer pays SEK 100 per carton within 30 days of invoice.</p><p>3. Law. Swedish law governs this agreement.</p><p>4. Term. This agreement runs for two years from signing and renews for one year at a time.</p>';
  const tool = input => [{ type: 'tool_use', id: 'tu', name: 'break_down', input }];
  const readOk = () => tool({ head: 'h', sub: 's', regions: [{ name: 'All', clauses: '1-3', status: 'fine' }], points: [] });
  const put = async (k) => { const r = await W.admin.raw('/api/contracts/' + k.id, { method: 'PUT', body: { contract: k, baseVersion: k._v || 0 } }); assert.equal(r.status, 200, r.text.slice(0, 200)); k._v = r.json.version || ((k._v || 0) + 1); return r; };
  const share = id => W.admin.raw('/api/shares', { method: 'POST', body: { payload: { kind: 'hati-share', contract: { id } }, purpose: 'negotiate', recipient: 'them@example.com' } });
  let k;
  before(async () => {
    ai = await startScriptedAi(); h = await startHati({ ANTHROPIC_BASE_URL: ai.base, HATI_READ_GATE: 'on' }); W = await seedWorkspace(h, { approvalRules: [] });
    k = JSON.parse(JSON.stringify(FIXTURES[0]));
    Object.assign(k, { id: 'MK-RG1', status: 'Draft', redlineText: WORDS, format: 'rich', hash: null, signatures: [], signedAt: null, execution: null });
    await put(k);
  });
  after(async () => { await h.stop(); await ai.stop(); });
  test('the browser is told the gate is on', async () => { assert.equal((await W.admin.json('/api/bootstrap')).readGate, true); });
  test('before the read: a link is refused, said with Read now', async () => {
    const r = await share('MK-RG1');
    assert.equal(r.status, 409); assert.equal(r.json.readGate, true); assert.match(r.json.error, /Jambo needs to read this first/);
    assert.equal((await W.admin.json('/api/contracts/MK-RG1/read-state')).state, 'none');
  });
  test('while Jambo can read, nobody sends anyway', async () => {
    assert.equal((await W.admin.raw('/api/contracts/MK-RG1/read-skip', { method: 'POST', body: { reason: 'urgent' } })).status, 409);
  });
  test('a paper too short to read may go with a reason (fresh-eyes check, 3 Dec 2026)', async () => {
    const t = JSON.parse(JSON.stringify(FIXTURES[0]));
    Object.assign(t, { id: 'MK-RG9', status: 'Draft', redlineText: '<p>1. Pay on time.</p>', format: 'rich', hash: null, signatures: [], signedAt: null, execution: null });
    await put(t);
    assert.equal((await W.admin.raw('/api/contracts/MK-RG9/read-skip', { method: 'POST', body: { reason: 'one line only' } })).status, 200);
    assert.equal((await W.admin.json('/api/contracts/MK-RG9/read-state')).state, 'skipped');
  });
  test('a read of the contract stamps it; the link goes', async () => {
    ai.reset(); ai.script(readOk());
    const rd = await W.admin.raw('/api/ai/breakdown', { method: 'POST', body: { text: WORDS.replace(/<[^>]+>/g, ' ').repeat(3), contractId: 'MK-RG1' } });
    assert.equal(rd.status, 200, rd.text.slice(0, 200));
    assert.equal((await W.admin.json('/api/contracts/MK-RG1/read-state')).state, 'read');
    assert.notEqual((await share('MK-RG1')).status, 409);
  });
  test('a change makes the read stale; only the changed paragraph is asked again', async () => {
    const full = await W.admin.json('/api/contracts/MK-RG1');
    const c = full.contract || full; c._v = c._v || c.version;
    c.redlineText = WORDS.replace('within 30 days', 'within 45 days');
    await put(c);
    const st = await W.admin.json('/api/contracts/MK-RG1/read-state');
    assert.equal(st.state, 'stale'); assert.deepEqual(st.changed, ['2. Price. The Buyer pays SEK 100 per carton within 45 days of invoice.']);
    assert.equal((await share('MK-RG1')).status, 409);
    ai.reset(); ai.script(tool({ head: 'h', sub: 's', regions: [], points: [] }));
    const rd = await W.admin.raw('/api/ai/breakdown', { method: 'POST', body: { text: st.changed.join('\n'), contractId: 'MK-RG1', delta: true } });
    assert.equal(rd.status, 200, rd.text.slice(0, 200));
    assert.equal((await W.admin.json('/api/contracts/MK-RG1/read-state')).state, 'read');
  });
  test('a review asked of an unread contract is refused on its save', async () => {
    const k2 = JSON.parse(JSON.stringify(FIXTURES[0]));
    Object.assign(k2, { id: 'MK-RG2', status: 'Draft', redlineText: WORDS, format: 'rich', hash: null, signatures: [], signedAt: null, execution: null });
    await put(k2);
    const full = await W.admin.json('/api/contracts/MK-RG2'); const c = full.contract || full;
    c.review = { requests: [{ id: 'REV-1', status: 'open', by: 'Amina', reviewer: { name: 'Restricted Legal' }, changeIds: [], at: new Date().toISOString() }] };
    const r = await W.admin.raw('/api/contracts/MK-RG2', { method: 'PUT', body: { contract: c, baseVersion: c._v || c.version } });
    assert.equal(r.status, 409); assert.equal(r.json.readGate, true);
  });
  test('a read that failed: send anyway needs a reason, and it is kept in the history', async () => {
    ai.reset(); ai.script([{ type: 'text', text: 'no tool' }]);
    await W.admin.raw('/api/ai/breakdown', { method: 'POST', body: { text: WORDS.replace(/<[^>]+>/g, ' ').repeat(3), contractId: 'MK-RG2' } });
    assert.equal((await W.admin.json('/api/contracts/MK-RG2/read-state')).canSkip, true);
    assert.equal((await W.admin.raw('/api/contracts/MK-RG2/read-skip', { method: 'POST', body: { reason: '' } })).status, 400);
    const ok = await W.admin.raw('/api/contracts/MK-RG2/read-skip', { method: 'POST', body: { reason: 'Jambo is down; the buyer needs it today.' } });
    assert.equal(ok.status, 200); assert.equal(ok.json.state.state, 'skipped');
    const c = (await W.admin.json('/api/contracts/MK-RG2')); const cc = c.contract || c;
    assert.ok((cc.audit || []).some(a => /Jambo is down/.test(a.detail || '')), 'kept in the history');
    assert.notEqual((await share('MK-RG2')).status, 409);
  });
});

describe('f1403 2 the browser asks the same at every door', () => {
  test('the Send screen, a review, Send to requester, Word and PDF each ask before they open', () => {
    assert.match(R('js/core.js'), /if\(opts\.purpose!=='colleague' && typeof readGateOn==='function' && readGateOn\(c\) && !\(await readGateAsk\(c\)\)\) return;/);
    assert.match(R('js/review.js'), /window\.readGateAsk\(c\)\.then\(ok => \{ if \(ok\) openReviewAskModal\(/);
    assert.match(R('js/views/intake.js'), /readGateAsk\(rgC\)\.then/);
    assert.match(R('js/views/contract.js'), /readGateAsk\(c\)\.then\(ok=>\{ if\(ok\) exportWordTracked\(/);
    assert.match(R('js/views/portal.js'), /readGateAsk\(c\)\.then\(ok => \{ if \(ok\) exportPDF\(/);
  });
  test('Read now re-reads only what changed; the read names its contract', () => {
    const RG = R('js/readgate.js');
    assert.match(RG, /contractId: c\.id, delta: true/);
    assert.match(R('js/views/breakdown.js'), /Object\.assign\(\{ text, contractId: live\.id \}/);
    assert.match(R('js/app.js'), /import '\.\/readgate\.js';/); assert.match(R('test/world.js'), /'js\/readgate\.js'/);
  });
});

describe('f1403 3 4 dates and blanks reach the paper', () => {
  test('a typed date in the ways people write one', () => {
    assert.deepEqual(['2027-03-01', '1 Mar 2027', '01/03/2027', '1.3.2027', 'March 1, 2027'].map(T.tplDateRead), Array(5).fill('2027-03-01'));
    assert.equal(T.tplDateRead('202703-01-dd'), ''); assert.equal(T.tplDateRead('31/02/2027'), '');
    assert.match(R('js/paperdesk.js'), /<input type="text" class="pd2-bl-in\$\{cls\}\$\{date \? ' is-date' : ''\}"/);
  });
  test('a template field and the record are one fact, both ways', () => {
    const c = { fields: { effDate: '2027-03-01', termYears: '2', payDays: '30' }, templateForm: { fields: [
      { fieldKey: 'eff', label: 'Effective Date', fieldType: 'date' }, { fieldKey: 'term', label: 'Initial Term (years)', fieldType: 'number' },
      { fieldKey: 'pay', label: 'Payment Terms (days)', fieldType: 'number' }, { fieldKey: 'dep', label: 'Depositor Legal Name', fieldType: 'short_text' },
      { fieldKey: 'end', label: 'Expiry Date', fieldType: 'date' }], values: { end: '2029-02-28' } } };
    assert.deepEqual([...T.tplFormFromRecord(c)].sort(), ['eff', 'pay', 'term']);
    assert.equal(c.templateForm.values.eff, '2027-03-01'); assert.equal(c.templateForm.values.dep, undefined, 'a party is never guessed');
    assert.deepEqual([...T.tplRecordFromForm(c)], ['expiry']); assert.equal(c.expiry, '2029-02-28');
    assert.match(R('js/paperdesk.js'), /if \(n\) pdTplSync\(c\);/);
  });
  test('the form\'s answers reach a company template\'s blanks at creation; our company in one press', () => {
    assert.match(R('server/server.js'), /if \(tplFormFromRecord\(c, \{ ours: [^\n]{0,260}\}\)\.length\) c\.redlineText = templateFormDocHtml\(c\.templateForm\);/);
    assert.match(R('js/views/templatelib.js'), /termYears: essentials\.termYears \|\| '', payDays: essentials\.payDays/);
    assert.match(R('js/views/templatebuilder.js'), /data-tbf-org="\$\{k\}"/);
    assert.match(R('js/views/templatebuilder.js'), /\[\['company_name', 'tbf_org_name'\], \['address', 'tbf_org_addr'\], \['registration_number', 'tbf_org_reg'\]\]/);
  });
});
