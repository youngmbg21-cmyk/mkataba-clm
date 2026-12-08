# Rule 2 — the permission table (deep check, 8 Dec 2026)

Every route HaTi serves: 331 (323 under /api, 8 outside doors and pages), the same as the 331 route lines in server/server.js. "Who should" is written from what the route is for (audit-tests/rule2-permission-table.js). "Who the code allows" is the route's own door plus the checks found inside its handler. "Walk" is what happened when audit-tests/rule2-permissions-walk.test.js called it signed out, as a Viewer and as an Editor with empty input: a route that passed the door and then refused the empty input still shows as passed. Admins pass every door except those about other people's own records. Sub-actions inside a route (fields, grants) are in the Fix plan where a gap was found.

| # | Line | Method | Path | What it is for | Who should | Who the code allows (door + checks inside) | Walk (empty input) | Match |
|---|---|---|---|---|---|---|---|---|
| 1 | 5991 | PUT | `/api/contracts/:id/code-name` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, admin check, stream wall | refused below Admin | Yes |
| 2 | 6025 | GET | `/api/status` | the sign-in screen asks whether this server is set up and whether you are signed in; it names no workspace before sign-in | Anyone | open list | passed door: signed out, Viewer, Editor | Yes |
| 3 | 6059 | GET | `/api/pulse` | the Mapper's read-only counts, behind its own bearer token; exists only when MAPPER_TOKEN is set | Anyone | open list | refused below Admin | Yes |
| 4 | 6132 | POST | `/api/setup` | the first admin, once | Anyone | open list | passed door: signed out, Viewer, Editor | Yes |
| 5 | 6286 | GET | `/api/backups` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 6 | 6291 | POST | `/api/backups` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 7 | 6361 | POST | `/api/login` | signing in (rate limited by wrong guesses) | Anyone | open list | refused below Admin | Yes |
| 8 | 6378 | POST | `/api/login/totp` | the second step of signing in, asked right after the password | Anyone | open list | refused below Admin | Yes |
| 9 | 6395 | POST | `/api/me/totp/start` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 10 | 6402 | POST | `/api/me/totp/verify` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 11 | 6412 | POST | `/api/me/totp/disable` | their own account | Any signed-in person, own things | signed in, admin check | passed door: Viewer, Editor | Yes |
| 12 | 6432 | GET | `/api/me/totp` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 13 | 6435 | POST | `/api/me/totp/recovery` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 14 | 6447 | GET | `/api/sessions` | their own account | Any signed-in person, own things | signed in, own records only, expiry/withdrawn | passed door: Viewer, Editor | Yes |
| 15 | 6454 | DELETE | `/api/sessions/:id` | their own account | Any signed-in person, own things | signed in, own records only | passed door: Viewer, Editor | Yes |
| 16 | 6463 | POST | `/api/logout` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 17 | 6476 | POST | `/api/templates/departure-approvals` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall, per-person grant | refused below Admin | Yes |
| 18 | 6497 | GET | `/api/bootstrap` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, admin check, stream wall, private streams | passed door: Viewer, Editor | Yes |
| 19 | 6625 | GET | `/api/stats` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall, money rights, expiry/withdrawn | passed door: Viewer, Editor | Yes |
| 20 | 6705 | GET | `/api/analytics` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall, money rights | passed door: Viewer, Editor | Yes |
| 21 | 6865 | GET | `/api/contracts` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall, code names | passed door: Viewer, Editor | Yes |
| 22 | 6913 | GET | `/api/contracts/changed` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall | passed door: Viewer, Editor | Yes |
| 23 | 6949 | GET | `/api/activity` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall, money rights | passed door: Viewer, Editor | Yes |
| 24 | 6969 | GET | `/api/search` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall, money rights | passed door: Viewer, Editor | Yes |
| 25 | 7042 | GET | `/api/hati-search` | a reading, through the reader's walls | Viewer and up (own streams) | signed in | passed door: Viewer, Editor | Yes |
| 26 | 7048 | POST | `/api/ai/search` | Jambo search | Viewer and up (own streams) | signed in, own password set | passed door: Viewer, Editor | Yes |
| 27 | 7081 | GET | `/api/contracts/:id` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall, money rights | passed door: Viewer, Editor | Yes |
| 28 | 7158 | GET | `/api/contracts/:id/state` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall | passed door: Viewer, Editor | Yes |
| 29 | 7217 | POST | `/api/contracts/:id/lock` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 30 | 7374 | GET | `/api/contracts/:id/ob-reminders` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall | passed door: Viewer, Editor | Yes |
| 31 | 7381 | POST | `/api/contracts/:id/here` | says "I am on this contract" (presence) | Viewer and up (own streams) | signed in, stream wall | passed door: Viewer, Editor | Yes |
| 32 | 7505 | POST | `/api/contracts/:id/arrival` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 33 | 7530 | POST | `/api/contracts/:id/points/:key/review` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 34 | 7590 | GET | `/api/contracts/:id/duties` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall | passed door: Viewer, Editor | Yes |
| 35 | 7596 | POST | `/api/contracts/:id/duties` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, Viewer check, stream wall | passed door: Editor | Yes |
| 36 | 7610 | POST | `/api/contracts/:id/rule-remind` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, Viewer check, stream wall | passed door: Editor | Yes |
| 37 | 7951 | PUT | `/api/contracts/:id` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, admin check, Viewer check, stream wall, money rights, per-person grant | passed door: Editor | Yes |
| 38 | 9604 | GET | `/api/activation` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 39 | 9666 | DELETE | `/api/contracts/:id` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall, expiry/withdrawn | passed door: Editor | Yes |
| 40 | 9715 | PUT | `/api/org/jurisdiction` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 41 | 9731 | PUT | `/api/org/workshape` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 42 | 9751 | PUT | `/api/me/lang` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 43 | 9758 | PUT | `/api/settings` | company settings or a run | Admin | signed in, admin, private streams | refused below Admin | Yes |
| 44 | 9859 | POST | `/api/standards/changes` | proposes a playbook change | Editor and Admin | signed in, own password set | passed door: Editor | Yes |
| 45 | 9892 | POST | `/api/standards/changes/:id/decide` | an admin, or a person with "decide standards", decides | Admin | signed in, own password set, per-person grant | refused below Admin | Yes |
| 46 | 9922 | POST | `/api/standards/changes/:id/withdraw` | the author withdraws their own | Editor and Admin | signed in, own password set | passed door: Viewer, Editor | Yes (its own check refuses with a real record) |
| 47 | 9994 | PUT | `/api/settings/fx-rates` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 48 | 10039 | PUT | `/api/settings/board-words` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 49 | 10106 | PUT | `/api/settings/board-verified` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 50 | 10148 | POST | `/api/board/feedback` | a person tells the Board it was wrong | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 51 | 10162 | GET | `/api/board/feedback` | the Board feedback list | Admin | signed in, admin | refused below Admin | Yes |
| 52 | 10171 | PATCH | `/api/board/feedback/:id` | answers Board feedback | Admin | signed in, admin | refused below Admin | Yes |
| 53 | 10182 | PUT | `/api/settings/folder-access` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 54 | 10206 | GET | `/api/private-streams` | company settings or a run | Admin | signed in, admin, private streams | refused below Admin | Yes |
| 55 | 10215 | PUT | `/api/private-streams/:fid` | company settings or a run | Admin | signed in, admin, private streams | refused below Admin | Yes |
| 56 | 10270 | POST | `/api/private-streams/:fid/seen` | marks a private stream's news seen | Any signed-in person, own things | signed in, private streams | passed door: Viewer, Editor | Yes |
| 57 | 10428 | POST | `/api/demo/clear` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 58 | 10449 | PUT | `/api/settings/sign-folders` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 59 | 10510 | PUT | `/api/settings/filing` | an Editor adds a filing name, never renames | Editor and Admin (template manager; new paper needs the grant) | signed in, admin or Editor, own password set, admin check | passed door: Editor | Yes |
| 60 | 10555 | PUT | `/api/settings/templates` | the template list | Editor and Admin (template manager; new paper needs the grant) | signed in, admin or Editor, own password set | passed door: Editor | Yes |
| 61 | 10895 | GET | `/api/brain` | a reading, through the reader's walls | Viewer and up (own streams) | signed in | passed door: Viewer, Editor | Yes |
| 62 | 10906 | GET | `/api/ai/config` | says whether Jambo is set up; the per-person split only to admins | Viewer and up (own streams) | signed in, admin check | passed door: Viewer, Editor | Yes |
| 63 | 10982 | GET | `/api/ai/usage` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, admin check | passed door: Viewer, Editor | Yes |
| 64 | 11001 | GET | `/api/ai/spend` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 65 | 11018 | PUT | `/api/ai/allowance` | sets the company's AI allowance | Admin | signed in, admin | refused below Admin | Yes |
| 66 | 11042 | POST | `/api/ai/allowance/document` | asks for a bigger allowance for one document | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 67 | 11048 | PUT | `/api/ai/config` | stores the AI key and models | Admin | signed in, admin | refused below Admin | Yes |
| 68 | 11569 | POST | `/api/ai/graph` | Explorer question | Viewer and up (own streams) | signed in, own password set | passed door: Viewer, Editor | Yes |
| 69 | 11695 | POST | `/api/board/analyst` | Board question | Viewer and up (own streams) | signed in, own password set | passed door: Viewer, Editor | Yes |
| 70 | 11721 | POST | `/api/ai/ocr` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 71 | 11799 | POST | `/api/ai/template` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 72 | 11900 | POST | `/api/ai/draft` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 73 | 12048 | POST | `/api/ai/scratch` | writes new paper with Jambo (grant) | Editor and Admin (template manager; new paper needs the grant) | signed in, own password set, admin or Editor with new-paper grant | refused below Admin | Yes |
| 74 | 12138 | POST | `/api/ai/fill` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 75 | 12392 | POST | `/api/ai/extract` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 76 | 12479 | POST | `/api/ai/blanks` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 77 | 12545 | POST | `/api/ai/section` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 78 | 12641 | POST | `/api/ai/standard` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 79 | 12716 | POST | `/api/ai/notes` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 80 | 12763 | POST | `/api/ai/request` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 81 | 12809 | POST | `/api/ai/amend-plan` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 82 | 12871 | POST | `/api/ai/check` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall, money rights | passed door: Editor | Yes |
| 83 | 12979 | POST | `/api/ai/outline` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 84 | 13097 | POST | `/api/ai/obligations` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 85 | 13202 | POST | `/api/ai/windows` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 86 | 13341 | GET | `/api/contracts/:id/read-state` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall | passed door: Viewer, Editor | Yes |
| 87 | 13347 | POST | `/api/contracts/:id/read-skip` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, own password set, Viewer check, stream wall | passed door: Editor | Yes |
| 88 | 13357 | POST | `/api/ai/breakdown` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 89 | 13509 | POST | `/api/ai/readplan` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 90 | 13535 | POST | `/api/ai/breakdown/point` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 91 | 13578 | POST | `/api/ai/amend` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 92 | 13706 | POST | `/api/ai/brief` | a brief to read (asked by its own guard) | Viewer and up (own streams) | signed in, brief guard, stream wall, money rights | passed door: Editor | Yes |
| 93 | 13953 | POST | `/api/columns/packs` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, own records only | passed door: Editor | Yes |
| 94 | 13968 | PUT | `/api/columns/packs/:id` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 95 | 13977 | DELETE | `/api/columns/packs/:id` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 96 | 13987 | GET | `/api/columns` | a reading, through the reader's walls | Viewer and up (own streams) | signed in | passed door: Viewer, Editor | Yes |
| 97 | 13998 | GET | `/api/columns/summary` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall | passed door: Viewer, Editor | Yes |
| 98 | 14030 | POST | `/api/columns/:askId/keep` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 99 | 14042 | POST | `/api/columns/:askId/name` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 100 | 14056 | DELETE | `/api/columns/:askId` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 101 | 14101 | POST | `/api/columns/answers` | reads kept Discover answers | Viewer and up (own streams) | signed in | passed door: Viewer, Editor | Yes |
| 102 | 14220 | POST | `/api/ai/column-turn` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 103 | 14285 | POST | `/api/ai/column` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, money rights | passed door: Editor | Yes |
| 104 | 14426 | POST | `/api/columns/reads/:id/stop` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, admin check | passed door: Editor | Yes |
| 105 | 14439 | DELETE | `/api/columns/reads/:id` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, admin check | passed door: Editor | Yes |
| 106 | 14474 | GET | `/api/columns/reads` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall | passed door: Viewer, Editor | Yes |
| 107 | 14504 | PUT | `/api/columns/:askId` | edits a company Discover question | Admin | signed in, admin | refused below Admin | Yes |
| 108 | 14535 | GET | `/api/columns/facts/:cid` | a reading, through the reader's walls | Viewer and up (own streams) | signed in | passed door: Viewer, Editor | Yes |
| 109 | 14559 | GET | `/api/columns/unusual/:cid` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall, code names | passed door: Viewer, Editor | Yes |
| 110 | 14671 | GET | `/api/parties/brief` | a reading, through the reader's walls | Viewer and up (own streams) | signed in | passed door: Viewer, Editor | Yes |
| 111 | 14677 | POST | `/api/ai/party-brief` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 112 | 14708 | POST | `/api/columns/:askId/check` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 113 | 15047 | GET | `/api/contracts/:id/reading-progress` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall | passed door: Viewer, Editor | Yes |
| 114 | 15057 | POST | `/api/ai/readings` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 115 | 15807 | GET | `/api/webhooks` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 116 | 15811 | POST | `/api/webhooks` | company settings or a run | Admin | signed in, admin, own records only | refused below Admin | Yes |
| 117 | 15828 | DELETE | `/api/webhooks/:id` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 118 | 15926 | POST | `/api/intake` | anyone asks the contracts team for something | Any signed-in person, own things | signed in, own password set, stream wall | passed door: Viewer, Editor | Yes |
| 119 | 15985 | GET | `/api/intake` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, Viewer check, stream wall, own records only, request wall | passed door: Viewer, Editor | Yes |
| 120 | 16046 | GET | `/api/intake/:id/files/:fid` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, request wall | passed door: Viewer, Editor | Yes |
| 121 | 16059 | PATCH | `/api/intake/:id` | the asker edits their own request; the holder or an admin moves it | Any signed-in person, own things | signed in, own password set, admin check, Viewer check, stream wall, own records only, request wall | passed door: Viewer, Editor | Yes |
| 122 | 16183 | POST | `/api/intake/:id/check` | the request's holder sends a draft to the asker to check | Any signed-in person, own things | signed in, own password set, Viewer check, own records only, request wall | passed door: Viewer, Editor | Yes |
| 123 | 16217 | POST | `/api/intake/:id/ask` | asks the asker a question | Any signed-in person, own things | signed in, own password set, Viewer check, own records only, request wall | passed door: Viewer, Editor | Yes |
| 124 | 16239 | POST | `/api/intake/:id/ask/answer` | the asker answers | Any signed-in person, own things | signed in, own password set, own records only | passed door: Viewer, Editor | Yes |
| 125 | 16275 | POST | `/api/intake/:id/check/answer` | the asker answers the check | Any signed-in person, own things | signed in, own password set, own records only | passed door: Viewer, Editor | Yes |
| 126 | 16342 | GET | `/r/:token` | an outside page behind its own token | Holder of its link | link token | passed door: signed out, Viewer, Editor | Yes |
| 127 | 16349 | POST | `/r/:token` | an outside page behind its own token | Holder of its link | link token | passed door: signed out, Viewer, Editor | Yes |
| 128 | 16748 | GET | `/api/jobs` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 129 | 16760 | POST | `/api/jobs/:id/retry` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 130 | 17162 | POST | `/api/mailroom` | email-to-HaTi: the mail service posts with the Mailroom key or a signed, time-stamped body; refused 401 without | Anyone | open list, Mailroom key or signature | passed door: signed out, Viewer, Editor | Yes |
| 131 | 17216 | GET | `/track/:token` | an outside page behind its own token | Holder of its link | link token | passed door: signed out, Viewer, Editor | Yes |
| 132 | 17337 | GET | `/deal/:token` | an outside page behind its own token | Holder of its link | link token, expiry/withdrawn | passed door: signed out, Viewer, Editor | Yes |
| 133 | 17539 | POST | `/api/ai/renewal` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall, money rights | passed door: Editor | Yes |
| 134 | 17642 | POST | `/api/ai/playbook` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 135 | 19664 | POST | `/api/ai/chat` | asks Jambo (reading) | Viewer and up (own streams) | signed in, own password set | passed door: Viewer, Editor | Yes |
| 136 | 19828 | GET | `/api/ai/log` | company settings or a run | Admin | signed in, admin, stream wall | refused below Admin | Yes |
| 137 | 20035 | POST | `/api/ai/chat/stream` | asks Jambo (reading) | Viewer and up (own streams) | signed in, own password set | passed door: Viewer, Editor | Yes |
| 138 | 20225 | GET | `/api/export/workspace.zip` | company settings or a run | Admin | signed in, admin, stream wall, money rights, code names | refused below Admin | Yes |
| 139 | 20329 | GET | `/api/business-roles` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 140 | 20333 | PUT | `/api/business-roles` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 141 | 20355 | PUT | `/api/business-roles/holder` | company settings or a run | Admin | signed in, admin, admin check | refused below Admin | Yes |
| 142 | 20505 | POST | `/api/clashes/seen` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 143 | 20510 | GET | `/api/access-review` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 144 | 20515 | POST | `/api/access-review/mark` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 145 | 20531 | POST | `/api/access-review/done` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 146 | 20639 | GET | `/api/me/away` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 147 | 20643 | GET | `/api/me/away/reach` | their own account | Any signed-in person, own things | signed in, stream wall | passed door: Viewer, Editor | Yes |
| 148 | 20651 | PUT | `/api/me/away` | their own account | Any signed-in person, own things | signed in, own password set, Viewer check, own records only | passed door: Viewer, Editor | Yes |
| 149 | 20674 | DELETE | `/api/me/away` | their own account | Any signed-in person, own things | signed in, own password set | passed door: Viewer, Editor | Yes |
| 150 | 20736 | GET | `/api/party-records` | a reading, through the reader's walls | Viewer and up (own streams) | signed in | passed door: Viewer, Editor | Yes |
| 151 | 20739 | PUT | `/api/party-records` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 152 | 20828 | POST | `/api/party-records/lookup` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 153 | 20976 | GET | `/api/keeping` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 154 | 20981 | PUT | `/api/keeping/:fid` | company settings or a run | Admin | signed in, admin, stream wall | refused below Admin | Yes |
| 155 | 21000 | POST | `/api/keeping/:fid/run` | company settings or a run | Admin | signed in, admin, stream wall | refused below Admin | Yes |
| 156 | 21090 | GET | `/api/access-check` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 157 | 21091 | POST | `/api/access-check` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 158 | 21096 | POST | `/api/me/email` | their own account | Any signed-in person, own things | signed in | refused below Admin | Yes |
| 159 | 21115 | GET | `/api/me/copy` | a copy of what they may see (needs "take a copy") | Any signed-in person, own things | signed in, stream wall, money rights, per-person grant, own records only | refused below Admin | Yes |
| 160 | 21265 | GET | `/api/trail/summary` | company settings or a run | Admin | signed in, admin, private streams | refused below Admin | Yes |
| 161 | 21274 | GET | `/api/trail/exports` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 162 | 21279 | GET | `/api/trail/export` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 163 | 21358 | GET | `/api/export/contracts.csv` | the list as a spreadsheet (money only with "see money") | Viewer and up (own streams) | signed in, stream wall, money rights, code names | passed door: Viewer, Editor | Yes |
| 164 | 21401 | POST | `/api/sign-meta` | asks the server for the signer's IP and time | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 165 | 22119 | POST | `/api/contracts/:id/distribute` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 166 | 22714 | POST | `/api/contracts/:id/notify-signer` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 167 | 22780 | POST | `/api/contracts/:id/handover` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall, money rights, per-person grant | passed door: Editor | Yes |
| 168 | 23238 | GET | `/api/contracts/:id/chase-preview` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall | passed door: Viewer, Editor | Yes |
| 169 | 23261 | POST | `/api/contracts/:id/chase` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 170 | 23354 | POST | `/api/contracts/:id/mention` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, Viewer check, stream wall, note rooms | passed door: Editor | Yes |
| 171 | 23454 | POST | `/api/contracts/:id/escalate` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, Viewer check, stream wall | passed door: Editor | Yes |
| 172 | 23503 | POST | `/api/contracts/:id/pass` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, Viewer check, stream wall | passed door: Editor | Yes |
| 173 | 23648 | POST | `/api/contracts/:id/sign-approval-notify` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, admin check, stream wall | passed door: Editor | Yes |
| 174 | 24067 | POST | `/api/contracts/:id/memo` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 175 | 24148 | POST | `/api/contracts/:id/review-request` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, Viewer check, stream wall | passed door: Editor | Yes |
| 176 | 24243 | POST | `/api/calendar/share` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 177 | 24284 | POST | `/api/users` | adds a member | Admin | signed in, admin | refused below Admin | Yes |
| 178 | 24352 | POST | `/api/users/:id/invite` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 179 | 24440 | GET | `/api/users/:id/holdings` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 180 | 24445 | POST | `/api/users/:id/handover` | company settings or a run | Admin | signed in, admin, Viewer check, stream wall, code names | refused below Admin | Yes |
| 181 | 24546 | POST | `/api/users/:id/reset-password` | company settings or a run | Admin | signed in, admin, private streams, own records only | refused below Admin | Yes |
| 182 | 24614 | POST | `/api/jambo/unplaced` | a person's unplaced words, kept without their name | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 183 | 24628 | GET | `/api/jambo/unplaced` | what Jambo could not place (admin-only lesson list) | Admin | signed in, admin check | refused below Admin | Yes |
| 184 | 24644 | DELETE | `/api/jambo/unplaced/:id` | drops a lesson | Admin | signed in, own password set, admin check | refused below Admin | Yes |
| 185 | 24650 | GET | `/api/jambo/lessons` | reads the lessons (answers empty to non-admins) | Viewer and up (own streams) | signed in, admin check | passed door: Viewer, Editor | Yes |
| 186 | 24655 | PUT | `/api/jambo/lessons` | company settings or a run | Admin | signed in, own password set, admin check | refused below Admin | Yes |
| 187 | 24709 | POST | `/api/settings-asks` | Ask an admin | Any signed-in person, own things | signed in, own password set, admin check | passed door: Viewer, Editor | Yes |
| 188 | 24723 | GET | `/api/settings-asks` | their own asks; all of them for an admin | Any signed-in person, own things | signed in, admin check | passed door: Viewer, Editor | Yes |
| 189 | 24731 | PATCH | `/api/settings-asks/:id` | an admin answers an ask | Admin | signed in, own password set, admin check, own records only | passed door: Viewer, Editor | Yes (its own check refuses with a real record) |
| 190 | 24849 | GET | `/api/findings` | a reading, through the reader's walls | Viewer and up (own streams) | signed in | passed door: Viewer, Editor | Yes |
| 191 | 24857 | POST | `/api/findings` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 192 | 24875 | DELETE | `/api/findings/:id` | removes a finding (admin or its author) | Editor and Admin | signed in, own password set, admin check | passed door: Viewer, Editor | Yes (its own check refuses with a real record) |
| 193 | 24883 | POST | `/api/findings/:id/notes` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 194 | 24895 | POST | `/api/findings/:id/send` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, Viewer check | passed door: Editor | Yes |
| 195 | 24916 | PATCH | `/api/findings/sends/:id` | answers a finding question sent to you (never a Viewer) | Editor and Admin | signed in | passed door: Viewer, Editor | Yes (its own check refuses with a real record) |
| 196 | 24957 | PATCH | `/api/users/:id` | a person changes their own title and name; everything else (role, grants) is an admin's | Any signed-in person, own things | signed in, admin check, Viewer check, money rights, per-person grant | passed door: Viewer, Editor | Yes |
| 197 | 25212 | DELETE | `/api/users/:id` | removes a member | Admin | signed in, admin | refused below Admin | Yes |
| 198 | 25435 | POST | `/api/people/erase` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 199 | 25837 | POST | `/api/files` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 200 | 25935 | GET | `/api/files/orphans` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 201 | 25941 | GET | `/api/files/:id` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall, template wall | passed door: Viewer, Editor | Yes |
| 202 | 25955 | DELETE | `/api/files/orphans` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 203 | 27007 | POST | `/api/shares` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall, own records only, link token, expiry/withdrawn | passed door: Editor | Yes |
| 204 | 27492 | GET | `/api/shares/pending` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall, money rights | passed door: Viewer, Editor | Yes |
| 205 | 27595 | GET | `/api/shares/overview` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall, expiry/withdrawn | passed door: Viewer, Editor | Yes |
| 206 | 27934 | POST | `/api/shares/:token/ask-new` | the other side of a deal has no account here; the link's own token (and its code, where the company asks one) is the proof, checked by the route | Holder of its link | open list, own records only, link token, expiry/withdrawn | passed door: signed out, Viewer, Editor | Yes |
| 207 | 27964 | GET | `/api/shares/:token` | the other side of a deal has no account here; the link's own token (and its code, where the company asks one) is the proof, checked by the route | Holder of its link | open list, link token, note rooms, expiry/withdrawn | passed door: signed out, Viewer, Editor | Yes |
| 208 | 28584 | GET | `/api/contracts/:id/shares` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall | passed door: Viewer, Editor | Yes |
| 209 | 28945 | POST | `/api/shares/:token/messages` | the other side of a deal has no account here; the link's own token (and its code, where the company asks one) is the proof, checked by the route | Holder of its link | open list, link token, note rooms, expiry/withdrawn | passed door: signed out, Viewer, Editor | Yes |
| 210 | 29001 | POST | `/api/shares/:token/duties` | the other side of a deal has no account here; the link's own token (and its code, where the company asks one) is the proof, checked by the route | Holder of its link | open list, link token, expiry/withdrawn | passed door: signed out, Viewer, Editor | Yes |
| 211 | 29030 | GET | `/api/messages/waiting` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall | passed door: Viewer, Editor | Yes |
| 212 | 29056 | GET | `/api/contracts/:id/messages` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall | passed door: Viewer, Editor | Yes |
| 213 | 29070 | POST | `/api/contracts/:id/messages` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 214 | 29098 | PATCH | `/api/contracts/:id/messages/:mid` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 215 | 29112 | POST | `/api/contracts/:id/notes/react` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 216 | 29178 | GET | `/api/live` | the live notes stream | Viewer and up (own streams) | signed in | passed door: Viewer, Editor | Yes |
| 217 | 29181 | GET | `/api/shares/:token/live` | the other side of a deal has no account here; the link's own token (and its code, where the company asks one) is the proof, checked by the route | Holder of its link | open list, note rooms | passed door: signed out, Viewer, Editor | Yes |
| 218 | 29187 | POST | `/api/live/beat` | typing in a room (a Viewer writes in none) | Editor and Admin | signed in, Viewer check, stream wall | passed door: Viewer, Editor | Yes (its own check refuses with a real record) |
| 219 | 29200 | POST | `/api/shares/:token/live/beat` | the other side of a deal has no account here; the link's own token (and its code, where the company asks one) is the proof, checked by the route | Holder of its link | open list, note rooms | passed door: signed out, Viewer, Editor | Yes |
| 220 | 29212 | POST | `/api/shares/:token/read` | the other side of a deal has no account here; the link's own token (and its code, where the company asks one) is the proof, checked by the route | Holder of its link | open list, note rooms | passed door: signed out, Viewer, Editor | Yes |
| 221 | 29232 | POST | `/api/shares/:token/messages/:mid/react` | the other side of a deal has no account here; the link's own token (and its code, where the company asks one) is the proof, checked by the route | Holder of its link | open list, note rooms | passed door: signed out, Viewer, Editor | Yes |
| 222 | 29250 | PATCH | `/api/shares/:token/messages/:mid` | the other side of a deal has no account here; the link's own token (and its code, where the company asks one) is the proof, checked by the route | Holder of its link | open list, link token, note rooms, expiry/withdrawn | passed door: signed out, Viewer, Editor | Yes |
| 223 | 29299 | PUT | `/api/shares/:token/payload` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall, link token, expiry/withdrawn | passed door: Editor | Yes |
| 224 | 29511 | POST | `/api/shares/:token/derive-view` | the other side of a deal has no account here; the link's own token (and its code, where the company asks one) is the proof, checked by the route | Holder of its link | open list, own records only, link token, expiry/withdrawn | passed door: signed out, Viewer, Editor | Yes |
| 225 | 29532 | POST | `/api/shares/:token/revoke` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall, link token, expiry/withdrawn | passed door: Editor | Yes |
| 226 | 29549 | POST | `/api/shares/:token/extend` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall, link token, expiry/withdrawn | passed door: Editor | Yes |
| 227 | 29583 | POST | `/api/shares/:token/resend` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall, link token, expiry/withdrawn | passed door: Editor | Yes |
| 228 | 29690 | GET | `/api/contracts/:id/engagement` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall | passed door: Viewer, Editor | Yes |
| 229 | 29710 | POST | `/api/shares/:token/otp` | the other side of a deal has no account here; the link's own token (and its code, where the company asks one) is the proof, checked by the route | Holder of its link | open list, link token, expiry/withdrawn | passed door: signed out, Viewer, Editor | Yes |
| 230 | 29780 | POST | `/api/shares/:token/verify-otp` | the other side of a deal has no account here; the link's own token (and its code, where the company asks one) is the proof, checked by the route | Holder of its link | open list, link token, expiry/withdrawn | passed door: signed out, Viewer, Editor | Yes |
| 231 | 29822 | GET | `/api/shares/:token/handover-file` | the other side of a deal has no account here; the link's own token (and its code, where the company asks one) is the proof, checked by the route | Holder of its link | open list, link token, expiry/withdrawn | passed door: signed out, Viewer, Editor | Yes |
| 232 | 29875 | POST | `/api/shares/:token/respond` | the other side of a deal has no account here; the link's own token (and its code, where the company asks one) is the proof, checked by the route | Holder of its link | open list, known link, link token, expiry/withdrawn | passed door: signed out, Viewer, Editor | Yes |
| 233 | 30303 | PUT | `/api/me/prefs` | their own account | Any signed-in person, own things | signed in, admin check | passed door: Viewer, Editor | Yes |
| 234 | 30580 | GET | `/api/home/gifts` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 235 | 30585 | POST | `/api/home/gifts` | their own account | Any signed-in person, own things | signed in, not a Viewer | passed door: Editor | Yes |
| 236 | 30607 | POST | `/api/home/gifts/:id/seen` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 237 | 30613 | POST | `/api/home/gifts/:id/dismiss` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 238 | 30619 | DELETE | `/api/home/gifts/:id` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 239 | 30636 | PUT | `/api/home/kept` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 240 | 30656 | PUT | `/api/home/moved` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 241 | 30708 | GET | `/api/book/snapshots` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall, money rights | passed door: Viewer, Editor | Yes |
| 242 | 30730 | POST | `/api/password/reset-request` | a person who forgot their password asks for a reset link (same answer whether or not the address exists) | Anyone | open list, expiry/withdrawn | passed door: signed out, Viewer, Editor | Yes |
| 243 | 30766 | POST | `/api/password/change` | their own account | Any signed-in person, own things | signed in, own records only | refused below Admin | Yes |
| 244 | 30788 | POST | `/api/password/reset` | the reset link from that email sets a new password; its one-time token is the proof | Anyone | open list, own records only, expiry/withdrawn | passed door: signed out, Viewer, Editor | Yes |
| 245 | 30810 | POST | `/api/batches` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 246 | 30820 | PATCH | `/api/batches/:id` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 247 | 30830 | GET | `/api/batches/unfinished` | a reading, through the reader's walls | Viewer and up (own streams) | signed in | passed door: Viewer, Editor | Yes |
| 248 | 30836 | DELETE | `/api/batches/:id` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 249 | 30858 | GET | `/api/outbox` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 250 | 30875 | PUT | `/api/mail/config` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 251 | 31585 | POST | `/api/reminders/run` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 252 | 31742 | GET | `/api/push/key` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 253 | 31747 | POST | `/api/push/subscribe` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 254 | 31765 | POST | `/api/push/unsubscribe` | their own account | Any signed-in person, own things | signed in, own records only | passed door: Viewer, Editor | Yes |
| 255 | 31968 | POST | `/api/daily-brief/run` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 256 | 32082 | POST | `/api/renewal-prep/run` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 257 | 32177 | POST | `/api/playbook-prep/run` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 258 | 32777 | POST | `/api/import/read` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 259 | 32818 | GET | `/api/import/queue` | the import queue | Editor and Admin | signed in, not a Viewer, admin check | passed door: Editor | Yes |
| 260 | 33050 | POST | `/api/agents/:k/sendback` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 261 | 33488 | POST | `/api/board/accuracy/run` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 262 | 33495 | GET | `/api/board/accuracy` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 263 | 33680 | GET | `/api/board/reading` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 264 | 33695 | PUT | `/api/board/reading` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 265 | 33704 | POST | `/api/board/reading/run` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 266 | 33748 | GET | `/api/agents/status` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, admin check, stream wall, expiry/withdrawn | passed door: Viewer, Editor | Yes |
| 267 | 33783 | POST | `/api/agents/:k/run` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 268 | 33792 | GET | `/api/agents/pieces` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall | passed door: Viewer, Editor | Yes |
| 269 | 33814 | POST | `/api/agents/outcome` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 270 | 33837 | POST | `/api/agents/prepared` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall, request wall | passed door: Editor | Yes |
| 271 | 33972 | POST | `/api/agents/rebuild` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 272 | 33982 | PUT | `/api/settings/agent-points` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 273 | 34007 | PUT | `/api/agents/:k/settings` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 274 | 34353 | GET | `/api/reports/monthly` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 275 | 34360 | PUT | `/api/reports/monthly/settings` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 276 | 34376 | POST | `/api/reports/monthly/run` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 277 | 34382 | POST | `/api/shares/:token/applied` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall, link token | passed door: Editor | Yes |
| 278 | 34452 | GET | `/api/me/items` | their own account | Any signed-in person, own things | signed in, own records only | passed door: Viewer, Editor | Yes |
| 279 | 34459 | POST | `/api/me/items` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 280 | 34470 | PUT | `/api/me/items/:id` | their own account | Any signed-in person, own things | signed in, own records only | passed door: Viewer, Editor | Yes |
| 281 | 34480 | DELETE | `/api/me/items/:id` | their own account | Any signed-in person, own things | signed in, own records only | passed door: Viewer, Editor | Yes |
| 282 | 34555 | GET | `/api/notebook` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, admin check, own records only, notebook wall | passed door: Viewer, Editor | Yes |
| 283 | 34560 | GET | `/api/notebook/:id` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, notebook wall | passed door: Viewer, Editor | Yes |
| 284 | 34566 | POST | `/api/notebook` | Mine shelf for anyone; Company shelf admins only | Any signed-in person, own things | signed in, own password set, admin check, own records only | passed door: Viewer, Editor | Yes |
| 285 | 34579 | PUT | `/api/notebook/:id` | its writer (Company: admins) | Any signed-in person, own things | signed in, own password set, notebook wall | passed door: Viewer, Editor | Yes |
| 286 | 34589 | POST | `/api/notebook/:id/checked` | its writer | Any signed-in person, own things | signed in, own password set, notebook wall | passed door: Viewer, Editor | Yes |
| 287 | 34600 | POST | `/api/notebook/:id/unchecked` | its writer | Any signed-in person, own things | signed in, own password set, notebook wall | passed door: Viewer, Editor | Yes |
| 288 | 34614 | DELETE | `/api/notebook/:id` | its writer | Any signed-in person, own things | signed in, own password set, notebook wall | passed door: Viewer, Editor | Yes |
| 289 | 34622 | POST | `/api/notebook/:id/restore` | its writer | Any signed-in person, own things | signed in, own password set, own records only, notebook wall | passed door: Viewer, Editor | Yes |
| 290 | 34632 | POST | `/api/notebook/:id/shelf` | moves between shelves | Admin | signed in, own password set, admin check, own records only, notebook wall | passed door: Viewer, Editor | Yes (its own check refuses with a real record) |
| 291 | 34799 | GET | `/api/me/watches` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 292 | 34800 | POST | `/api/me/watches` | their own account | Any signed-in person, own things | signed in, own records only | passed door: Viewer, Editor | Yes |
| 293 | 34818 | PATCH | `/api/me/watches/:id` | their own account | Any signed-in person, own things | signed in, Viewer check, stream wall, own records only | passed door: Viewer, Editor | Yes |
| 294 | 34849 | GET | `/api/me/watches/:id` | their own account | Any signed-in person, own things | signed in, stream wall, own records only | passed door: Viewer, Editor | Yes |
| 295 | 34854 | DELETE | `/api/me/watches/:id` | their own account | Any signed-in person, own things | signed in, own records only | passed door: Viewer, Editor | Yes |
| 296 | 35123 | POST | `/api/watches/run` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 297 | 35179 | POST | `/api/ai/settings-why` | asks why a setting is so | Viewer and up (own streams) | signed in, own password set, admin check | passed door: Viewer, Editor | Yes |
| 298 | 35263 | POST | `/api/ai/plan` | plans a calendar week | Viewer and up (own streams) | signed in, own password set | passed door: Viewer, Editor | Yes |
| 299 | 35458 | GET | `/api/advice/rates` | the public advice intake page shows the published rate card and feedback dates | Anyone | open list | passed door: signed out, Viewer, Editor | Yes |
| 300 | 35479 | POST | `/api/advice/requests` | a customer without an account submits an advice request from the public intake page (rate limited) | Anyone | open list | passed door: signed out, Viewer, Editor | Yes |
| 301 | 35511 | GET | `/api/advice/track/:token` | the customer follows their request by the tracking token they were given | Holder of its link | open list, link token | passed door: signed out, Viewer, Editor | Yes |
| 302 | 35524 | GET | `/api/advice/requests` | the advice desk (customer emails, notes) | Editor and Admin (template manager; new paper needs the grant) | signed in, admin or Editor | passed door: Editor | Yes |
| 303 | 35531 | PUT | `/api/advice/requests/:id` | works an advice request | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 304 | 36183 | GET | `/api/templates` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, template wall | passed door: Viewer, Editor | Yes |
| 305 | 36189 | POST | `/api/templates` | new paper (grant) | Editor and Admin (template manager; new paper needs the grant) | signed in, admin or Editor with new-paper grant, own password set, own records only | refused below Admin | Yes |
| 306 | 36218 | GET | `/api/templates/:id` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, template wall | passed door: Viewer, Editor | Yes |
| 307 | 36232 | PATCH | `/api/templates/:id` | edits a template | Editor and Admin (template manager; new paper needs the grant) | signed in, admin or Editor, own password set, template wall | passed door: Editor | Yes |
| 308 | 36274 | PUT | `/api/templates/:id/skipped` | new paper (grant) | Editor and Admin (template manager; new paper needs the grant) | signed in, admin or Editor with new-paper grant, own password set, template wall | refused below Admin | Yes |
| 309 | 36287 | DELETE | `/api/templates/:id` | deletes a template | Editor and Admin (template manager; new paper needs the grant) | signed in, admin or Editor, own password set, template wall | passed door: Editor | Yes |
| 310 | 36308 | GET | `/api/templates/:id/versions/:vid` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, template wall | passed door: Viewer, Editor | Yes |
| 311 | 36340 | PUT | `/api/templates/:id/versions/:vid` | new paper (grant) | Editor and Admin (template manager; new paper needs the grant) | signed in, admin or Editor with new-paper grant, own password set, template wall | refused below Admin | Yes |
| 312 | 36404 | POST | `/api/templates/:id/versions/:vid/publish` | publishes (grant) | Editor and Admin (template manager; new paper needs the grant) | signed in, admin or Editor with new-paper grant, own password set, template wall | refused below Admin | Yes |
| 313 | 36482 | POST | `/api/templates/:id/versions` | new version (grant) | Editor and Admin (template manager; new paper needs the grant) | signed in, admin or Editor with new-paper grant, own password set, template wall | refused below Admin | Yes |
| 314 | 36631 | POST | `/api/contracts/:id/save-as-template` | new paper (grant) | Editor and Admin (template manager; new paper needs the grant) | signed in, admin or Editor with new-paper grant, own password set, stream wall, own records only | refused below Admin | Yes |
| 315 | 36781 | POST | `/api/templates/:id/contracts` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall, per-person grant, template wall | passed door: Editor | Yes |
| 316 | 36959 | POST | `/api/shares/:token/template-values` | the other side of a deal has no account here; the link's own token (and its code, where the company asks one) is the proof, checked by the route | Holder of its link | open list, link token, expiry/withdrawn | passed door: signed out, Viewer, Editor | Yes |
| 317 | 37397 | POST | `/api/templates/upload` | new paper (grant) | Editor and Admin (template manager; new paper needs the grant) | signed in, admin or Editor with new-paper grant, own password set, own records only | refused below Admin | Yes |
| 318 | 37595 | GET | `/api/org/branding` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, template wall | passed door: Viewer, Editor | Yes |
| 319 | 37605 | PUT | `/api/templates/:id/look` | company settings or a run | Admin | signed in, admin, own password set, template wall | refused below Admin | Yes |
| 320 | 37660 | GET | `/api/look/changes` | reads the look history | Viewer and up (own streams) | signed in | passed door: Viewer, Editor | Yes |
| 321 | 37661 | POST | `/api/look/changes` | proposes a change to how contracts look | Admin | signed in, own password set | refused below Admin | Yes |
| 322 | 37662 | POST | `/api/look/changes/:id/decide` | second admin's yes | Admin | signed in, own password set, admin check | refused below Admin | Yes |
| 323 | 37684 | POST | `/api/look/changes/:id/withdraw` | the proposing admin withdraws | Admin | signed in, own password set | passed door: Viewer, Editor | Yes (its own check refuses with a real record) |
| 324 | 37694 | POST | `/api/look/changes/:id/revert` | goes back to an applied look | Admin | signed in, own password set | passed door: Viewer, Editor | Yes (its own check refuses with a real record) |
| 325 | 37875 | PUT | `/api/org/branding` | design step; the look and the company identity only an admin's | Editor and Admin (template manager; new paper needs the grant) | signed in, admin or Editor, own password set, admin check | passed door: Editor | Yes |
| 326 | 37889 | GET | `/api/org/profile-values` | a reading, through the reader's walls | Viewer and up (own streams) | signed in | passed door: Viewer, Editor | Yes |
| 327 | 37893 | PUT | `/api/org/profile-values` | company values templates fill in | Editor and Admin (template manager; new paper needs the grant) | signed in, admin or Editor, own password set | passed door: Editor | Yes |
| 328 | 37930 | GET | `/` | the app's own page and files | Anyone | none | passed door: signed out, Viewer, Editor | Yes |
| 329 | 37931 | GET | `/index.html` | the app's own page and files | Anyone | none | passed door: signed out, Viewer, Editor | Yes |
| 330 | 37935 | GET | `/sw.js` | the app's own page and files | Anyone | none | passed door: signed out, Viewer, Editor | Yes |
| 331 | 37937 | GET | `/manifest.webmanifest` | the app's own page and files | Anyone | none | passed door: signed out, Viewer, Editor | Yes |

