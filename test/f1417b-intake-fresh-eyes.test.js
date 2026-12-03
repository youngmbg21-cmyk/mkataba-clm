'use strict';
/* f1417b — THE REQUESTS PAGE, FRESH EYES (fresh-eyes check, 3 Dec 2026).
   (1) THE BUILD LINK: "build our own" remembered the request with no template bound (tid null) and that matched EVERY
       template, per browser, for 14 days — a later unrelated paper's "Draft a contract from it" drafted the old
       request. Now: per person, only the bound template, and an unbound link is let go when its sheet closes.
   (2) THE BUTTON HELD BEFORE THE WAIT: three sheets read ev.currentTarget after an await (null by then), so a
       failure threw, said nothing and left the button dead. Now the button is held first.
   AT THE PARENT (1a), (1b), (1c), (2) fail. */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { buildWorld } = require('./world.js');

function ikWorld(){
  const w = buildWorld({ intakeView: true });
  const win = w.win;
  win.state = Object.assign(win.state || {}, { contracts: [], settings: (win.state && win.state.settings) || {} });
  let me = { id: 'u1', name: 'Young Mbagaya', role: 'admin' };
  win.currentUser = () => me;
  win.canEdit = () => true;
  const toasts = [];
  win.toast = (m, k) => { toasts.push({ m: String(m), k }); };
  return { win, toasts, be: u => { me = u; } };
}
const REQ = o => Object.assign({ id: 'REQ-1', title: 'NDA', need: 'x', counterparty: '', folder: '', status: 'open',
  by: { id: 'u9', name: 'Faith Njeri' }, createdAt: new Date().toISOString() }, o || {});
const tick = () => new Promise(r => setTimeout(r, 0));

describe('f1417b (1) the build link is bound, per person, let go with its sheet', () => {
  test('(1a) an unbound link matches no template', () => {
    const { win } = ikWorld();
    win._intakeState.list = [REQ({ id: 'REQ-7' })];
    win.intakeBuildStart('REQ-7');
    assert.equal(win.intakeBuildingFor('TPL-UNRELATED'), null, 'nothing bound yet: no template inherits it');
    win.intakeBuildBind('TPL-1');
    assert.equal(win.intakeBuildingFor('TPL-1'), 'REQ-7', 'the bound one does');
    assert.equal(win.intakeBuildingFor('TPL-2'), null);
  });
  test('(1b) kept per person, not per browser', () => {
    const { win, be } = ikWorld();
    win._intakeState.list = [REQ({ id: 'REQ-7' })];
    win.intakeBuildStart('REQ-7'); win.intakeBuildBind('TPL-1');
    be({ id: 'u2', name: 'Someone Else', role: 'editor' });
    assert.equal(win.intakeBuildingFor('TPL-1'), null, 'another person on this browser never inherits it');
    be({ id: 'u1', name: 'Young Mbagaya', role: 'admin' });
    assert.equal(win.intakeBuildingFor('TPL-1'), 'REQ-7');
  });
  test('(1c) the sheet closed with no Builder bound lets the link go; a bound one stays', async () => {
    const { win } = ikWorld();
    const doc = win.document;
    win._intakeState.list = [REQ({ id: 'REQ-7' })];
    win.intakeBuildStart('REQ-7');
    const sheet = doc.createElement('div'); sheet.id = 'na-root'; doc.body.appendChild(sheet); await tick();
    sheet.remove(); await tick();
    assert.equal(win.ikBuildRead(), null, 'cancelled without building: let go');
    win.intakeBuildStart('REQ-7');
    const s2 = doc.createElement('div'); s2.id = 'na-root'; doc.body.appendChild(s2); await tick();
    win.intakeBuildBind('TPL-1'); s2.remove(); await tick();
    assert.equal(win.intakeBuildingFor('TPL-1'), 'REQ-7', 'the Builder bound it before the sheet closed: kept');
  });
});

describe('f1417b (2) a failed send says so and gives the button back', () => {
  const sheet = win => o => {
    win.document.body.insertAdjacentHTML('beforeend', `<div class="lgp">${o.html}<button type="button" ${o.primary.attr}>go</button></div>`);
  };
  for (const [name, open, box, go] of [
    ['ask', (win, id) => win.intakeAskOpen(id), 'ik-ask-q', 'ik-ask-go'],
    ['answer', (win, id) => win.intakeAnswerOpen(id), 'ik-ans-a', 'ik-ans-go'],
    ['ask for a change', (win, id) => win.intakeCheckAnswer(id, false), 'ik-change-note', 'ik-change-go'],
  ]){
    test(name, async () => {
      const { win, toasts } = ikWorld();
      win._intakeState.list = [REQ({ id: 'REQ-5', status: 'drafted', question: { q: 'Which party?', at: new Date().toISOString() } })];
      win.lgpOpen = sheet(win);
      win.api = async () => { throw new Error('The server said no'); };
      await open(win, 'REQ-5');
      win.document.getElementById(box).value = 'Some words';
      const b = win.document.getElementById(go);
      b.dispatchEvent(new win.MouseEvent('click', { bubbles: true }));
      for (let i = 0; i < 5; i++) await tick();
      assert.equal(b.disabled, false, 'the button is given back');
      assert.ok(toasts.some(t => /server said no/.test(t.m) && t.k === 'err'), 'the failure is said');
    });
  }
});
