# Rule 2 — the permission table (deep check, 8 Dec 2026)

Every route HaTi serves: 332 (324 under /api, 8 outside doors and pages), the same as the 332 route lines in server/server.js. "Who should" is written from what the route is for (audit-tests/rule2-permission-table.js). "Who the code allows" is the route's own door plus the checks found inside its handler. "Walk" is what happened when audit-tests/rule2-permissions-walk.test.js called it signed out, as a Viewer and as an Editor with empty input: a route that passed the door and then refused the empty input still shows as passed. Admins pass every door except those about other people's own records. Sub-actions inside a route (fields, grants) are in the Fix plan where a gap was found.

| # | Line | Method | Path | What it is for | Who should | Who the code allows (door + checks inside) | Walk (empty input) | Match |
|---|---|---|---|---|---|---|---|---|
| 1 | 6014 | PUT | `/api/contracts/:id/code-name` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, admin check, stream wall | refused below Admin | Yes |
| 2 | 6048 | GET | `/api/status` | the sign-in screen asks whether this server is set up and whether you are signed in; it names no workspace before sign-in | Anyone | open list | passed door: signed out, Viewer, Editor | Yes |
| 3 | 6082 | GET | `/api/pulse` | the Mapper's read-only counts, behind its own bearer token; exists only when MAPPER_TOKEN is set | Anyone | open list | refused below Admin | Yes |
| 4 | 6155 | POST | `/api/setup` | the first admin, once | Anyone | open list | passed door: signed out, Viewer, Editor | Yes |
| 5 | 6309 | GET | `/api/backups` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 6 | 6314 | POST | `/api/backups` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 7 | 6384 | POST | `/api/login` | signing in (rate limited by wrong guesses) | Anyone | open list | refused below Admin | Yes |
| 8 | 6401 | POST | `/api/login/totp` | the second step of signing in, asked right after the password | Anyone | open list | refused below Admin | Yes |
| 9 | 6418 | POST | `/api/me/totp/start` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 10 | 6425 | POST | `/api/me/totp/verify` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 11 | 6435 | POST | `/api/me/totp/disable` | their own account | Any signed-in person, own things | signed in, admin check | passed door: Viewer, Editor | Yes |
| 12 | 6455 | GET | `/api/me/totp` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 13 | 6458 | POST | `/api/me/totp/recovery` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 14 | 6470 | GET | `/api/sessions` | their own account | Any signed-in person, own things | signed in, own records only, expiry/withdrawn | passed door: Viewer, Editor | Yes |
| 15 | 6477 | DELETE | `/api/sessions/:id` | their own account | Any signed-in person, own things | signed in, own records only | passed door: Viewer, Editor | Yes |
| 16 | 6486 | POST | `/api/logout` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 17 | 6499 | POST | `/api/templates/departure-approvals` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall, per-person grant | refused below Admin | Yes |
| 18 | 6520 | GET | `/api/bootstrap` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, admin check, stream wall, private streams | passed door: Viewer, Editor | Yes |
| 19 | 6648 | GET | `/api/stats` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall, money rights, expiry/withdrawn | passed door: Viewer, Editor | Yes |
| 20 | 6728 | GET | `/api/analytics` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall, money rights | passed door: Viewer, Editor | Yes |
| 21 | 6888 | GET | `/api/contracts` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall, code names | passed door: Viewer, Editor | Yes |
| 22 | 6936 | GET | `/api/contracts/changed` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall | passed door: Viewer, Editor | Yes |
| 23 | 6972 | GET | `/api/activity` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall, money rights | passed door: Viewer, Editor | Yes |
| 24 | 6992 | GET | `/api/search` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall, money rights | passed door: Viewer, Editor | Yes |
| 25 | 7065 | GET | `/api/hati-search` | a reading, through the reader's walls | Viewer and up (own streams) | signed in | passed door: Viewer, Editor | Yes |
| 26 | 7071 | POST | `/api/ai/search` | Jambo search | Viewer and up (own streams) | signed in, own password set | passed door: Viewer, Editor | Yes |
| 27 | 7104 | GET | `/api/contracts/:id` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall, money rights | passed door: Viewer, Editor | Yes |
| 28 | 7181 | GET | `/api/contracts/:id/state` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall | passed door: Viewer, Editor | Yes |
| 29 | 7240 | POST | `/api/contracts/:id/lock` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 30 | 7397 | GET | `/api/contracts/:id/ob-reminders` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall | passed door: Viewer, Editor | Yes |
| 31 | 7404 | POST | `/api/contracts/:id/here` | says "I am on this contract" (presence) | Viewer and up (own streams) | signed in, stream wall | passed door: Viewer, Editor | Yes |
| 32 | 7528 | POST | `/api/contracts/:id/arrival` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 33 | 7553 | POST | `/api/contracts/:id/points/:key/review` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 34 | 7613 | GET | `/api/contracts/:id/duties` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall | passed door: Viewer, Editor | Yes |
| 35 | 7619 | POST | `/api/contracts/:id/duties` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, Viewer check, stream wall | passed door: Editor | Yes |
| 36 | 7633 | POST | `/api/contracts/:id/rule-remind` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, Viewer check, stream wall | passed door: Editor | Yes |
| 37 | 7974 | PUT | `/api/contracts/:id` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, admin check, Viewer check, stream wall, money rights, per-person grant | passed door: Editor | Yes |
| 38 | 9627 | GET | `/api/activation` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 39 | 9689 | DELETE | `/api/contracts/:id` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall, expiry/withdrawn | passed door: Editor | Yes |
| 40 | 9738 | PUT | `/api/org/jurisdiction` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 41 | 9754 | PUT | `/api/org/workshape` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 42 | 9774 | PUT | `/api/me/lang` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 43 | 9781 | PUT | `/api/settings` | company settings or a run | Admin | signed in, admin, private streams | refused below Admin | Yes |
| 44 | 9882 | POST | `/api/standards/changes` | proposes a playbook change | Editor and Admin | signed in, own password set | passed door: Editor | Yes |
| 45 | 9915 | POST | `/api/standards/changes/:id/decide` | an admin, or a person with "decide standards", decides | Admin | signed in, own password set, per-person grant | refused below Admin | Yes |
| 46 | 9945 | POST | `/api/standards/changes/:id/withdraw` | the author withdraws their own | Editor and Admin | signed in, own password set | passed door: Viewer, Editor | Yes (its own check refuses with a real record) |
| 47 | 10017 | PUT | `/api/settings/fx-rates` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 48 | 10062 | PUT | `/api/settings/board-words` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 49 | 10129 | PUT | `/api/settings/board-verified` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 50 | 10171 | POST | `/api/board/feedback` | a person tells the Board it was wrong | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 51 | 10185 | GET | `/api/board/feedback` | the Board feedback list | Admin | signed in, admin | refused below Admin | Yes |
| 52 | 10194 | PATCH | `/api/board/feedback/:id` | answers Board feedback | Admin | signed in, admin | refused below Admin | Yes |
| 53 | 10205 | PUT | `/api/settings/folder-access` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 54 | 10229 | GET | `/api/private-streams` | company settings or a run | Admin | signed in, admin, private streams | refused below Admin | Yes |
| 55 | 10238 | PUT | `/api/private-streams/:fid` | company settings or a run | Admin | signed in, admin, private streams | refused below Admin | Yes |
| 56 | 10293 | POST | `/api/private-streams/:fid/seen` | marks a private stream's news seen | Any signed-in person, own things | signed in, private streams | passed door: Viewer, Editor | Yes |
| 57 | 10451 | POST | `/api/demo/clear` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 58 | 10472 | PUT | `/api/settings/sign-folders` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 59 | 10533 | PUT | `/api/settings/filing` | an Editor adds a stream or category, never renames or removes one (fix P3) | Editor and Admin (template manager; new paper needs the grant) | signed in, admin or Editor, own password set, admin check | passed door: Editor | Yes |
| 60 | 10629 | PUT | `/api/settings/templates` | the template list: rename and re-file any template manager; add, rewrite or delete only with the new-paper grant (fix P2) | Editor and Admin (template manager; new paper needs the grant) | signed in, admin or Editor, own password set, per-person grant | passed door: Editor | Yes |
| 61 | 10975 | GET | `/api/brain` | a reading, through the reader's walls | Viewer and up (own streams) | signed in | passed door: Viewer, Editor | Yes |
| 62 | 10986 | GET | `/api/ai/config` | says whether Jambo is set up; the per-person split and the key's last four only to admins (fix P4) | Viewer and up (own streams) | signed in, admin check | passed door: Viewer, Editor | Yes |
| 63 | 11065 | GET | `/api/ai/usage` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, admin check | passed door: Viewer, Editor | Yes |
| 64 | 11084 | GET | `/api/ai/spend` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 65 | 11101 | PUT | `/api/ai/allowance` | sets the company's AI allowance | Admin | signed in, admin | refused below Admin | Yes |
| 66 | 11125 | POST | `/api/ai/allowance/document` | asks for a bigger allowance for one document | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 67 | 11131 | PUT | `/api/ai/config` | stores the AI key and models | Admin | signed in, admin | refused below Admin | Yes |
| 68 | 11652 | POST | `/api/ai/graph` | Explorer question | Viewer and up (own streams) | signed in, own password set | passed door: Viewer, Editor | Yes |
| 69 | 11778 | POST | `/api/board/analyst` | Board question | Viewer and up (own streams) | signed in, own password set | passed door: Viewer, Editor | Yes |
| 70 | 11804 | POST | `/api/ai/ocr` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 71 | 11882 | POST | `/api/ai/template` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 72 | 11983 | POST | `/api/ai/draft` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 73 | 12131 | POST | `/api/ai/scratch` | writes new paper with Jambo (grant) | Editor and Admin (template manager; new paper needs the grant) | signed in, own password set, admin or Editor with new-paper grant | refused below Admin | Yes |
| 74 | 12221 | POST | `/api/ai/fill` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 75 | 12475 | POST | `/api/ai/extract` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 76 | 12562 | POST | `/api/ai/blanks` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 77 | 12628 | POST | `/api/ai/section` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 78 | 12724 | POST | `/api/ai/standard` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 79 | 12799 | POST | `/api/ai/notes` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 80 | 12846 | POST | `/api/ai/request` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 81 | 12892 | POST | `/api/ai/amend-plan` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 82 | 12954 | POST | `/api/ai/check` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall, money rights | passed door: Editor | Yes |
| 83 | 13062 | POST | `/api/ai/outline` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 84 | 13180 | POST | `/api/ai/obligations` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 85 | 13285 | POST | `/api/ai/windows` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 86 | 13424 | GET | `/api/contracts/:id/read-state` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall | passed door: Viewer, Editor | Yes |
| 87 | 13430 | POST | `/api/contracts/:id/read-skip` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, own password set, Viewer check, stream wall | passed door: Editor | Yes |
| 88 | 13440 | POST | `/api/ai/breakdown` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 89 | 13592 | POST | `/api/ai/readplan` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 90 | 13618 | POST | `/api/ai/breakdown/point` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 91 | 13661 | POST | `/api/ai/amend` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 92 | 13789 | POST | `/api/ai/brief` | a brief to read (asked by its own guard) | Viewer and up (own streams) | signed in, brief guard, stream wall, money rights | passed door: Editor | Yes |
| 93 | 14036 | POST | `/api/columns/packs` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, own records only | passed door: Editor | Yes |
| 94 | 14051 | PUT | `/api/columns/packs/:id` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 95 | 14060 | DELETE | `/api/columns/packs/:id` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 96 | 14070 | GET | `/api/columns` | a reading, through the reader's walls | Viewer and up (own streams) | signed in | passed door: Viewer, Editor | Yes |
| 97 | 14081 | GET | `/api/columns/summary` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall | passed door: Viewer, Editor | Yes |
| 98 | 14113 | POST | `/api/columns/:askId/keep` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 99 | 14125 | POST | `/api/columns/:askId/name` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 100 | 14139 | DELETE | `/api/columns/:askId` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 101 | 14184 | POST | `/api/columns/answers` | reads kept Discover answers | Viewer and up (own streams) | signed in | passed door: Viewer, Editor | Yes |
| 102 | 14308 | POST | `/api/ai/column-turn` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 103 | 14373 | POST | `/api/ai/column` | asks a question of contracts; a kept question's name moves only for its asker, keeper or an admin (fix P3) | Editor and Admin | signed in, not a Viewer, money rights | passed door: Editor | Yes |
| 104 | 14514 | POST | `/api/columns/reads/:id/stop` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, admin check | passed door: Editor | Yes |
| 105 | 14527 | DELETE | `/api/columns/reads/:id` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, admin check | passed door: Editor | Yes |
| 106 | 14562 | GET | `/api/columns/reads` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall | passed door: Viewer, Editor | Yes |
| 107 | 14592 | PUT | `/api/columns/:askId` | edits a company Discover question | Admin | signed in, admin | refused below Admin | Yes |
| 108 | 14623 | GET | `/api/columns/facts/:cid` | a reading, through the reader's walls | Viewer and up (own streams) | signed in | passed door: Viewer, Editor | Yes |
| 109 | 14647 | GET | `/api/columns/unusual/:cid` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall, code names | passed door: Viewer, Editor | Yes |
| 110 | 14759 | GET | `/api/parties/brief` | a reading, through the reader's walls | Viewer and up (own streams) | signed in | passed door: Viewer, Editor | Yes |
| 111 | 14765 | POST | `/api/ai/party-brief` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 112 | 14796 | POST | `/api/columns/:askId/check` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 113 | 15135 | GET | `/api/contracts/:id/reading-progress` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall | passed door: Viewer, Editor | Yes |
| 114 | 15145 | POST | `/api/ai/readings` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 115 | 15895 | GET | `/api/webhooks` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 116 | 15899 | POST | `/api/webhooks` | company settings or a run | Admin | signed in, admin, own records only | refused below Admin | Yes |
| 117 | 15916 | DELETE | `/api/webhooks/:id` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 118 | 16014 | POST | `/api/intake` | anyone asks the contracts team for something | Any signed-in person, own things | signed in, own password set, stream wall, link token | passed door: Viewer, Editor | Yes |
| 119 | 16073 | GET | `/api/intake` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, Viewer check, stream wall, own records only, request wall | passed door: Viewer, Editor | Yes |
| 120 | 16134 | GET | `/api/intake/:id/files/:fid` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, request wall | passed door: Viewer, Editor | Yes |
| 121 | 16147 | PATCH | `/api/intake/:id` | the asker edits their own request; the holder or an admin moves it | Any signed-in person, own things | signed in, own password set, admin check, Viewer check, stream wall, own records only, request wall | passed door: Viewer, Editor | Yes |
| 122 | 16271 | POST | `/api/intake/:id/check` | the request's holder sends a draft to the asker to check | Any signed-in person, own things | signed in, own password set, Viewer check, own records only, request wall | passed door: Viewer, Editor | Yes |
| 123 | 16305 | POST | `/api/intake/:id/ask` | asks the asker a question | Any signed-in person, own things | signed in, own password set, Viewer check, own records only, request wall | passed door: Viewer, Editor | Yes |
| 124 | 16327 | POST | `/api/intake/:id/ask/answer` | the asker answers | Any signed-in person, own things | signed in, own password set, own records only | passed door: Viewer, Editor | Yes |
| 125 | 16363 | POST | `/api/intake/:id/check/answer` | the asker answers the check | Any signed-in person, own things | signed in, own password set, own records only | passed door: Viewer, Editor | Yes |
| 126 | 16430 | GET | `/r/:token` | an outside page behind its own token | Holder of its link | link token | passed door: signed out, Viewer, Editor | Yes |
| 127 | 16437 | POST | `/r/:token` | an outside page behind its own token | Holder of its link | link token | passed door: signed out, Viewer, Editor | Yes |
| 128 | 16836 | GET | `/api/jobs` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 129 | 16848 | POST | `/api/jobs/:id/retry` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 130 | 17250 | POST | `/api/mailroom` | email-to-HaTi: the mail service posts with the Mailroom key or a signed, time-stamped body; refused 401 without | Anyone | open list, Mailroom key or signature | passed door: signed out, Viewer, Editor | Yes |
| 131 | 17304 | GET | `/track/:token` | opens its request inside HaTi, behind sign-in; the link kept only as its SHA-256 and run out 90 days after the request is finished (fix P4) | Holder of its link | link token | passed door: signed out, Viewer, Editor | Yes |
| 132 | 17428 | GET | `/deal/:token` | an outside page behind its own token | Holder of its link | link token, expiry/withdrawn | passed door: signed out, Viewer, Editor | Yes |
| 133 | 17630 | POST | `/api/ai/renewal` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall, money rights | passed door: Editor | Yes |
| 134 | 17733 | POST | `/api/ai/playbook` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 135 | 19755 | POST | `/api/ai/chat` | asks Jambo (reading) | Viewer and up (own streams) | signed in, own password set | passed door: Viewer, Editor | Yes |
| 136 | 19919 | GET | `/api/ai/log` | company settings or a run | Admin | signed in, admin, stream wall | refused below Admin | Yes |
| 137 | 20126 | POST | `/api/ai/chat/stream` | asks Jambo (reading) | Viewer and up (own streams) | signed in, own password set | passed door: Viewer, Editor | Yes |
| 138 | 20316 | GET | `/api/export/workspace.zip` | company settings or a run | Admin | signed in, admin, stream wall, money rights, code names | refused below Admin | Yes |
| 139 | 20420 | GET | `/api/business-roles` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 140 | 20424 | PUT | `/api/business-roles` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 141 | 20446 | PUT | `/api/business-roles/holder` | company settings or a run | Admin | signed in, admin, admin check | refused below Admin | Yes |
| 142 | 20596 | POST | `/api/clashes/seen` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 143 | 20601 | GET | `/api/access-review` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 144 | 20606 | POST | `/api/access-review/mark` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 145 | 20622 | POST | `/api/access-review/done` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 146 | 20730 | GET | `/api/me/away` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 147 | 20734 | GET | `/api/me/away/reach` | their own account | Any signed-in person, own things | signed in, stream wall | passed door: Viewer, Editor | Yes |
| 148 | 20742 | PUT | `/api/me/away` | their own account | Any signed-in person, own things | signed in, own password set, Viewer check, own records only | passed door: Viewer, Editor | Yes |
| 149 | 20765 | DELETE | `/api/me/away` | their own account | Any signed-in person, own things | signed in, own password set | passed door: Viewer, Editor | Yes |
| 150 | 20827 | GET | `/api/party-records` | a reading, through the reader's walls | Viewer and up (own streams) | signed in | passed door: Viewer, Editor | Yes |
| 151 | 20830 | PUT | `/api/party-records` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 152 | 20919 | POST | `/api/party-records/lookup` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 153 | 21067 | GET | `/api/keeping` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 154 | 21072 | PUT | `/api/keeping/:fid` | company settings or a run | Admin | signed in, admin, stream wall | refused below Admin | Yes |
| 155 | 21091 | POST | `/api/keeping/:fid/run` | company settings or a run | Admin | signed in, admin, stream wall | refused below Admin | Yes |
| 156 | 21181 | GET | `/api/access-check` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 157 | 21182 | POST | `/api/access-check` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 158 | 21187 | POST | `/api/me/email` | their own account | Any signed-in person, own things | signed in | refused below Admin | Yes |
| 159 | 21206 | GET | `/api/me/copy` | a copy of what they may see (needs "take a copy") | Any signed-in person, own things | signed in, stream wall, money rights, per-person grant, own records only | refused below Admin | Yes |
| 160 | 21356 | GET | `/api/trail/summary` | company settings or a run | Admin | signed in, admin, private streams | refused below Admin | Yes |
| 161 | 21365 | GET | `/api/trail/exports` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 162 | 21370 | GET | `/api/trail/export` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 163 | 21452 | GET | `/api/export/contracts.csv` | the list as a spreadsheet (needs "take a copy"; money only with "see money") | Viewer and up (own streams) | signed in, stream wall, money rights, per-person grant, code names | refused below Admin | Yes |
| 164 | 21499 | POST | `/api/export/check` | asks before a spreadsheet the page builds (needs "take a copy") | Viewer and up (own streams) | signed in, own password set, per-person grant | refused below Admin | Yes |
| 165 | 21507 | POST | `/api/sign-meta` | asks the server for the signer's IP and time | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 166 | 22225 | POST | `/api/contracts/:id/distribute` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 167 | 22820 | POST | `/api/contracts/:id/notify-signer` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 168 | 22886 | POST | `/api/contracts/:id/handover` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall, money rights, per-person grant | passed door: Editor | Yes |
| 169 | 23344 | GET | `/api/contracts/:id/chase-preview` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall | passed door: Viewer, Editor | Yes |
| 170 | 23367 | POST | `/api/contracts/:id/chase` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 171 | 23460 | POST | `/api/contracts/:id/mention` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, Viewer check, stream wall, note rooms | passed door: Editor | Yes |
| 172 | 23560 | POST | `/api/contracts/:id/escalate` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, Viewer check, stream wall | passed door: Editor | Yes |
| 173 | 23609 | POST | `/api/contracts/:id/pass` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, Viewer check, stream wall | passed door: Editor | Yes |
| 174 | 23754 | POST | `/api/contracts/:id/sign-approval-notify` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, admin check, stream wall | passed door: Editor | Yes |
| 175 | 24173 | POST | `/api/contracts/:id/memo` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 176 | 24254 | POST | `/api/contracts/:id/review-request` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, Viewer check, stream wall | passed door: Editor | Yes |
| 177 | 24349 | POST | `/api/calendar/share` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 178 | 24390 | POST | `/api/users` | adds a member | Admin | signed in, admin | refused below Admin | Yes |
| 179 | 24458 | POST | `/api/users/:id/invite` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 180 | 24546 | GET | `/api/users/:id/holdings` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 181 | 24551 | POST | `/api/users/:id/handover` | company settings or a run | Admin | signed in, admin, Viewer check, stream wall, code names | refused below Admin | Yes |
| 182 | 24652 | POST | `/api/users/:id/reset-password` | company settings or a run | Admin | signed in, admin, private streams, own records only | refused below Admin | Yes |
| 183 | 24720 | POST | `/api/jambo/unplaced` | a person's unplaced words, kept without their name | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 184 | 24734 | GET | `/api/jambo/unplaced` | what Jambo could not place (admin-only lesson list) | Admin | signed in, admin check | refused below Admin | Yes |
| 185 | 24750 | DELETE | `/api/jambo/unplaced/:id` | drops a lesson | Admin | signed in, own password set, admin check | refused below Admin | Yes |
| 186 | 24756 | GET | `/api/jambo/lessons` | reads the lessons (answers empty to non-admins) | Viewer and up (own streams) | signed in, admin check | passed door: Viewer, Editor | Yes |
| 187 | 24761 | PUT | `/api/jambo/lessons` | company settings or a run | Admin | signed in, own password set, admin check | refused below Admin | Yes |
| 188 | 24815 | POST | `/api/settings-asks` | Ask an admin | Any signed-in person, own things | signed in, own password set, admin check | passed door: Viewer, Editor | Yes |
| 189 | 24829 | GET | `/api/settings-asks` | their own asks; all of them for an admin | Any signed-in person, own things | signed in, admin check | passed door: Viewer, Editor | Yes |
| 190 | 24837 | PATCH | `/api/settings-asks/:id` | an admin answers an ask | Admin | signed in, own password set, admin check, own records only | passed door: Viewer, Editor | Yes (its own check refuses with a real record) |
| 191 | 24955 | GET | `/api/findings` | a reading, through the reader's walls | Viewer and up (own streams) | signed in | passed door: Viewer, Editor | Yes |
| 192 | 24963 | POST | `/api/findings` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 193 | 24981 | DELETE | `/api/findings/:id` | removes a finding (admin or its author) | Editor and Admin | signed in, own password set, admin check | passed door: Viewer, Editor | Yes (its own check refuses with a real record) |
| 194 | 24989 | POST | `/api/findings/:id/notes` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 195 | 25001 | POST | `/api/findings/:id/send` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, Viewer check | passed door: Editor | Yes |
| 196 | 25022 | PATCH | `/api/findings/sends/:id` | answers a finding question sent to you (never a Viewer) | Editor and Admin | signed in | passed door: Viewer, Editor | Yes (its own check refuses with a real record) |
| 197 | 25063 | PATCH | `/api/users/:id` | a person changes their own title and name; everything else (role, grants) is an admin's | Any signed-in person, own things | signed in, admin check, Viewer check, money rights, per-person grant | passed door: Viewer, Editor | Yes |
| 198 | 25318 | DELETE | `/api/users/:id` | removes a member | Admin | signed in, admin | refused below Admin | Yes |
| 199 | 25541 | POST | `/api/people/erase` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 200 | 25943 | POST | `/api/files` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 201 | 26041 | GET | `/api/files/orphans` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 202 | 26047 | GET | `/api/files/:id` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall, template wall | passed door: Viewer, Editor | Yes |
| 203 | 26061 | DELETE | `/api/files/orphans` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 204 | 27113 | POST | `/api/shares` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall, own records only, link token, expiry/withdrawn | passed door: Editor | Yes |
| 205 | 27598 | GET | `/api/shares/pending` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall, money rights | passed door: Viewer, Editor | Yes |
| 206 | 27701 | GET | `/api/shares/overview` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall, expiry/withdrawn | passed door: Viewer, Editor | Yes |
| 207 | 28040 | POST | `/api/shares/:token/ask-new` | the other side of a deal has no account here; the link's own token (and its code, where the company asks one) is the proof, checked by the route | Holder of its link | open list, own records only, link token, expiry/withdrawn | passed door: signed out, Viewer, Editor | Yes |
| 208 | 28070 | GET | `/api/shares/:token` | the other side of a deal has no account here; the link's own token (and its code, where the company asks one) is the proof, checked by the route | Holder of its link | open list, link token, note rooms, expiry/withdrawn | passed door: signed out, Viewer, Editor | Yes |
| 209 | 28690 | GET | `/api/contracts/:id/shares` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall | passed door: Viewer, Editor | Yes |
| 210 | 29051 | POST | `/api/shares/:token/messages` | the other side of a deal has no account here; the link's own token (and its code, where the company asks one) is the proof, checked by the route | Holder of its link | open list, link token, note rooms, expiry/withdrawn | passed door: signed out, Viewer, Editor | Yes |
| 211 | 29107 | POST | `/api/shares/:token/duties` | the other side of a deal has no account here; the link's own token (and its code, where the company asks one) is the proof, checked by the route | Holder of its link | open list, link token, expiry/withdrawn | passed door: signed out, Viewer, Editor | Yes |
| 212 | 29136 | GET | `/api/messages/waiting` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall | passed door: Viewer, Editor | Yes |
| 213 | 29162 | GET | `/api/contracts/:id/messages` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall | passed door: Viewer, Editor | Yes |
| 214 | 29176 | POST | `/api/contracts/:id/messages` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 215 | 29204 | PATCH | `/api/contracts/:id/messages/:mid` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 216 | 29218 | POST | `/api/contracts/:id/notes/react` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 217 | 29284 | GET | `/api/live` | the live notes stream | Viewer and up (own streams) | signed in | passed door: Viewer, Editor | Yes |
| 218 | 29287 | GET | `/api/shares/:token/live` | the other side of a deal has no account here; the link's own token (and its code, where the company asks one) is the proof, checked by the route | Holder of its link | open list, note rooms | passed door: signed out, Viewer, Editor | Yes |
| 219 | 29293 | POST | `/api/live/beat` | typing in a room (a Viewer writes in none) | Editor and Admin | signed in, Viewer check, stream wall | passed door: Viewer, Editor | Yes (its own check refuses with a real record) |
| 220 | 29306 | POST | `/api/shares/:token/live/beat` | the other side of a deal has no account here; the link's own token (and its code, where the company asks one) is the proof, checked by the route | Holder of its link | open list, note rooms | passed door: signed out, Viewer, Editor | Yes |
| 221 | 29318 | POST | `/api/shares/:token/read` | the other side of a deal has no account here; the link's own token (and its code, where the company asks one) is the proof, checked by the route | Holder of its link | open list, note rooms | passed door: signed out, Viewer, Editor | Yes |
| 222 | 29338 | POST | `/api/shares/:token/messages/:mid/react` | the other side of a deal has no account here; the link's own token (and its code, where the company asks one) is the proof, checked by the route | Holder of its link | open list, note rooms | passed door: signed out, Viewer, Editor | Yes |
| 223 | 29356 | PATCH | `/api/shares/:token/messages/:mid` | the other side of a deal has no account here; the link's own token (and its code, where the company asks one) is the proof, checked by the route | Holder of its link | open list, link token, note rooms, expiry/withdrawn | passed door: signed out, Viewer, Editor | Yes |
| 224 | 29405 | PUT | `/api/shares/:token/payload` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall, link token, expiry/withdrawn | passed door: Editor | Yes |
| 225 | 29617 | POST | `/api/shares/:token/derive-view` | the other side of a deal has no account here; the link's own token (and its code, where the company asks one) is the proof, checked by the route | Holder of its link | open list, own records only, link token, expiry/withdrawn | passed door: signed out, Viewer, Editor | Yes |
| 226 | 29638 | POST | `/api/shares/:token/revoke` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall, link token, expiry/withdrawn | passed door: Editor | Yes |
| 227 | 29655 | POST | `/api/shares/:token/extend` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall, link token, expiry/withdrawn | passed door: Editor | Yes |
| 228 | 29689 | POST | `/api/shares/:token/resend` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall, link token, expiry/withdrawn | passed door: Editor | Yes |
| 229 | 29796 | GET | `/api/contracts/:id/engagement` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall | passed door: Viewer, Editor | Yes |
| 230 | 29816 | POST | `/api/shares/:token/otp` | the other side of a deal has no account here; the link's own token (and its code, where the company asks one) is the proof, checked by the route | Holder of its link | open list, link token, expiry/withdrawn | passed door: signed out, Viewer, Editor | Yes |
| 231 | 29886 | POST | `/api/shares/:token/verify-otp` | the other side of a deal has no account here; the link's own token (and its code, where the company asks one) is the proof, checked by the route | Holder of its link | open list, link token, expiry/withdrawn | passed door: signed out, Viewer, Editor | Yes |
| 232 | 29928 | GET | `/api/shares/:token/handover-file` | the other side of a deal has no account here; the link's own token (and its code, where the company asks one) is the proof, checked by the route | Holder of its link | open list, link token, expiry/withdrawn | passed door: signed out, Viewer, Editor | Yes |
| 233 | 29981 | POST | `/api/shares/:token/respond` | the other side of a deal has no account here; the link's own token (and its code, where the company asks one) is the proof, checked by the route | Holder of its link | open list, known link, link token, expiry/withdrawn | passed door: signed out, Viewer, Editor | Yes |
| 234 | 30409 | PUT | `/api/me/prefs` | their own account | Any signed-in person, own things | signed in, admin check | passed door: Viewer, Editor | Yes |
| 235 | 30686 | GET | `/api/home/gifts` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 236 | 30691 | POST | `/api/home/gifts` | their own account | Any signed-in person, own things | signed in, not a Viewer | passed door: Editor | Yes |
| 237 | 30713 | POST | `/api/home/gifts/:id/seen` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 238 | 30719 | POST | `/api/home/gifts/:id/dismiss` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 239 | 30725 | DELETE | `/api/home/gifts/:id` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 240 | 30742 | PUT | `/api/home/kept` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 241 | 30762 | PUT | `/api/home/moved` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 242 | 30814 | GET | `/api/book/snapshots` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall, money rights | passed door: Viewer, Editor | Yes |
| 243 | 30836 | POST | `/api/password/reset-request` | a person who forgot their password asks for a reset link (same answer whether or not the address exists) | Anyone | open list, expiry/withdrawn | passed door: signed out, Viewer, Editor | Yes |
| 244 | 30872 | POST | `/api/password/change` | their own account | Any signed-in person, own things | signed in, own records only | refused below Admin | Yes |
| 245 | 30894 | POST | `/api/password/reset` | the reset link from that email sets a new password; its one-time token is the proof | Anyone | open list, own records only, expiry/withdrawn | passed door: signed out, Viewer, Editor | Yes |
| 246 | 30916 | POST | `/api/batches` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 247 | 30926 | PATCH | `/api/batches/:id` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 248 | 30936 | GET | `/api/batches/unfinished` | a reading, through the reader's walls | Viewer and up (own streams) | signed in | passed door: Viewer, Editor | Yes |
| 249 | 30942 | DELETE | `/api/batches/:id` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 250 | 30964 | GET | `/api/outbox` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 251 | 30981 | PUT | `/api/mail/config` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 252 | 31691 | POST | `/api/reminders/run` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 253 | 31848 | GET | `/api/push/key` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 254 | 31853 | POST | `/api/push/subscribe` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 255 | 31871 | POST | `/api/push/unsubscribe` | their own account | Any signed-in person, own things | signed in, own records only | passed door: Viewer, Editor | Yes |
| 256 | 32074 | POST | `/api/daily-brief/run` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 257 | 32188 | POST | `/api/renewal-prep/run` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 258 | 32283 | POST | `/api/playbook-prep/run` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 259 | 32883 | POST | `/api/import/read` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 260 | 32924 | GET | `/api/import/queue` | the import queue | Editor and Admin | signed in, not a Viewer, admin check | passed door: Editor | Yes |
| 261 | 33156 | POST | `/api/agents/:k/sendback` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 262 | 33594 | POST | `/api/board/accuracy/run` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 263 | 33601 | GET | `/api/board/accuracy` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 264 | 33786 | GET | `/api/board/reading` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 265 | 33801 | PUT | `/api/board/reading` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 266 | 33810 | POST | `/api/board/reading/run` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 267 | 33854 | GET | `/api/agents/status` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, admin check, stream wall, expiry/withdrawn | passed door: Viewer, Editor | Yes |
| 268 | 33889 | POST | `/api/agents/:k/run` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 269 | 33898 | GET | `/api/agents/pieces` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, stream wall | passed door: Viewer, Editor | Yes |
| 270 | 33920 | POST | `/api/agents/outcome` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall | passed door: Editor | Yes |
| 271 | 33943 | POST | `/api/agents/prepared` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall, request wall | passed door: Editor | Yes |
| 272 | 34078 | POST | `/api/agents/rebuild` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 273 | 34088 | PUT | `/api/settings/agent-points` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 274 | 34113 | PUT | `/api/agents/:k/settings` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 275 | 34459 | GET | `/api/reports/monthly` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 276 | 34466 | PUT | `/api/reports/monthly/settings` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 277 | 34482 | POST | `/api/reports/monthly/run` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 278 | 34488 | POST | `/api/shares/:token/applied` | marks a link's answer applied: only for who may see its contract, asked before anything is written (fix P3) | Editor and Admin | signed in, not a Viewer, stream wall, link token | passed door: Editor | Yes |
| 279 | 34563 | GET | `/api/me/items` | their own account | Any signed-in person, own things | signed in, own records only | passed door: Viewer, Editor | Yes |
| 280 | 34570 | POST | `/api/me/items` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 281 | 34581 | PUT | `/api/me/items/:id` | their own account | Any signed-in person, own things | signed in, own records only | passed door: Viewer, Editor | Yes |
| 282 | 34591 | DELETE | `/api/me/items/:id` | their own account | Any signed-in person, own things | signed in, own records only | passed door: Viewer, Editor | Yes |
| 283 | 34666 | GET | `/api/notebook` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, admin check, own records only, notebook wall | passed door: Viewer, Editor | Yes |
| 284 | 34671 | GET | `/api/notebook/:id` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, notebook wall | passed door: Viewer, Editor | Yes |
| 285 | 34677 | POST | `/api/notebook` | Mine shelf for anyone; Company shelf admins only | Any signed-in person, own things | signed in, own password set, admin check, own records only | passed door: Viewer, Editor | Yes |
| 286 | 34690 | PUT | `/api/notebook/:id` | its writer (Company: admins) | Any signed-in person, own things | signed in, own password set, notebook wall | passed door: Viewer, Editor | Yes |
| 287 | 34700 | POST | `/api/notebook/:id/checked` | its writer | Any signed-in person, own things | signed in, own password set, notebook wall | passed door: Viewer, Editor | Yes |
| 288 | 34711 | POST | `/api/notebook/:id/unchecked` | its writer | Any signed-in person, own things | signed in, own password set, notebook wall | passed door: Viewer, Editor | Yes |
| 289 | 34725 | DELETE | `/api/notebook/:id` | its writer | Any signed-in person, own things | signed in, own password set, notebook wall | passed door: Viewer, Editor | Yes |
| 290 | 34733 | POST | `/api/notebook/:id/restore` | its writer | Any signed-in person, own things | signed in, own password set, own records only, notebook wall | passed door: Viewer, Editor | Yes |
| 291 | 34743 | POST | `/api/notebook/:id/shelf` | moves between shelves | Admin | signed in, own password set, admin check, own records only, notebook wall | passed door: Viewer, Editor | Yes (its own check refuses with a real record) |
| 292 | 34910 | GET | `/api/me/watches` | their own account | Any signed-in person, own things | signed in | passed door: Viewer, Editor | Yes |
| 293 | 34911 | POST | `/api/me/watches` | their own account | Any signed-in person, own things | signed in, own records only | passed door: Viewer, Editor | Yes |
| 294 | 34929 | PATCH | `/api/me/watches/:id` | their own account | Any signed-in person, own things | signed in, Viewer check, stream wall, own records only | passed door: Viewer, Editor | Yes |
| 295 | 34960 | GET | `/api/me/watches/:id` | their own account | Any signed-in person, own things | signed in, stream wall, own records only | passed door: Viewer, Editor | Yes |
| 296 | 34965 | DELETE | `/api/me/watches/:id` | their own account | Any signed-in person, own things | signed in, own records only | passed door: Viewer, Editor | Yes |
| 297 | 35234 | POST | `/api/watches/run` | company settings or a run | Admin | signed in, admin | refused below Admin | Yes |
| 298 | 35290 | POST | `/api/ai/settings-why` | asks why a setting is so | Viewer and up (own streams) | signed in, own password set, admin check | passed door: Viewer, Editor | Yes |
| 299 | 35374 | POST | `/api/ai/plan` | plans a calendar week | Viewer and up (own streams) | signed in, own password set | passed door: Viewer, Editor | Yes |
| 300 | 35634 | GET | `/api/advice/rates` | the public advice intake page shows the published rate card and feedback dates | Anyone | open list | passed door: signed out, Viewer, Editor | Yes |
| 301 | 35655 | POST | `/api/advice/requests` | a customer without an account submits an advice request from the public intake page (rate limited) | Anyone | open list | passed door: signed out, Viewer, Editor | Yes |
| 302 | 35687 | GET | `/api/advice/track/:token` | the customer follows their request; the link kept only as its SHA-256 and run out 90 days after it is Delivered or Closed (fix P4) | Holder of its link | open list, link token | passed door: signed out, Viewer, Editor | Yes |
| 303 | 35701 | GET | `/api/advice/requests` | the advice desk (customer emails, notes) | Editor and Admin (template manager; new paper needs the grant) | signed in, admin or Editor | passed door: Editor | Yes |
| 304 | 35709 | PUT | `/api/advice/requests/:id` | works an advice request | Editor and Admin | signed in, not a Viewer | passed door: Editor | Yes |
| 305 | 36365 | GET | `/api/templates` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, template wall | passed door: Viewer, Editor | Yes |
| 306 | 36371 | POST | `/api/templates` | new paper (grant) | Editor and Admin (template manager; new paper needs the grant) | signed in, admin or Editor with new-paper grant, own password set, own records only | refused below Admin | Yes |
| 307 | 36400 | GET | `/api/templates/:id` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, template wall | passed door: Viewer, Editor | Yes |
| 308 | 36414 | PATCH | `/api/templates/:id` | edits a template | Editor and Admin (template manager; new paper needs the grant) | signed in, admin or Editor, own password set, template wall | passed door: Editor | Yes |
| 309 | 36456 | PUT | `/api/templates/:id/skipped` | new paper (grant) | Editor and Admin (template manager; new paper needs the grant) | signed in, admin or Editor with new-paper grant, own password set, template wall | refused below Admin | Yes |
| 310 | 36471 | DELETE | `/api/templates/:id` | deletes a template: only with the new-paper grant (fix P2; owner, 8 Dec 2026) | Editor and Admin (template manager; new paper needs the grant) | signed in, admin or Editor with new-paper grant, own password set, template wall | refused below Admin | Yes |
| 311 | 36492 | GET | `/api/templates/:id/versions/:vid` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, template wall | passed door: Viewer, Editor | Yes |
| 312 | 36524 | PUT | `/api/templates/:id/versions/:vid` | new paper (grant) | Editor and Admin (template manager; new paper needs the grant) | signed in, admin or Editor with new-paper grant, own password set, template wall | refused below Admin | Yes |
| 313 | 36588 | POST | `/api/templates/:id/versions/:vid/publish` | publishes (grant) | Editor and Admin (template manager; new paper needs the grant) | signed in, admin or Editor with new-paper grant, own password set, template wall | refused below Admin | Yes |
| 314 | 36666 | POST | `/api/templates/:id/versions` | new version (grant) | Editor and Admin (template manager; new paper needs the grant) | signed in, admin or Editor with new-paper grant, own password set, template wall | refused below Admin | Yes |
| 315 | 36815 | POST | `/api/contracts/:id/save-as-template` | new paper (grant) | Editor and Admin (template manager; new paper needs the grant) | signed in, admin or Editor with new-paper grant, own password set, stream wall, own records only | refused below Admin | Yes |
| 316 | 36967 | POST | `/api/templates/:id/contracts` | a change; a Viewer only reads | Editor and Admin | signed in, not a Viewer, stream wall, per-person grant, template wall | passed door: Editor | Yes |
| 317 | 37145 | POST | `/api/shares/:token/template-values` | the other side of a deal has no account here; the link's own token (and its code, where the company asks one) is the proof, checked by the route | Holder of its link | open list, link token, expiry/withdrawn | passed door: signed out, Viewer, Editor | Yes |
| 318 | 37583 | POST | `/api/templates/upload` | new paper (grant) | Editor and Admin (template manager; new paper needs the grant) | signed in, admin or Editor with new-paper grant, own password set, own records only | refused below Admin | Yes |
| 319 | 37781 | GET | `/api/org/branding` | a reading, through the reader's walls | Viewer and up (own streams) | signed in, template wall | passed door: Viewer, Editor | Yes |
| 320 | 37791 | PUT | `/api/templates/:id/look` | company settings or a run | Admin | signed in, admin, own password set, template wall | refused below Admin | Yes |
| 321 | 37846 | GET | `/api/look/changes` | reads the look history | Viewer and up (own streams) | signed in | passed door: Viewer, Editor | Yes |
| 322 | 37847 | POST | `/api/look/changes` | proposes a change to how contracts look | Admin | signed in, own password set | refused below Admin | Yes |
| 323 | 37848 | POST | `/api/look/changes/:id/decide` | second admin's yes | Admin | signed in, own password set, admin check | refused below Admin | Yes |
| 324 | 37870 | POST | `/api/look/changes/:id/withdraw` | the proposing admin withdraws | Admin | signed in, own password set | passed door: Viewer, Editor | Yes (its own check refuses with a real record) |
| 325 | 37880 | POST | `/api/look/changes/:id/revert` | goes back to an applied look | Admin | signed in, own password set | passed door: Viewer, Editor | Yes (its own check refuses with a real record) |
| 326 | 38061 | PUT | `/api/org/branding` | design step; the look and the company identity only an admin's | Editor and Admin (template manager; new paper needs the grant) | signed in, admin or Editor, own password set, admin check | passed door: Editor | Yes |
| 327 | 38075 | GET | `/api/org/profile-values` | a reading, through the reader's walls | Viewer and up (own streams) | signed in | passed door: Viewer, Editor | Yes |
| 328 | 38079 | PUT | `/api/org/profile-values` | company values templates fill in; the company's name, registration number and address only an Admin (fix P1) | Editor and Admin (template manager; new paper needs the grant) | signed in, admin or Editor, own password set, admin check | passed door: Editor | Yes |
| 329 | 38137 | GET | `/` | the app's own page and files | Anyone | none | passed door: signed out, Viewer, Editor | Yes |
| 330 | 38138 | GET | `/index.html` | the app's own page and files | Anyone | none | passed door: signed out, Viewer, Editor | Yes |
| 331 | 38142 | GET | `/sw.js` | the app's own page and files | Anyone | none | passed door: signed out, Viewer, Editor | Yes |
| 332 | 38144 | GET | `/manifest.webmanifest` | the app's own page and files | Anyone | none | passed door: signed out, Viewer, Editor | Yes |

