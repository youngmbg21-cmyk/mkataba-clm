'use strict';
/* f972 — THE NEW LOOK'S LETTER AND STATUS PAGE, AS DRAWN (owner, 31 Oct 2026: "Email as drawn, Jambo on press";
   "Both pages as drawn"). The email (js/sharemail.js, both hosts) opens "Dear", carries the note, their link as one
   plain line and "Kind regards" with the sender — no button; with no note the answers are said so it is never empty.
   Where the deal stands reads ONE reading (dpPage in js/dealstands.js) on both hosts. At the parent every claim fails. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const M = require('../js/sharemail.js');
const DS = require('../js/dealstands.js');
const SRV = fs.readFileSync(path.join(__dirname, '..', 'server', 'server.js'), 'utf8');
const base = { channel: 'email', purpose: 'negotiate', sender: 'Amina Otieno', org: 'Highland Corporate Ltd', cName: 'Parcel Delivery SaaS',
  recName: 'Erik Lindqvist', link: 'https://hati.example/#share=t:abc', round: 1, drawn: true,
  answers: { asked: 2, lines: [{ clause: 'Clause 5 · Payment', say: 'they propose 45 days (you asked for 60).' }], own: [] } };
test('1 the drawn letter: Dear, the note, the link as one line, Kind regards and the sender; no button', () => {
  const m = M.shareMailOf(Object.assign({}, base, { message: 'Thank you for your round.' }));
  assert.match(m.body, /^Dear Erik,\n\nThank you for your round\./);
  /* RE-POINTED 14 Nov 2026 (the email, refined: the owner's yes): one sentence says what it is, and the small print
     follows the signature */
  /* RE-POINTED 15 Nov 2026 (owner: "shorten it to 'Round 2 is ready for you to read.'"): the round only; the subject names the agreement */
  assert.match(m.body, /\nRound 1 is ready for you to read\. You can reply with your own changes\.\n\nOpen round 1:\n/);
  assert.match(m.body, /\nhttps:\/\/hati\.example\/#share=t:abc\n\nKind regards,\nAmina Otieno\nHighland Corporate Ltd\n\nThis link is for you\. Replies to this email reach Amina Otieno\.$/);
  assert.ok(!m.parts.some(p => p.k === 'btn'), 'no button');
  assert.ok(!/answered/.test(m.body), 'the note carries the answers, not a list');
  assert.match(m.html, /<a href="https:\/\/hati\.example\/#share=t:abc"/);
});
/* RE-POINTED 11 Nov 2026 (the send page "The SAP Way", owner: "Button in both"): the link in the HTML part is a
   filled green button, as the send screen draws it; the plain-text part keeps the words over the address */
test('1b the invitation wears the other letters\' shape (owner, 8 Nov 2026): the same type, the link a button (11 Nov 2026), name over title and company', () => {
  const m = M.shareMailOf(Object.assign({}, base, { title: 'Head of Legal' }));
  const r = M.reminderMailOf({ sender: 'Amina Otieno', title: 'Head of Legal', org: 'Highland Corporate Ltd', cName: 'Parcel Delivery SaaS', link: 'https://hati.example/#share=t:abc' });
  const shell = h => h.slice(0, h.indexOf('>') + 1);
  assert.equal(shell(m.html), shell(r.html), 'one shell: the same font, size, ink and width');
  assert.match(m.html, /<a href="https:\/\/hati\.example\/#share=t:abc" style="display:inline-block;background:#0b7a5f;color:#ffffff;[^"]*">Open round 1<\/a><\/p>/);
  assert.match(m.body, /\nOpen round 1:\nhttps:\/\/hati\.example\/#share=t:abc\n/);
  assert.match(m.html, /Amina Otieno<br><span[^>]*>Head of Legal, Highland Corporate Ltd<\/span>/);
  /* RE-POINTED 14 Nov 2026 (Plain letter, the owner's pick by name): the round is one sentence in the sender's voice */
  assert.match(m.html, /<p style="margin:0 0 14px;white-space:pre-wrap">We propose 45 days for clause 5, Payment \(you asked for 60\)\.<\/p>/);
  assert.match(m.body, /Kind regards,\nAmina Otieno\nHead of Legal, Highland Corporate Ltd\n\nThis link is for you\./);
  /* the company's name leads the HTML, quiet; the small print closes it under a hairline */
  assert.match(m.html, /^<div[^>]*><p style="[^"]*text-transform:uppercase[^"]*">Highland Corporate Ltd<\/p>/);
  assert.match(m.html, /border-top:1px solid #d0d5dd;font-size:13px;color:#667085">This link is for you\./);
});
test('2 with no note the answers are said, so the letter is never empty', () => {
  const m = M.shareMailOf(base);
  /* RE-POINTED 14 Nov 2026 (Plain letter): one sentence, no list */
  assert.match(m.body, /^Dear Erik,\n\nWe propose 45 days for clause 5, Payment \(you asked for 60\)\.\n\nRound 1 is ready/);
});
test('3 without the switch the letter is as before (Hello, the button)', () => {
  const m = M.shareMailOf(Object.assign({}, base, { drawn: false }));
  assert.match(m.body, /^Hello Erik,/); assert.ok(m.parts.some(p => p.k === 'btn'));
});
test('4 the status page as drawn reads the one reading, after the route, in literal values', () => {
  assert.match(SRV, /const \{ dpPage(?:, dsShownOf)? \} = require\('\.\.\/js\/dealstands\.js'\);/);
  const page = SRV.slice(SRV.indexOf('function dealPageDrawnHtml'), SRV.indexOf('function dealPageDrawnHtml') + 6000);
  /* RE-POINTED 29 Nov 2026 (Deep Check round 3, "the status page counts only what went", dsShownOf): the page asks
     the one reading with `shared`, so it counts only what was sent */
  assert.ok(/const P = dpPage\(c, D(?:, \{ shared: true \})?\);/.test(page), 'the one reading, as shared');
  assert.ok(!/var\(--|:root/.test(page.slice(0, page.indexOf('\n}\n'))), 'a standalone page has no stylesheet to read');
  for (const tag of ['<form', '<input', '<button', '<script']) assert.ok(!page.slice(0, page.indexOf('\n}\n')).includes(tag), tag);
});
test('5 dpPage: positions in a few words, the clause as §, the party by its first word, agreed by number', () => {
  const c = { negotiation: { baselineBody: '<h2>1. Scope</h2><p>x</p><h2>5. Payment</h2><p>within 30 days</p>' },
    changes: [{ id: 'CHG-1', clauseId: 'a', clauseLabel: 'Clause 5 · Payment', authorSide: 'counterparty', status: 'pending',
      ops: [{ op: 'keep', text: 'within ' }, { op: 'del', text: '30' }, { op: 'ins', text: '60' }, { op: 'keep', text: ' days' }] }] };
  const D = { parties: [{ name: 'Highland Corporate Ltd', ours: true }, { name: 'Parcelway Logistics Ltd', ours: false }], round: 1, total: 1, open: 1, agreed: false, executed: false, move: { party: 'Highland Corporate Ltd' } };
  const P = DS.dpPage(c, D);
  assert.deepEqual(P.rows[0], { clause: '§ 5 Payment', ours: { words: '30 days', more: 0 }, theirs: { words: '60 days', more: 0 }, move: 'Highland' });
  assert.deepEqual(P.agreed, ['§ 1 Scope']);
  assert.equal(P.us, 'Highland'); assert.equal(P.them, 'Parcelway');
});
