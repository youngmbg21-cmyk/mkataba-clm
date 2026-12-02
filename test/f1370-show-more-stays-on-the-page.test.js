'use strict';
/* f1370 — SHOW MORE STAYS ON THE PAGE (2 Dec 2026, measured by panel-watermark-verify 11): an answer Jambo gave on the
   Board, read in another page's panel, sent its Show more to the Board ("a press in a turn drawn away from its own host:
   go there and press it there") — the reader was taken off Approvals for opening an answer. Show more and an ask-next
   chip are the panel's own: opened where read, asked through the panel's own box; never a trip to the host it was born in.
   AT THE PARENT this fails: the foreign-press handler took every button in the turn. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const fs = require('node:fs');
const path = require('node:path');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'js/components.js'), 'utf8');

function run(press){
  const dom = new JSDOM('<div id="feed"><div class="jb-turn" data-jb-born="ig" data-jb-host="ai" data-jb-turn="0">'
    + '<button data-jb-more>Show more</button><button data-jb-ask="What else?">What else?</button><button data-ca-act="x">Open</button></div></div>');
  const w = dom.window, d = w.document, calls = [];
  const start = SRC.indexOf('var JB_HOST_ROOT'), end = SRC.indexOf('/* ---- THE OVERVIEW, THE LEGORA WAY');
  const fn = new Function('window', 'document', 'jamboConvo', SRC.slice(start, end));
  w.setView = v => calls.push('setView:' + v);
  fn(w, d, () => [{ role: 'assistant', text: 'x' }]);
  d.querySelector(press).click();
  return calls;
}

test('f1370 Show more and an ask-next chip never leave the page; another button of a foreign turn still goes to its host', () => {
  assert.deepEqual(run('[data-jb-more]'), [], 'Show more opens where it is read');
  assert.deepEqual(run('[data-jb-ask]'), [], 'an ask-next chip asks through this panel\'s box');
  assert.deepEqual(run('[data-ca-act]'), ['setView:dashboard'], 'a real act of the Board\'s answer is still pressed on the Board');
});