## Mismatches found inside routes (the door is right, an action inside it is not)

The door of all 331 routes matches the table. Inside six routes an Editor can do more than they should:

| Severity | Route | Line | What goes wrong | Proof |
|---|---|---|---|---|
| High | PUT `/api/org/profile-values` | server/server.js:37893 (read by `tplOrgValues` :36764) | An Editor saves company_name, registration_number and address; new contracts drafted from templates are filled with them, past the admin-only identity check on branding | GAP test, runs |
| Medium-High | PUT `/api/settings/templates` | server/server.js:10555 | An Editor without the new-paper grant adds, rewrites or removes drafting templates everyone drafts from | GAP test, runs |
| Low-Medium (owner's call) | GET `/api/export/contracts.csv` | server/server.js:21358 | The whole-list spreadsheet does not ask the "take a copy" grant the one-file copy asks | GAP test, runs |
| Low | PUT `/api/settings/filing` | server/server.js:10510 | An Editor replaces or empties the filing categories | GAP test, runs |
| Low | POST `/api/shares/:token/applied` | server/server.js:34382 | Marks a link's answer applied before asking whether the person may see that contract (needs the link's secret) | GAP test, code |
| Low | POST `/api/ai/column` | server/server.js:14171 (`colAskKeep`) | Asking a question with the same words renames a kept company question, past the rename rule (:14042) | code read |

Also Low: every signed-in person, a Viewer too, sees the last four characters of the AI key (GET `/api/ai/config`, :10920); request-check, tracking and advice-tracker tokens are stored as sent, and the tracking and advice ones never run out (:17217, :35511). Owner's ruling: a member without "see money" still reads money written in the contract's own wording.
