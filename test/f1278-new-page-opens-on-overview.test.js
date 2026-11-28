/* f1278 — A NEW PAGE OPENS ON ITS OWN OVERVIEW (owner, 28 Nov 2026: "the conversation history should stay but the
   overview panel should conform to the page's overview"): a page chosen in the jump window puts Jambo's talk view
   away (jamboTalkLeave), and an answer still on its way when the page changed waits quietly behind "Jambo ›" — it
   never turns the new page's side panel back to the old conversation. Nothing said is deleted. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = rel => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
const C = read('js/components.js'), I = read('js/views/inspector.js'), A = read('js/app.js');
const fnOf = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name); return src.slice(i, src.indexOf('\n}', i) + 2); };

test('f1278 (1) jamboTalkLeave puts the talk away and keeps the history', () => {
  const f = fnOf(C, 'jamboTalkLeave');
  assert.match(f, /_jt\.on = false/);
  assert.match(f, /jlTalkLeft\(\)/);
  assert.doesNotMatch(f, /history\s*=|splice|\.length\s*=\s*0/);
  assert.match(C, /jamboTalkClose, jamboTalkLeave,/);
});

test('f1278 (2) the jump window leaves the talk on every page choice, not on an ask', () => {
  const i = A.indexOf('const openItem=it=>{'); assert.ok(i > 0);
  const head = A.slice(i, i + 300);
  assert.match(head, /it\.kind!=='ask'&&typeof window\.jamboTalkLeave==='function'\) window\.jamboTalkLeave\(\)/);
});

test('f1278 (3) a late answer waits quietly on a page just landed on', () => {
  const land = fnOf(I, 'jlTalkLand');
  assert.match(land, /quiet: !!\(typeof ai === 'object' && ai && ai\.busy\)/);
  const left = fnOf(I, 'jlTalkLeft');
  assert.match(left, /_jlTalk\.seen = _jlAiLen\(\)/);
  assert.match(left, /_jlTalk\.quiet = !!\(typeof ai === 'object' && ai && ai\.busy\)/);
  assert.match(I, /jlTalkSync, jlTalkLeft,/);
});
