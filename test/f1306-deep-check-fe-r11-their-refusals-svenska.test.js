/* DEEP CHECK ROUND 11 (fresh eyes, separate reviewer) — found 30 Nov 2026.
   THE PROMISE: every refusal on the other side's page says why and what to do next, in English AND Swedish.
   THE GAP: R11-5 gave Who does what's refusals their Swedish; the answers, notes, likes and read-only links did not
   have it — a Swedish guest was told in English that the link is for review and not for signing, that nobody is named
   to sign yet, that the copy was superseded, handed over or executed, that it is not their turn, that a view, history,
   status or adviser's link does nothing else — and their page itself said its read-only reasons in English (the wall
   over the Redlines, the reason where the verbs would be, the foot of the negotiation). */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I = require('../js/i18n.js');
const sv = fn => { const was = global.currentUser; try { global.currentUser = () => ({ lang: 'sv' }); return fn(); } finally { global.currentUser = was; } };
const SRC = fs.readFileSync(path.join(__dirname, '..', 'server', 'server.js'), 'utf8').replace(/'\s*\+\s*'/g, '');   /* a sentence written in pieces is read whole */
/* sentences said whole, exactly as the server writes them (each is checked to be in the server's source) */
const WHOLE = [
  'This link was sent for advice on named clauses. You can read those clauses and leave notes on them, and nothing else — there is nothing here to sign and no wording to change. Reply to the person who sent it if you need more.',
  'This is a history link. It shows the record of the negotiation, and nothing else — there is no wording on it to answer and nothing to sign. Ask the person who sent it if you need to respond.',
  'This is a status link. It shows where the deal stands, and nothing else — there is no copy of the contract behind it and nothing to sign. Ask the person who sent it if you need more.',
  'This is a view-only link. It can show the contract, and nothing else. Ask the person who sent it if you need to respond.',
  'This link was sent for review, not for signature. It can carry proposed changes, comments and an acceptance of the wording — but nothing can be signed on it. Ask the sender for a signing link.',
  'This contract is for review only. Nobody has been named to sign it yet, so nothing can be signed on this link. You can still read it, comment, propose changes or say you are happy with the wording — and the sender will send a signing link when they are ready.',
  'This contract has been put on hold while a dispute is dealt with, so it cannot be signed. The sender will be in touch when it is released.',
  'This signing step has already been completed.',
  'This signing step has already been completed — nothing on this link is left to do.',
  "It is not your turn to sign yet — the sender's own signatures are not complete. This page will come alive when they are.",
  'A name and a message are required',
  'That is not one of the likes.',
  'Message not found',
  "An adviser's link has no room of its own here.",
  'This contract has no form to fill',
  'This share link was withdrawn by the sender. Ask them to reshare if you still need access.',
  'This share link has expired. Ask the sender to reshare the contract.',
  'The signature image could not be read — draw or type your signature again.',
];
/* sentences with a date, a name or a list inside them (each one's fixed part is checked in the source) */
const SHAPED = [
  ['This copy of the contract has been superseded — a newer version was sent to you on 2026-11-02. Open the most recent link and respond there.', ' — a newer version was sent to you on ', '2026-11-02'],
  ['The negotiation on this contract has closed and a signing link was issued on 2026-11-02. Open that link to sign.', 'a signing link was issued on ', '2026-11-02'],
  ['The agreed wording was handed over as a Word file on 2026-11-02 to be signed on your side. Nothing more can be answered on this link — ask the sender to reopen the negotiation if something has to change.', ' to be signed on your side. Nothing more can be answered on this link', '2026-11-02'],
  ['This contract has been executed and sealed (2026-11-02) — it can no longer be answered from this link. If something has to change, ask the sender to record an amendment.', ' — it can no longer be answered from this link. If something has to change,', '2026-11-02'],
  ['This contract has been executed and sealed — it can no longer be answered from this link. If something has to change, ask the sender to record an amendment.', ' — it can no longer be answered from this link. If something has to change,', null],
  ['It is not your turn to sign yet — Grace Njeri signs before you on the agreed order. This page will come alive when they have signed.', 'signs before you on the agreed order. This page will come alive when they have signed.', 'Grace Njeri'],
  ['Answer the open point first (1. Payment). Then you can sign.', "'Answer the open point'", '1. Payment'],
  ['Answer the open points first (1. Payment, 4. Term). Then you can sign.', "'. Then you can sign.'", '4. Term'],
];
test('FE-R11 every sentence checked is the server\'s own', () => {
  const missing = WHOLE.filter(s => !SRC.includes(s) && !SRC.includes(s.replace(/'/g, "\\'")));
  assert.deepEqual(missing, [], 'drifted from the server: ' + missing.join(' | '));
  for (const [, part] of SHAPED) assert.ok(SRC.includes(part), 'drifted from the server: ' + part);
});
test('FE-R11 their page\'s refusals read in Svenska', () => {
  const english = WHOLE.filter(en => sv(() => I.srvMsg(en)) === en);
  assert.deepEqual(english, [], 'still said in English to a Swedish reader: ' + english.join(' | '));
  for (const [en, , kept] of SHAPED) {
    const said = sv(() => I.srvMsg(en));
    assert.notEqual(said, en, 'still said in English to a Swedish reader: ' + en);
    if (kept) assert.ok(said.includes(kept), 'the date or name is kept: ' + said);
    assert.ok(!/undefined/.test(said), 'nothing missing in: ' + said);
  }
});
test('FE-R11 their page says its read-only reasons through the book', () => {
  const P = fs.readFileSync(path.join(__dirname, '..', 'js', 'views', 'portal.js'), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '');
  for (const en of ['This contract has been executed and sealed — the wording is final.',
    'This copy has been superseded — a newer link was sent to you',
    'This link has already been answered. Ask the sender for a fresh one',
    'This copy has no channel back — reply to the email you received, or ask the sender',
    "'This copy is read-only.'",
    'This is the agreed wording, shown so you can see what changed before you sign.',
    'This copy was shared as a self-contained link',
    'This link was sent to you for signature — ask '])
    assert.ok(!P.includes(en), 'their page says this in English only: ' + en);
  for (const k of ['po_ro_executed', 'po_ro_superseded_open', 'po_ro_answered', 'po_ro_no_channel', 'po_ro_agreed_sign', 'po_ro_plain', 'po_discuss_off', 'po_sign_link_only']) {
    const en = I.t(k), s = sv(() => I.t(k));
    assert.notEqual(en, k, k + ' is in the English book');
    assert.notEqual(s, en, k + ' is in the Swedish book');
  }
});
