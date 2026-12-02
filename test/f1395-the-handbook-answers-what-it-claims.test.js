'use strict';
/* f1395 — THE HANDBOOK ANSWERS WHAT IT CLAIMS (owner, 2 Dec 2026: "how do i change the language in my settings" was answered
   with the six switches of chapter 7.3 — review, the desk, a guest's code, two-step, away, your data — none about language)
   (1) A WORD A CHAPTER CLAIMS IS A WORD IT SAYS: every "how do I …" word, in both books, appears in its own chapter's
       text, or stood as a plain synonym on 2 Dec 2026 (test/hbk-words-known.json, which only SHRINKS)
   (2) Your language and Events out (webhooks) have chapters of their own, found by the question in both books
   (3) ONE QUESTION, ITS ONE STEP: a question pointing at one step of a long chapter is answered with that step,
       "Step i of n", a walk from there and "All n steps"; a question naming no step, or a tie, gets the list
   (2b) ONE CLEANING FOR BOTH SIDES: the question lost its hyphens while a chapter's "two-step" kept them, so it never
       matched (hbkClean); and "page numbers" fell to the Board's "numbers" — the look claims its own parts
   AT THE PARENT every claim FAILS: 7.3 claims "language", there is no 7.7 or 7.8, and no teachStepFocus. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const H = require('../js/handbook.js');
const { unsaidWords } = require('./hbk-words-said.js');
const KNOWN = require('./hbk-words-known.json');
const TEACH = fs.readFileSync(path.join(__dirname, '..', 'js', 'teach.js'), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const region = (src, name) => { const code = strip(src); const at = code.indexOf('function ' + name + '(');
  assert.ok(at > -1, 'no function ' + name); const open = code.indexOf('{', code.indexOf(')', at)); let d = 0;
  for (let i = open; i < code.length; i++){ if (code[i] === '{') d++; else if (code[i] === '}' && !--d) return code.slice(at, i + 1); } };
const ch = k => H.HANDBOOK_CHAPTERS.find(c => c.k === k);

test('f1395 (1) every word a chapter claims is said in it, or a known synonym (the list only shrinks)', () => {
  const now = unsaidWords();
  const fresh = now.filter(x => !KNOWN.includes(x));
  assert.deepEqual(fresh, [], 'a chapter claims a word it never explains: write the step, or give the word to the chapter that does');
  const stale = KNOWN.filter(x => !now.includes(x));
  assert.deepEqual(stale, [], 'a known synonym is said now (or gone): take it off test/hbk-words-known.json');
  assert.ok(KNOWN.length <= 120, 'the known list only shrinks');
});

test('f1395 (2) your language and events out have their own chapters, found by the question', () => {
  assert.ok(!ch('7.3').words.en.includes('language') && !ch('7.3').words.sv.includes('språk'), 'the switches no longer claim language');
  assert.ok(!ch('7.2').words.en.includes('retention'), 'streams never claimed record retention (retention is money held back)');
  assert.ok(!ch('7.5').words.en.includes('webhooks'), 'Jambo\'s settings never held webhooks');
  assert.equal(H.hbkFind('how do i change the language in my settings', 'en').k, '7.7');
  assert.equal(H.hbkFind('hur byter jag språk', 'sv').k, '7.7');
  assert.equal(H.hbkFind('how do I set up a webhook', 'en').k, '7.8');
  assert.equal(H.hbkFind('hur lägger jag till en webhook', 'sv').k, '7.8');
  /* one cleaning for both sides: a hyphenated word finds its chapter; the look's parts are the look's */
  assert.equal(H.hbkFind('how do i turn on two-step sign-in', 'en').k, '7.3', 'two-step finds the switches, not signing');
  assert.equal(H.hbkFind('how do i add page numbers', 'en').k, '7.6', 'page numbers are the company look, not the Board');
  assert.equal(H.hbkFind('hur lägger jag till sidnummer', 'sv').k, '7.6');
  for (const k of ['7.7', '7.8']) assert.ok(ch(k).how.every(s => s.en && s.sv && s.short && s.short.en && s.short.sv), k + ' whole in both books');
});

test('f1395 (3) a question pointing at one step is answered with that step', () => {
  const ctx = { teachPlain: v => typeof v === 'string' ? v : (v && v.en) || '' }; vm.createContext(ctx);
  const skip = strip(TEACH).match(/const TEACH_STEP_SKIP = [\s\S]*?\.split\(' '\)\);/);
  assert.ok(skip, 'the words that name no step are listed');
  vm.runInContext(skip[0] + '\n' + region(TEACH, 'teachWalkSteps') + '\n' + region(TEACH, 'teachStepFocus') + '\nthis.F = teachStepFocus;', ctx);
  const sw = ch('7.3');
  assert.equal(ctx.F(sw, 'how do I turn on two-step sign-in'), 4, 'two-step is step 4 of the switches');
  assert.equal(ctx.F(sw, 'how do I set up away when I am on leave'), 3, 'away is step 3');
  assert.equal(ctx.F(sw, 'how do I change my settings'), 0, 'naming no step: the whole list');
  assert.equal(ctx.F(ch('7.7'), 'change the language'), 0, 'a short chapter is always the whole list');
  const how = region(TEACH, 'teachHowTurn');
  assert.match(how, /teachStepFocus\(c, q\)/, 'the answer asks which step');
  assert.match(how, /teach_step_of/, 'it says "Step i of n"');
  assert.match(how, /teach: 'step', k: c\.k, i/, 'the walk starts on that step');
  assert.match(how, /teach_all_steps[\s\S]*teach: 'how'/, '"All n steps" brings the list');
  assert.match(region(TEACH, 'teachChoicePress'), /c\.teach === 'how'\) return teachPush\(teachHowTurn\(c\.k\)\)/);
  assert.match(region(TEACH, 'teachSay'), /teachHowTurn\(k, q\)/, 'the question is handed to the answer');
});
