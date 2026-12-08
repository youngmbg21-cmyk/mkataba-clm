/* ============================================================
   NO ERROR IS SWALLOWED SILENTLY (security round 2, Rule 10, 7 Dec 2026: "Log in every catch; add no-empty and
   promise lint rules. Proof: lint fails on an empty catch; a forced database failure is logged.")
   ============================================================
   THE ONE WRITER OF "IT FAILED AND HaTi CARRIED ON". Where a catch keeps going — a fallback value, a best-effort
   clean-up, a side record beside the main write, a feature the browser lacks — the failure is still WRITTEN DOWN, by
   this one function, the same on both hosts: the server's log (node) and the browser's console. Every catch in
   server/ and js/ either uses its error (passes it on, replies with it, logs it through srvFailLog) or throws, or
   calls this; the lint rule hati/no-silent-catch (eslint.config.js) and audit-tests/rule10-no-silent-errors.test.js
   hold every place to it.

   WHAT THE LINE SAYS, AND WHAT IT NEVER SAYS (E13). The place (`where`, a function or route name written in the
   code), a short reference a person can quote, the error's kind and the code location it came from, and its message
   with every quoted part, address and link taken out — a JSON parse error quotes the text it could not read, a file
   error quotes a path, and neither is the host's business. No contract words, no names, no addresses.

   A CAP IS A FACT, NEVER A SILENT TRIM. A catch inside a loop can fire a thousand times; the same place is written
   once a minute, and the next line counts how many more there were in between — nothing is dropped unsaid.

   Both hosts read this file: js/app.js imports it FIRST, the server requires it before anything else that might
   catch. A file that node or a test sandbox loads alone reaches it through globalThis.
   ============================================================ */

/* the same place written at most once in this many milliseconds; the next line counts the ones between */
const QUIET_EVERY_MS = 60000;
/* letters only, none that reads as another (the server's SRV_FAIL_REF_ABC): a reference read aloud is not misheard */
const QUIET_REF_ABC = 'ACDEFGHJKLMNPQRTUVWXY';

function hatiQuietRef() {
  let s = '';
  for (let i = 0; i < 8; i++) s += QUIET_REF_ABC[Math.floor(Math.random() * QUIET_REF_ABC.length)];
  return 'Q-' + s;
}

/* The words of the line, E13-clean: the kind (a code such as SQLITE_CONSTRAINT or ENOENT, else the class), the
   first place in OUR code it came from (file:line), and the message with quoted parts, addresses and links cut. */
function hatiQuietWords(e) {
  if (e == null) return 'no error object';
  const isObj = typeof e === 'object' || typeof e === 'function';
  const kind = isObj ? String(e.code || (e.constructor && e.constructor.name) || 'Error') : typeof e;
  const raw = isObj ? (e.message != null ? String(e.message) : '') : (typeof e === 'string' ? e : String(e));
  const msg = raw
    .replace(/"[^"]*"|'[^']*'|`[^`]*`|“[^”]*”|‘[^’]*’/g, '…')
    .replace(/\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b/g, '…')
    .replace(/\b(?:https?|wss?|file):\/\/\S+/gi, '…')
    .replace(/(?:\/[^\s/:]+){2,}/g, '…')
    .replace(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g, '…')
    .replace(/\s+/g, ' ').trim().slice(0, 160);
  const stack = isObj && typeof e.stack === 'string' ? e.stack : '';
  const at = /(?:\/|\\)((?:server|js)(?:\/|\\)[\w./\\-]+\.js):(\d+)/.exec(stack);
  return kind + (msg ? ': ' + msg : '') + (at ? ' (at ' + at[1].replace(/\\/g, '/') + ':' + at[2] + ')' : '');
}

/* `where` is the place, written in the code; `e` is what was caught. Returns the reference written. */
function hatiQuiet(where, e) {
  const book = hatiQuiet.book || (hatiQuiet.book = new Map());
  const place = String(where || 'a step').slice(0, 120);
  const nowMs = Date.now();
  const seen = book.get(place);
  if (seen && nowMs - seen.at < QUIET_EVERY_MS) { seen.more++; return seen.ref; }
  const ref = hatiQuietRef();
  const more = seen && seen.more ? ` (${seen.more} more here since the last line)` : '';
  book.set(place, { at: nowMs, more: 0, ref });
  const line = `[hati] ${place} failed and HaTi carried on — reference ${ref}: ${hatiQuietWords(e)}${more}`;
  if (typeof console !== 'undefined' && console && typeof console.warn === 'function') console.warn(line);
  return ref;
}

const QUIET_API = { hatiQuiet, hatiQuietWords, QUIET_EVERY_MS };
if (typeof module !== 'undefined' && module.exports) module.exports = QUIET_API;
if (typeof globalThis !== 'undefined') Object.assign(globalThis, QUIET_API);
