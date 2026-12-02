/* ============================================================
   THE BOOK OF MARKS — every small picture HaTi draws (owner, 2 Dec 2026)
   ============================================================
   "the symbols for each functionality ... specific to hati and not android or apple. I need one source of truth for
   the ones attached in the image and all others on hati" — and, shown four sets drawn on the jump window, "yes" to
   Fluent flat. An emoji is a character the reader's phone or computer draws, so one mark looked different on an
   iPhone, an Android phone and a Windows laptop, and was sometimes missing. HaTi now draws its own: each mark is a
   small finished picture (Microsoft's Fluent Emoji, flat, MIT licence), carried in vendor/marks-fluent-flat-<n>.js and
   drawn inline, so every device shows the same thing, in the first frame, on a page, a pop-up or a standalone copy.

   THIS FILE IS THE ONLY PLACE AN EMOJI IS WRITTEN (f1398 fails one anywhere else in js/, index.html or server/):
     MARK_EMOJI  every picture by name, and the emoji it stands for (a like is stored as that emoji);
     MARK_PAGE   the mark each page wears (the jump window, Settings) — was LP_EMOJI and SDD_EMOJI.page, two lists;
     MARK_AREA   the six Settings areas; MARK_ROW each Settings row (was SDD_EMOJI.area / .row);
     MARK_LIKES  the six likes under a note, in order (the stored keys are their emoji).
   A mark is drawn by markHtml(name) and nothing else. A mark is a MARK, never a button's words (f385): it is
   aria-hidden, and the words beside it carry the meaning.
   A new mark: add its name here, then write the pictures again (test/marks-build.js, a new file number). */

const MARK_ART_SRC = 'vendor/marks-fluent-flat-1.js';
const MARK_EMOJI = {
  'artist-palette': '🎨',
  'balance-scale': '⚖️',
  'bar-chart': '📊',
  'beach-with-umbrella': '🏖️',
  'bell': '🔔',
  'bullseye': '🎯',
  'bust-in-silhouette': '👤',
  'busts-in-silhouette': '👥',
  'calendar': '📅',
  'card-index': '📇',
  'card-index-dividers': '🗂️',
  'check-mark-button': '✅',
  'chequered-flag': '🏁',
  'clipboard': '📋',
  'compass': '🧭',
  'credit-card': '💳',
  'crescent-moon': '🌙',
  'currency-exchange': '💱',
  'desktop-computer': '🖥️',
  'dollar-banknote': '💵',
  'electric-plug': '🔌',
  'envelope': '✉️',
  'envelope-with-arrow': '📩',
  'eye': '👁️',
  'eyes': '👀',
  'face-with-tears-of-joy': '😂',
  'folded-hands': '🙏',
  'footprints': '👣',
  'gear': '⚙️',
  'globe-with-meridians': '🌐',
  'graduation-cap': '🎓',
  'hammer-and-wrench': '🛠️',
  'handshake': '🤝',
  'high-voltage': '⚡',
  'hourglass-done': '⌛',
  'inbox-tray': '📥',
  'input-numbers': '🔢',
  'key': '🔑',
  'label': '🏷️',
  'laptop': '💻',
  'locked': '🔒',
  'locked-with-key': '🔐',
  'locked-with-pen': '🔏',
  'magic-wand': '🪄',
  'magnifying-glass-tilted-left': '🔍',
  'memo': '📝',
  'necktie': '👔',
  'newspaper': '📰',
  'office-building': '🏢',
  'open-book': '📖',
  'open-mailbox-with-raised-flag': '📬',
  'outbox-tray': '📤',
  'package': '📦',
  'page-facing-up': '📄',
  'page-with-curl': '📃',
  'pen': '🖊️',
  'pencil': '✏️',
  'pushpin': '📌',
  'railway-track': '🛤️',
  'receipt': '🧾',
  'red-heart': '❤️',
  'repeat-button': '🔁',
  'right-arrow-curving-left': '↩️',
  'robot': '🤖',
  'rocket': '🚀',
  'scissors': '✂️',
  'scroll': '📜',
  'shield': '🛡️',
  'sparkles': '✨',
  'speaking-head': '🗣️',
  'speech-balloon': '💬',
  'star': '⭐',
  'stop-button': '⏹️',
  'stopwatch': '⏱️',
  'test-tube': '🧪',
  'thumbs-up': '👍',
  'warning': '⚠️',
  'writing-hand': '✍️'
};
/* THE PAGES' MARKS, ONE LIST (the jump window and Settings read it alike; f1097 (8) once kept two lists the same) */
const MARK_PAGE = { contracts: 'page-facing-up', requests: 'speech-balloon', import: 'package', ourpaper: 'clipboard',
  standards: 'balance-scale', draft: 'memo', negotiations: 'repeat-button', approvals: 'check-mark-button',
  oblig: 'page-with-curl', calendar: 'calendar', parties: 'office-building', people: 'busts-in-silhouette', mynotes: 'pushpin',
  notebook: 'card-index-dividers', board: 'bar-chart', explorer: 'compass', reads: 'magnifying-glass-tilted-left',
  alertme: 'bell', house: 'sparkles', flowmap: 'railway-track', handbook: 'open-book', settings: 'gear' };