## Mismatches found inside routes, and what became of them (fix round, 8 Dec 2026)

The door of all 332 routes matches the table. The deep check found six routes where an Editor could do more than they should, and two small leaks. After the fix round every one of them matches the table again, and the two the owner decided on 8 Dec 2026 are settled as the owner ruled (below). Every fix is proved for each role (signed out, Viewer, Editor without the grant, Editor with it, Admin) in audit-tests/rule2-fixes.test.js, red on the old code first.

| Was | Route | Line now | What went wrong | Now | Proof |
|---|---|---|---|---|---|
| High | PUT `/api/org/profile-values` | server/server.js:38079 (read by `tplOrgValues` :36948) | An Editor saved the company's name, registration number and address that new contracts are filled with | Fixed: only an Admin changes them (asked as a difference); the branding identity always wins when a contract is filled in; a value Company & market already holds is refused here (409), for an Admin too, never a silent save | runs |
| Medium-High | PUT `/api/settings/templates` | server/server.js:10629 | An Editor without the new-paper grant added, rewrote or removed drafting templates | Fixed: add, rewrite or delete of OUR paper needs the grant; rename and re-file do not; the other side's paper (`theirs: true`) stays open (owner, 8 Dec 2026), and flipping it is a rewrite; an old id-less template is matched by its content | runs |
| (same type) | DELETE `/api/templates/:id` | server/server.js:36471 | Any template manager deleted a library template | Fixed: needs the new-paper grant (owner, 8 Dec 2026: "Delete needs permission") | runs |
| Low-Medium | GET `/api/export/contracts.csv`, POST `/api/export/check` | server/server.js:21452, :21499 | The whole-list spreadsheet did not ask the "take a copy" grant | Fixed by the owner's ruling (8 Dec 2026, Option B as the owner described it): the whole-list file asks "take a copy" on the server; every spreadsheet the page builds (the list, a picked set, the Explorer's list, Discover's results, Reports, a chart's numbers, Import's review sheet) asks the server first and is grey with the reason for whoever lacks it | runs (audit-tests/rule2-owner-rulings.test.js) |
| Low | PUT `/api/settings/filing` | server/server.js:10533 | An Editor replaced or emptied the filing categories | Fixed: an Editor adds a category; a missing one is kept, a rename refused (as streams); a list left out of the save is kept, for an Admin too | runs |
| Low | POST `/api/shares/:token/applied` | server/server.js:34488 | Marked a link's answer applied before asking whether the person may see that contract | Fixed: the stream is asked first; outside it, "not found" and nothing written | runs (was code-read) |
| Low | POST `/api/ai/column` (`colAskKeep`) | server/server.js:14373 (`colAskKeep` :14254) | Asking a question with the same words renamed a kept company question | Fixed: the name moves only for the asker, keeper or an admin; a pack's keep leaves the first asker as keeper | runs (was code-read) |
| Low | GET `/api/ai/config` | server/server.js:10986 | Every signed-in person saw the AI key's last four characters | Fixed: admins only | runs |
| Low | GET `/track/:token`, GET `/api/advice/track/:token` | server/server.js:17304, :35687 | Tokens stored as sent, and never ran out | Fixed: stored only as SHA-256 (secret sealed for the team's Copy link), moved on start without breaking sent links, run out 90 days after the request is finished; the sealed copies (and share links') follow a new server key (`linkSealsMove`) | runs |

The owner's second ruling (8 Dec 2026, Option A): a member without "see money" still reads money written in the contract's own wording, **kept on purpose** — hiding words would change what the contract says; the figure stays hidden everywhere else (lists, panels, figures, totals). Pinned for every role in audit-tests/rule2-owner-rulings.test.js (R2).
