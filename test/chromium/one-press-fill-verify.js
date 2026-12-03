/* Chromium verification: ONE PRESS FILLS THE FORM (owner's pick "The Legora + Stripe way", 28 Nov 2026).
   ============================================================
   On the New agreement sheet a sentence and Enter: the words are matched at once, then Jambo (stood in for, a little
   slow) fills only what is still empty. While he reads, the line under the box and an owed row say so; after, his
   detail quotes the sentence's words in violet, the free reading's stay green, an answered box keeps its answer, and
   the panel's sentence marks his words. No green "Let Jambo fill the form" anywhere. One Jambo call per press.
   Every wait asks for a state, bounded; a missing part reports, never times out.

   Run: node test/chromium/one-press-fill-verify.js */
const fs = require('node:fs');
const { chromium } = require('playwright-core');
const { startHati, seedWorkspace } = require('../helpers');

const EXEC = process.env.CHROMIUM_BIN || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const results = [];
const check = (name, pass, detail) => { results.push({ name, pass: !!pass }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail != null ? ' — ' + JSON.stringify(detail) : ''}`); };
const until = async (page, fn, arg, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { const v = await page.evaluate(fn, arg).catch(() => null); if (v) return v; await new Promise(r => setTimeout(r, 120)); } return null; };
/* RE-POINTED 3 Dec 2026 (user testing, 2 Dec 2026, owner's "fix all of these": "Material supplied showed as not said yet
   although I wrote silica sand" — draftWordsRead now reads what is supplied at once, "supply of fresh milk" among the
   ways): with the old sentence the free reading filled the material itself, so no gap was left for Jambo and nothing
   could wait for him or be quoted in violet. The sentence still names the material, but where no free pattern reads it
   ("…agreement: fresh milk from …"), so the gap is his to fill with the sentence's own words — what this file measures;
   the payment days are still matched at once and keep their answer. */
const S = 'Two-year raw material agreement: fresh milk from Nandi Dairy, about KES 12m a year, 45-day payment';

(async () => {
  const h = await startHati();
  await seedWorkspace(h);
  const browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 780 } })).newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  let calls = 0, release = null;
  await page.route('**/api/ai/**', async r => {
    const n = r.request().url().replace(/.*\/api\/ai\//, '').split('?')[0];
    /* Jambo is set up in this world: the page's own "is he?" (GET /api/ai/config) is answered so, or a late answer of
       '{}' turned him off before the press and nothing was asked of him (a race, red on 30 Nov 2026) */
    if (n === 'config') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ configured: true }) });
    if (n !== 'draft') return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    calls++;
    const b = JSON.parse(r.request().postData() || '{}');
    await new Promise(res => { release = res; setTimeout(res, 6000); });
    const c = b.candidates.find(x => /raw material/i.test(x.name)) || b.candidates[0];
    const f = (c.fields || []).map(x => ({ k: x.key, l: String(x.label || '') }));
    const fields = [];
    const mat = f.find(x => /material/i.test(x.l)); if (mat) fields.push({ key: mat.k, value: 'Fresh milk', quote: 'fresh milk' });
    const pay = f.find(x => x.k === 'payDays'); if (pay) fields.push({ key: pay.k, value: '30', quote: '' });
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ templateId: c.id, why: 'fits', fields }) });
  });
  try {
    await page.goto(h.base + '/', { waitUntil: 'networkidle' });
    await page.fill('#li-email', 'admin@example.co.ke'); await page.fill('#li-pass', 'adminpassword1'); await page.click('#li-go');
    await until(page, () => typeof window.openNewAgreement === 'function' && !!window.REMOTE && !!window.REMOTE.me, null, 12000);
    await page.evaluate(() => { state.aiConfigured = true; openNewAgreement(); });
    const up = await until(page, () => !!document.getElementById('dr-say'));
    check('0 the sheet is up', !!up);
    check('1 no green "Let Jambo fill the form" press', await page.evaluate(() => !document.getElementById('dr-read')));
    await page.fill('#dr-say', S); await page.keyboard.press('Enter');
    const W = await until(page, () => { const say = document.getElementById('na-jb-say'); const row = document.querySelector('#na-form .na-kt-r.is-jb-wait');
      return say && !say.hidden && row ? { say: say.textContent.trim(), ph: (row.querySelector('input') || {}).placeholder || '' } : null; }, null, 10000);
    check('2a while he reads, the line under the box and an owed row say so', !!W && /Jambo/.test(W.say) && /Jambo/.test(W.ph), W);
    const pay0 = await page.evaluate(() => { const b = document.querySelector('#na-form input[id$="-payDays"]'); return b ? b.value : null; });
    check('2b the words were matched at once (payment days from the sentence)', pay0 === '45', pay0);
    if (release) release();
    const D = await until(page, () => { const say = document.getElementById('na-jb-say'); if (!say || !say.hidden) return null;
      const box = document.querySelector('#na-form input[id$="-material"]'); const row = box && box.closest('.na-kt-r');
      return { mat: box ? box.value : null, jb: !!(row && row.querySelector('.na-q1.is-jb mark')), pay: (document.querySelector('#na-form input[id$="-payDays"]') || {}).value,
        said: !!document.querySelector('#ig-dock .na6-said mark.is-jb') }; }, null, 12000);
    check('3a he filled the gap, quoting the words in violet', !!D && D.mat === 'Fresh milk' && D.jb, D);
    check('3b an answered box keeps its answer (45, not his 30)', !!D && D.pay === '45', D);
    check('3c the panel marks his words in your sentence', !!D && D.said, D);
    check('4 one press, one Jambo call', calls === 1, calls);
    check('no page errors', errors.length === 0, errors.slice(0, 3));
  } catch (e) { check('ran to the end', false, String(e && e.message || e).slice(0, 300)); }
  await browser.close(); await h.stop();
  const bad = results.filter(r => !r.pass);
  console.log(`\n${results.length - bad.length}/${results.length} passed`);
  process.exit(bad.length ? 1 : 0);
})();