/* SETTINGS: the six areas, and each row (a row id ending in a number, awayfor0, reads its stem — sddMarkOf) */
const MARK_AREA = { you: 'bust-in-silhouette', company: 'office-building', rules: 'balance-scale', jambo: 'sparkles',
  mail: 'envelope', setup: 'hammer-and-wrench' };
const MARK_ROW = { who: 'bust-in-silhouette', email: 'envelope', lang: 'speaking-head', told: 'open-mailbox-with-raised-flag',
  push: 'bell', work: 'compass', 'agents-mine': 'sparkles', points: 'star', away: 'beach-with-umbrella', awayfor: 'handshake',
  twostep: 'locked', sessions: 'laptop', password: 'key', mydata: 'inbox-tray',
  company: 'office-building', streams: 'card-index-dividers', workshape: 'bar-chart', people: 'busts-in-silhouette',
  sheet: 'clipboard', roles: 'label', directory: 'card-index', look: 'artist-palette', rates: 'currency-exchange', paydays: 'credit-card',
  rules: 'balance-scale', approvals: 'check-mark-button', signcheck: 'magnifying-glass-tilted-left', signcap: 'writing-hand',
  signfolder: 'pen', signroute: 'memo', hold: 'stop-button', review: 'eyes', desk: 'pencil', linkcode: 'locked-with-key',
  budget: 'dollar-banknote', questions: 'speech-balloon', person: 'stopwatch', bigjobs: 'warning', imports: 'package',
  agents: 'sparkles', overnight: 'crescent-moon', navigate: 'compass', boardwords: 'open-book', lessons: 'graduation-cap',
  facts: 'pushpin', boardaccuracy: 'bullseye', copilot: 'robot', engine: 'gear',
  mail: 'envelope', outbox: 'outbox-tray', renewals: 'repeat-button', remindtheirs: 'envelope-with-arrow', report: 'newspaper',
  webhooks: 'electric-plug', mailroom: 'inbox-tray', lanes: 'railway-track',
  golive: 'rocket', samples: 'test-tube', pilot: 'footprints', trail: 'receipt', integrity: 'locked-with-pen', env: 'desktop-computer' };
/* THE SIX LIKES, in the order they are offered; a like is STORED as its emoji (the server's NOTE_REACTIONS) */
const MARK_LIKES = ['thumbs-up', 'check-mark-button', 'folded-hands', 'red-heart', 'eyes', 'face-with-tears-of-joy'];
const MARK_LIKE_KEYS = MARK_LIKES.map(n => MARK_EMOJI[n]);

/* a name, or an emoji the book knows (a stored like), as the book's name; '' when the book has none */
function markName(x){
  const s = String(x == null ? '' : x);
  if (Object.prototype.hasOwnProperty.call(MARK_EMOJI, s)) return s;
  const bare = s.replace(/️/g, '');
  for (const k in MARK_EMOJI) if (MARK_EMOJI[k].replace(/️/g, '') === bare) return k;
  return '';
}
function markArt(name){
  const g = typeof window !== 'undefined' ? window : globalThis;
  const A = g.MARK_ART || null;
  return A && Object.prototype.hasOwnProperty.call(A, name) ? A[name] : '';
}
/* THE ONE DRAWER: the picture as an inline <svg>, sized by the words around it (1.15em); '' for a name not in the book */
function markHtml(x, cls){
  const n = markName(x);
  if (!n) return '';
  return `<svg class="hm${cls ? ' ' + cls : ''}" viewBox="0 0 32 32" aria-hidden="true" focusable="false" data-mark="${n}">${markArt(n)}</svg>`;
}
const markPageHtml = (k, cls) => MARK_PAGE[k] ? markHtml(MARK_PAGE[k], cls) : '';

Object.assign(window, { MARK_ART_SRC, MARK_EMOJI, MARK_PAGE, MARK_AREA, MARK_ROW, MARK_LIKES, MARK_LIKE_KEYS,
  markName, markArt, markHtml, markPageHtml });
