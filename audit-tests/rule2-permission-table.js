/* RULE 2 (PERMISSIONS) — THE PERMISSION TABLE, WHO SHOULD BE ALLOWED ON EVERY ROUTE (deep check, 8 Dec 2026).
   Written from what each route is FOR (the owner's rules in CLAUDE.md and the comments on each wall), not read off
   the code's guards, so the walk in rule2-permissions-walk.test.js can catch the code allowing more than this.

   Levels, lowest first:
     open    — anybody, signed out (the short open list; each says why)
     token   — anybody holding that one link's token (one contract or request; refused once withdrawn or run out)
     self    — any signed-in person, about their OWN things only (their sessions, prefs, notes, watches, asks)
     viewer  — any signed-in person, reading what their streams let them see (money only with "see money")
     editor  — Legal (Editor) or Admin; a Viewer is refused
     tplmgr  — Admin or Editor (template manager; new paper needs the per-person grant too)
     admin   — Admin only
   Per-person grants (signing cap, sign folders, see money, re-file, hold, take a copy, new paper, decide standards)
   narrow a level further; they are checked by their own tests (named in rule2-permissions-walk.test.js). */
const ADMIN_PATHS = [
  /^\/api\/backups/, /^\/api\/settings(\/|$)/, /^\/api\/org\/(jurisdiction|workshape)$/, /^\/api\/private-streams(\/:fid)?$/,
  /^\/api\/demo\//, /^\/api\/ai\/(spend|log)$/, /^\/api\/board\/(accuracy|reading)/, /^\/api\/webhooks/, /^\/api\/jobs/,
  /^\/api\/export\/workspace\.zip$/, /^\/api\/business-roles/, /^\/api\/clashes\//, /^\/api\/access-(review|check)/, /^\/api\/keeping/,
  /^\/api\/trail\//, /^\/api\/people\/erase$/, /^\/api\/files\/orphans$/, /^\/api\/outbox$/, /^\/api\/mail\/config$/,
  /\/run$/, /^\/api\/agents\/rebuild$/, /^\/api\/reports\/monthly/, /^\/api\/agents\/:k\/settings$/, /^\/api\/activation$/,
  /^\/api\/users\/:id\/(invite|holdings|handover|reset-password)$/, /^\/api\/templates\/:id\/look$/, /^\/api\/jambo\/lessons$/,
];
/* method-specific: [method, path, level, why] — where the default would be wrong */
const OVERRIDES = [
  ['PUT', '/api/ai/allowance', 'admin', 'sets the company\'s AI allowance'],
  ['PUT', '/api/ai/config', 'admin', 'stores the AI key and models'],
  ['GET', '/api/ai/config', 'viewer', 'says whether Jambo is set up; the per-person split and the key\'s last four only to admins (fix P4)'],
  ['POST', '/api/ai/allowance/document', 'editor', 'asks for a bigger allowance for one document'],
  ['GET', '/api/board/feedback', 'admin', 'the Board feedback list'], ['PATCH', '/api/board/feedback/:id', 'admin', 'answers Board feedback'],
  ['POST', '/api/board/feedback', 'self', 'a person tells the Board it was wrong'],
  ['POST', '/api/users', 'admin', 'adds a member'], ['DELETE', '/api/users/:id', 'admin', 'removes a member'],
  ['PATCH', '/api/users/:id', 'self', 'a person changes their own title and name; everything else (role, grants) is an admin\'s'],
  ['GET', '/api/jambo/unplaced', 'admin', 'what Jambo could not place (admin-only lesson list)'],
  ['DELETE', '/api/jambo/unplaced/:id', 'admin', 'drops a lesson'], ['POST', '/api/jambo/unplaced', 'self', 'a person\'s unplaced words, kept without their name'],
  ['GET', '/api/jambo/lessons', 'viewer', 'reads the lessons (answers empty to non-admins)'],
  ['PUT', '/api/settings/filing', 'tplmgr', 'an Editor adds a stream or category, never renames or removes one (fix P3)'], ['PUT', '/api/settings/templates', 'tplmgr', 'the template list: rename and re-file any template manager; add, rewrite or delete only with the new-paper grant (fix P2)'],
  ['GET', '/api/settings-asks', 'self', 'their own asks; all of them for an admin'], ['POST', '/api/settings-asks', 'self', 'Ask an admin'],
  ['PATCH', '/api/settings-asks/:id', 'admin', 'an admin answers an ask'],
  ['POST', '/api/private-streams/:fid/seen', 'self', 'marks a private stream\'s news seen'],
  ['POST', '/api/look/changes', 'admin', 'proposes a change to how contracts look'], ['POST', '/api/look/changes/:id/decide', 'admin', 'second admin\'s yes'],
  ['POST', '/api/look/changes/:id/withdraw', 'admin', 'the proposing admin withdraws'], ['POST', '/api/look/changes/:id/revert', 'admin', 'goes back to an applied look'],
  ['GET', '/api/look/changes', 'viewer', 'reads the look history'],
  ['PUT', '/api/org/branding', 'tplmgr', 'design step; the look and the company identity only an admin\'s'],
  ['GET', '/track/:token', 'token', 'opens its request inside HaTi, behind sign-in; the link kept only as its SHA-256 and run out 90 days after the request is finished (fix P4)'],
  ['GET', '/api/advice/track/:token', 'token', 'the customer follows their request; the link kept only as its SHA-256 and run out 90 days after it is Delivered or Closed (fix P4)'],
  ['POST', '/api/shares/:token/applied', 'editor', 'marks a link\'s answer applied: only for who may see its contract, asked before anything is written (fix P3)'],
  ['POST', '/api/ai/column', 'editor', 'asks a question of contracts; a kept question\'s name moves only for its asker, keeper or an admin (fix P3)'],
  ['PUT', '/api/org/profile-values', 'tplmgr', 'company values templates fill in; the company\'s name, registration number and address only an Admin (fix P1)'],
  ['POST', '/api/standards/changes', 'editor', 'proposes a playbook change'], ['POST', '/api/standards/changes/:id/decide', 'admin', 'an admin, or a person with "decide standards", decides'],
  ['POST', '/api/standards/changes/:id/withdraw', 'editor', 'the author withdraws their own'],
  ['DELETE', '/api/findings/:id', 'editor', 'removes a finding (admin or its author)'], ['PATCH', '/api/findings/sends/:id', 'editor', 'answers a finding question sent to you (never a Viewer)'],
  ['POST', '/api/intake', 'self', 'anyone asks the contracts team for something'],
  ['PATCH', '/api/intake/:id', 'self', 'the asker edits their own request; the holder or an admin moves it'],
  ['POST', '/api/intake/:id/check', 'self', 'the request\'s holder sends a draft to the asker to check'], ['POST', '/api/intake/:id/ask', 'self', 'asks the asker a question'],
  ['POST', '/api/intake/:id/ask/answer', 'self', 'the asker answers'], ['POST', '/api/intake/:id/check/answer', 'self', 'the asker answers the check'],
  ['GET', '/api/advice/requests', 'tplmgr', 'the advice desk (customer emails, notes)'], ['PUT', '/api/advice/requests/:id', 'editor', 'works an advice request'],
  ['POST', '/api/contracts/:id/here', 'viewer', 'says "I am on this contract" (presence)'], ['POST', '/api/live/beat', 'editor', 'typing in a room (a Viewer writes in none)'],
  ['GET', '/api/live', 'viewer', 'the live notes stream'], ['POST', '/api/sign-meta', 'self', 'asks the server for the signer\'s IP and time'],
  ['GET', '/api/import/queue', 'editor', 'the import queue'],
  ['POST', '/api/ai/chat', 'viewer', 'asks Jambo (reading)'], ['POST', '/api/ai/chat/stream', 'viewer', 'asks Jambo (reading)'], ['POST', '/api/ai/search', 'viewer', 'Jambo search'],
  ['POST', '/api/ai/graph', 'viewer', 'Explorer question'], ['POST', '/api/board/analyst', 'viewer', 'Board question'], ['POST', '/api/ai/plan', 'viewer', 'plans a calendar week'],
  ['POST', '/api/ai/settings-why', 'viewer', 'asks why a setting is so'], ['POST', '/api/columns/answers', 'viewer', 'reads kept Discover answers'],
  ['POST', '/api/ai/brief', 'viewer', 'a brief to read (asked by its own guard)'],
  ['GET', '/api/me/copy', 'self', 'a copy of what they may see (needs "take a copy")'], ['GET', '/api/export/contracts.csv', 'viewer', 'the list as a spreadsheet (needs "take a copy"; money only with "see money")'],
  ['POST', '/api/export/check', 'viewer', 'asks before a spreadsheet the page builds (needs "take a copy")'],
  ['POST', '/api/notebook', 'self', 'Mine shelf for anyone; Company shelf admins only'], ['PUT', '/api/notebook/:id', 'self', 'its writer (Company: admins)'],
  ['POST', '/api/notebook/:id/checked', 'self', 'its writer'], ['POST', '/api/notebook/:id/unchecked', 'self', 'its writer'], ['DELETE', '/api/notebook/:id', 'self', 'its writer'],
  ['POST', '/api/notebook/:id/restore', 'self', 'its writer'], ['POST', '/api/notebook/:id/shelf', 'admin', 'moves between shelves'],
  ['POST', '/api/setup', 'open', 'the first admin, once'],
  ['POST', '/api/templates', 'tplmgr', 'new paper (grant)'], ['PATCH', '/api/templates/:id', 'tplmgr', 'edits a template'], ['DELETE', '/api/templates/:id', 'tplmgr', 'deletes a template: only with the new-paper grant (fix P2; owner, 8 Dec 2026)'],
  ['PUT', '/api/templates/:id/skipped', 'tplmgr', 'new paper (grant)'], ['PUT', '/api/templates/:id/versions/:vid', 'tplmgr', 'new paper (grant)'],
  ['POST', '/api/templates/:id/versions/:vid/publish', 'tplmgr', 'publishes (grant)'], ['POST', '/api/templates/:id/versions', 'tplmgr', 'new version (grant)'],
  ['POST', '/api/contracts/:id/save-as-template', 'tplmgr', 'new paper (grant)'], ['POST', '/api/templates/upload', 'tplmgr', 'new paper (grant)'],
  ['POST', '/api/ai/scratch', 'tplmgr', 'writes new paper with Jambo (grant)'], ['PUT', '/api/columns/:askId', 'admin', 'edits a company Discover question'],
];
const SELF_PATHS = [/^\/api\/me\//, /^\/api\/sessions/, /^\/api\/logout$/, /^\/api\/password\/change$/, /^\/api\/push\//, /^\/api\/home\//];
const TOKEN_PATHS = [/^\/r\/:token$/, /^\/track\/:token$/, /^\/deal\/:token$/];

function levelOf(m, p, openList) {
  const o = OVERRIDES.find(x => x[0] === m && x[1] === p);
  if (o) return { level: o[2], why: o[3] };
  if ((openList || []).some(x => x.method === m && x.path === p))
    return { level: /:token/.test(p) ? 'token' : 'open', why: (openList.find(x => x.method === m && x.path === p) || {}).why || '' };
  if (TOKEN_PATHS.some(re => re.test(p))) return { level: 'token', why: 'an outside page behind its own token' };
  if (!/^\/api(\/|$)/.test(p)) return { level: 'open', why: 'the app\'s own page and files' };
  if (ADMIN_PATHS.some(re => re.test(p))) return { level: 'admin', why: 'company settings or a run' };
  if (SELF_PATHS.some(re => re.test(p))) return { level: 'self', why: 'their own account' };
  if (m === 'GET') return { level: 'viewer', why: 'a reading, through the reader\'s walls' };
  return { level: 'editor', why: 'a change; a Viewer only reads' };
}
/* who reaches each level (signed out, Viewer, Editor, Admin) */
const LEVEL_ALLOWS = {
  open: ['out', 'viewer', 'editor', 'admin'], token: ['out', 'viewer', 'editor', 'admin'],
  self: ['viewer', 'editor', 'admin'], viewer: ['viewer', 'editor', 'admin'],
  editor: ['editor', 'admin'], tplmgr: ['editor', 'admin'], admin: ['admin'],
};
module.exports = { levelOf, LEVEL_ALLOWS, OVERRIDES };
