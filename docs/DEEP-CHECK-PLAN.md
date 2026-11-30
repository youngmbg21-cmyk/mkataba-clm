# DEEP CHECK — HaTi's bug review, one part at a time

The owner's plan (29 Nov 2026). Its code name is **DEEP CHECK**, so it is never mixed up with
the owner's everyday bug reviews (those still fix every bug as they go). HaTi is too big to check in one go, so it is checked in
30 ROUNDS, one part of the app per round, riskiest first. Every round follows THE SAME
RECIPE, so nothing is skipped and any new chat can carry on where the last one stopped.

**THE ONE EXCEPTION (owner, 29 Nov 2026):** inside Deep Check, a round FINDS AND PROVES ONLY —
it does NOT fix, even though the house rule says "fix every bug you come across". Fixes come
at the end of the round, when the owner says so. Everywhere outside Deep Check the house rule
stands unchanged.

**How the owner starts a round:** "Deep Check: round N" (find and prove, no fixes).
**How the owner gets the fixes:** "Deep Check: fix round N" (all of them), or
"Deep Check: fix R1-1 and R1-3" (only those).
**How the owner sees progress:** "Show me the Deep Check list".
**Finding numbers:** R<round>-<n> (R1-1, R1-2 …) so they never clash with the earlier
sweep's B-1 … B-20.

---

## THE RECIPE — every round, in this order

**ONE ROUND PER CHAT.** Start each round in a fresh chat; a crowded chat is where loose
ends hide.

0. **Get ready.** Bring the branch up to `origin/main`. Read this file, then the round's
   headings below in CLAUDE.md's MAP, then the same headings in docs/MAP-HISTORY.md
   (grep, never the whole file) and docs/MAP-TESTS.md. Never read a >300 KB file whole.

1. **Write down the PROMISES.** In plain English, list what this part of HaTi promises
   ("a Viewer can never press Send", "a signed contract's words never change"). Take
   them from the rule book and from what the screens say. Show the list to the owner
   at the top of the report.

2. **Find EVERY PLACE each promise lives.** HaTi draws the same thing many times. For
   each promise check: the page · the side panel (Jambo's) · the pop-ups · the phone
   (js/mobile*.js) · the other side's page (portal) · Jambo's answers and chips ·
   the bell, Needs you and emails · and THE SERVER (server routes must hold the promise
   even if the page is skipped). A promise kept on the page but not on the server is a
   bug.

3. **Hunt the LOOSE ENDS.** For each promise ask:
   - Does every button do what it says, and land where the reader expects?
   - Does something start and never finish (a step that does not open the next, an ask
     never closed, a count that never goes down)?
   - Does a count on a door match the list behind it?
   - Does a refusal say why and what to do next?
   - Do old words, old buttons or old pages still linger after a change?
   - Does reading something secretly save something?
   - Does it hold in both languages (English, Swedish) and at the owner's three screens?

4. **PROVE each finding.** A suspicion is not a finding. Each one needs a test that
   FAILS on today's code, or exact steps: "do this, then this goes wrong". Anything
   that cannot be proved is listed separately as "Not proved", never fixed blind.

5. **DO NOT FIX** (the Deep Check exception). Each proved finding gets a number
   (R1-1, R1-2 …), how serious it is (Serious · Medium · Small), and one plain sentence
   on what the fix would be and whether it needs the owner's decision. The failing test
   is KEPT (saved, not wired into the passing set) so the fix can turn it green later.

6. **FRESH EYES.** A second helper, which did not do steps 1–5, reviews the same part
   on its own: give it the promises and the code, NOT the findings. It looks for what
   was missed and challenges each finding (a false alarm is dropped). What it finds goes
   through steps 4–5 too.

7. **REPORT** to the owner, short and plain: the promises; the findings, most serious
   first; what needs the owner's decision; what could not be proved; what fresh eyes
   added. Write the findings into this file's Round log and into BUGLOG.md under
   "Deep Check round N — found, not yet fixed". Mark the round ◐ (found). Commit locally
   and ASK before pushing.

8. **THE FIXES — only on "Deep Check: fix round N"** (or named R-numbers). Each fix at the
   ROOT CAUSE, in EVERY place it appears, its test turned green; nothing new built.
   Fresh eyes check the fixes. `npm run lint` and the round's tests from MAP-TESTS.md plus
   every changed test file — never the full suite unless the owner asks. Photos at the
   three screens for anything visible. Each fix becomes a "Fixed" line in BUGLOG.md;
   the round is ticked ☑. Commit locally and ASK before pushing (unless "auto pilot").

---

## THE ROUNDS — riskiest first

Status: ☐ not started · ◐ found, waiting for fixes · ☑ fixed (date, pull request)

### Group 1 — Who can see and do what
A slip here can show one client's data to the wrong person.

| # | Round | What it covers | MAP headings to read | Status |
|---|---|---|---|---|
| 1 | Viewers and who may act | A Viewer reads only: no work, no buttons that act, no mail, no approvals; per-person grants (signing cap, re-file, hold, new paper, decide standards) | THE ONE DESK — NEEDS YOU; PER-PERSON GRANTS; STREAM ACCESS, PEOPLE, RE-FILING (grants part) | ☑ 29 Nov 2026 |
| 2 | Streams and private streams | Each person sees only their streams; private streams only by name, admins too; search, counts and Jambo respect the same walls | STREAM ACCESS, PEOPLE, RE-FILING; ONE SEARCH OVER HaTi; ALERT ME WHEN | ☑ 29 Nov 2026 |
| 3 | What never reaches the other side | Internal review, held changes, suggestions, internal notes, code names, names of people, our advice — never in a link, email, Word file or their page | INTERNAL REVIEW; THE SEAT DECIDES; NOTES AND COMMENTS (rooms); WHERE THE DEAL STANDS; SETTINGS (code names) | ☑ 29 Nov 2026 |
| 4 | Money rights | No money for people without money rights, anywhere; each contract in its own currency; no guessed rates | MONEY IN ITS OWN CURRENCY; DOES MONEY PASS; the money lines across the MAP | ☑ 29 Nov 2026 |
| 5 | The server's wall on saving | A contract save can only change what that person may change; signed records frozen; admin-only fields; sign-in limits | THE LEGAL AND LAUNCH AUDITS' FIXES; THE LIGHT LIST; THE SERVER IS THE WALL | ☑ 29 Nov 2026 |

### Group 2 — Signing

| # | Round | What it covers | MAP headings to read | Status |
|---|---|---|---|---|
| 6 | Before you sign | The one list of what blocks signing; approvals; a named person's yes; signing limits | SIGNING — ONE LIST; A NAMED PERSON'S YES; OTHER PAGES (approvals) | ☑ 29 Nov 2026 |
| 7 | Sign links and the signing route | Who signs, in what order, links bound to the route, review links cannot sign, signing on the paper | SIGN LINKS, SIGNERS; WHO SIGNS, ON THE WORKING PAPER; SIGNING ON THE PAPER; REDLINE HERE, SIGN THERE | ☑ 29 Nov 2026 |
| 8 | After signing | Signed words frozen; sealing and executed copies; blanks left when signed | THE OVERNIGHT RUN; THE DOSSIER (sealed paper); THE DOCUMENT TAB, AND THE TWO COPIES | ☑ 29 Nov 2026 |

### Group 3 — Sending and the other side

| # | Round | What it covers | MAP headings to read | Status |
|---|---|---|---|---|
| 9 | The Send screen | "Sent" means sent; first send clean; the note; reminders; mail reply-to | THE SEND SCREEN; "SENT" MUST MEAN SENT | ☑ 29 Nov 2026 (auto pilot, PR #1101) |
| 10 | Guest links and codes | The code check, link kinds, links landing on the right thing, staff mail never carries secrets | A NAMED GUEST'S LINK; A LINK LANDS ON WHAT YOU CAME TO DO | ☑ 30 Nov 2026 (auto pilot, PR #1104) |
| 11 | The other side's page | Their tabs, their edits, their notes, their duty ticks, what they may and may not see | THE COUNTERPARTY'S PAGE; WHERE THE DEAL STANDS (theirs) | ☑ 30 Nov 2026 (auto pilot, PR #1105) |

### Group 4 — Negotiation

| # | Round | What it covers | MAP headings to read | Status |
|---|---|---|---|---|
| 12 | Filing a change | The one funnel; guards; one proposal on the table; counters on top | THE MAP — HOW CHANGES GET FILED; ONE PROPOSAL; THE LAYERED REDLINE | ☑ 30 Nov 2026 (auto pilot, PR #1107) |
| 13 | The desk, seats and locks | Lead, contributor, reader; taking turns; follow me; who is in the room | THE NEGOTIATION DESK; THE SEAT DECIDES; TAKE IT IN TURNS; FOLLOW ME; WHO IS IN THE ROOM | ☑ 30 Nov 2026 (auto pilot, PR #1109) |
| 14 | Redlines and the clause editor | The changes column, the ladder, the editor, accept / reject / counter | NEGOTIATE; THE TRACKED-CHANGES COLUMN; THE CLAUSE PANEL AND THE LADDER; EDIT WITH COPILOT | ☑ 30 Nov 2026 (auto pilot, PR #1111) |
| 15 | Notes and live conversations | Notes, rooms, mentions, likes, live pings, edit/delete rules | NOTES AND COMMENTS | ☑ 30 Nov 2026 (auto pilot, PR #1113) |
| 16 | Playbook, standards and risks | Positions, departures, who decides, risk scan | STANDARDS — THE LADDER; OUR STANDARDS, THE PLAYBOOK; RISKS TO LOOK AT | ☑ 30 Nov 2026 (auto pilot, PR #1115) |

### Group 5 — Duties, dates and amendments

| # | Round | What it covers | MAP headings to read | Status |
|---|---|---|---|---|
| 17 | Duties and reminders | Duties page, whose duty, chasing, their reminders, weekly walk | OBLIGATIONS | ☑ 30 Nov 2026 (auto pilot, PR #1117) |
| 18 | Amendments and renewals | Amend doors, the amended deal read everywhere, renewals | AN AMENDMENT IS WRITTEN HERE | ☐ |
| 19 | Dates and overnight services | Calendar, nudges, daily brief, overnight jobs, dates that depend on the day | CALENDAR; GAP MAP; THE OVERNIGHT RUN; THE OVERNIGHT CLEAN-UP RULES; THE PROCESS REVIEW'S FIXES | ☐ |

### Group 6 — Getting contracts in

| # | Round | What it covers | MAP headings to read | Status |
|---|---|---|---|---|
| 20 | Upload and reading the paper | Upload, clause splitting, numbering, Word and PDF in and out | THE UPLOAD; WHAT COUNTS AS A CLAUSE; THE WORD FILE WE WRITE | ☐ |
| 21 | New agreement and templates | New agreement sheet, draft from a sentence, templates, the builder, fill forms | NEW AGREEMENT; THE TEMPLATES PAGE, THE BUILDER; THE DETAILS TAB | ☐ |
| 22 | Import and requests | Import check, requests, mailroom | THE SAP BENCHMARK, BATCH 2 | ☐ |

### Group 7 — Jambo

| # | Round | What it covers | MAP headings to read | Status |
|---|---|---|---|---|
| 23 | Jambo's honesty | Never writes without a press; cut-short said; no money figure for AI work; quotes real; follows the rules, never around them | THE AI'S READING RULES; COPILOT READS A CONTRACT ON ARRIVAL; JAMBO'S AGENTS; the Nine Flow Rules 7 and 7b | ☐ |
| 24 | Jambo's ways around HaTi | Typing to move, "/" commands, Discover, the instructor, lessons | NAVIGABLE BY TYPING; JAMBO'S MAP; JAMBO THE INSTRUCTOR; ASK A COLUMN; WHAT JAMBO COULD NOT PLACE | ☐ |

### Group 8 — Pages and everyday use

| # | Round | What it covers | MAP headings to read | Status |
|---|---|---|---|---|
| 25 | Home, the Board and Needs you | Every count matches its list; rows go to their work | HOME — THE BOARD; THE ONE DESK; THE OVERVIEW | ☐ |
| 26 | The Dossier | What stands, clauses tab, fill in, the middle, Back | THE DOSSIER END TO END; THE MIDDLE; THE THREAD; STAKES | ☐ |
| 27 | Lists | Contracts list, folders, customers, list heads, filters | CONTRACTS AND NEGOTIATIONS ARE ONE TABLE; CUSTOMER FOLDERS; THE LIST HEAD; THE LIST INSPECTOR | ☐ |
| 28 | Settings and people | Settings sheets, people, password reset, contract look, access check | SETTINGS & RULES; STREAM ACCESS, PEOPLE (people part) | ☐ |
| 29 | The phone | Same readings, nothing filed, nothing missing | THE PHONE | ☐ |
| 30 | Everything else | Notebook, my notes, Handbook, two languages, printing, pop-ups | THE NOTEBOOK; MY NOTES; THE HANDBOOK; TWO LANGUAGES; PRINTING; THE POP-UPS | ☐ |

---

## Round log

(Each round adds its findings when found, then the fixes: date · round · R-numbers found · R-numbers fixed · asked · pull request.)

### Round 1 — Viewers and who may act (found 29 Nov 2026, ◐)
Found R1-1 … R1-7; fixed none yet. Tests in test/deep-check/ (r1-*, fe-r1-*), each failing on today's code. Details in BUGLOG.md, "Deep Check round 1 — found, not yet fixed".
- R1-1 Serious — an Editor can give themself "decide standards" (self-service PATCH misses that grant).
- R1-2 Serious — signing limit, sign folders and the check before signing skipped by a signature with another method word.
- R1-3 Medium — made a Viewer: stand-in away rules and held requests not handed on, nothing said.
- R1-4 Medium — a finding's question put to a Viewer who may never answer; mailed for ever.
- R1-5 Medium — Viewer offered "/check" and "/handover"; typed writing commands run for a Viewer. Asks: may a Viewer run Check against?
- R1-6 Small — a Viewer offered live in the hand-off picker; the pass is refused. Asks: may a Viewer receive a Handover pack?
- R1-7 Medium — save-as-template made without the new-paper grant on the server. Asks: close the route (reverses f331's Sep pin)?
Fresh eyes added R1-1 and the held-requests half of R1-3, and confirmed R1-3 and R1-5 on their own.
- FIXED 29 Nov 2026 ("Deep Check: fix round 1"): R1-1 … R1-7, all seven; owner's rulings: hide Check against and Handover pack from Viewers (R1-5), grey Viewers in hand-off pickers (R1-6), close save-as-template on the server (R1-7). Tests moved into the passing set as f1286-deep-check-*. Left for round 7: the signature-names-its-maker guard asks only 'session-authenticated'.

### Round 2 — Streams and private streams (found 29 Nov 2026, ◐)
Found R2-1 … R2-11; fixed none yet. Tests in test/deep-check/ (r2-*, fe-r2-*), each failing on today's code. Details in BUGLOG.md, "Deep Check round 2 — found, not yet fixed".
How it was hunted: a sweep called every GET route (with a private contract id, and searching the private party's name), every write route on a private contract, and every Jambo route, as an admin the stream does not name and as a member of one stream — on a bare workspace and on a busy one (mail sent, Jambo asked, duties, party facts, Discover reads). All of those held; what follows is what did not.
- R2-1 Serious — a family across the wall: an amendment filed in a private stream under an open master; renewal advice shows its name, status and end date to readers of the master (and Jambo reads it), and the master's owner is mailed "Renewal in 90 days" off the hidden date. Same root in every family reader (daily brief, watches, renewal prep). Asks: forbid a family across a private wall, or read each family through the reader's walls?
- R2-2 Serious (fresh eyes) — the archive-import reader moves any contract the caller can see into the stream its type suggests, with no re-file right and no stream check: a one-stream member moved MK-A2 into a private stream no one but its named person can open.
- R2-3 Serious (fresh eyes) — the agents page (GET /api/agents/status) shows every member each agent run's contract and its whole result, quotes of the wording included, whatever their streams.
- R2-4 Serious (found on the way) — Settings' email outbox list prints each subject unescaped; a contract named with hidden page code runs in the admin's browser.
- R2-5 Medium — two admin-only logs ignore the wall: the outbox (subjects and bodies) and Jambo's question log show private contracts to an admin the stream does not name.
- R2-6 Medium (owner's ruling) — an un-named admin can take a private stream quietly: name themself and remove the others in one save (nobody told), or switch it off, read, switch it on (nobody told, no open recorded); a named admin's workspace export records no open either.
- R2-7 Medium (owner's ruling) — an un-named admin can reset a named colleague's password and read the stream as them; the stream records nothing.
- R2-8 Medium (fresh eyes) — the Parties list's "On paper" and the Folders tiles add a private stream's money (cunMoney, regFolderRead; the party panel's signed share by the same code). Asks: may the private stream's own tile show its own total to its named people?
- R2-9 Medium (fresh eyes) — a NEW contract may name a parent the creator cannot see, or one that does not exist; the parent check runs only on an existing contract.
- R2-10 Small (owner's ruling) — an approval step "an admin" on a private stream naming no admin can never be answered; nobody is told, and Remind blames email addresses.
- R2-11 Small (found on the way) — the old import "batches" routes: any member (a Viewer too) reads everyone's, any editor deletes anyone's; no screen uses them.
Not proved / for the owner: the monthly letter to "all" carries every open stream's names to one-stream members (the code says on purpose); the browser reads a stored empty stream list as "all" where the server reads "none" (display only); Discover's read list counts reads of contracts the reader cannot see (counts only); a request keeps showing its contract id after the contract moves out of the asker's streams; a template saved from a private contract carries its wording to everyone (may be by design); Jambo's chat tools were read, not driven with a scripted model.
- OWNER'S RULINGS for the fixes (29 Nov 2026, asked in a survey, every recommendation taken): R2-1 each reader sees only their part of a contract family; R2-6 an admin may still change a private stream, but every self-add, removal and switch-off is told on the bell to everyone named before and after, and reads while it is off are recorded; R2-7 the password reset stays, written on every private stream naming that person and told to the others named; R2-8 private money in no shared total, the private stream's own tile shows its own total to its named people; R2-10 warn on the save and say the real reason on the contract (Ask an admin to add themself); R2-11 remove the unused batches routes; the two grey areas fixed too — the monthly letter covers only each reader's streams, and saving a private contract as a template asks first and keeps it to that private stream.
- FIXED 29 Nov 2026 ("Deep Check: fix round 2"): R2-1 … R2-11, and the two not-proved items the owner ruled on (the monthly letter per reader; a private contract's template kept to its stream). Tests moved into the passing set as f1287-deep-check-*. Left as it was, said to the owner: the automatic renewal still reads the whole family (it writes the deal's real term).
- Fresh eyes on the fixes found five more, all fixed before the push: a private template found by the search; a private contract's renewal and duty mails to admins it does not name; a false approval warning; the private-stream export opens; and R2-11's "no screen uses them" was WRONG — the import page's interrupted-import notice does, so the batches routes were kept, each batch its starter's alone (the owner is told; removing them would have silently killed that notice).

### Round 3 — What never reaches the other side (found 29 Nov 2026, ◐)
Found R3-1 … R3-9; fixed none yet. Tests in test/deep-check/ (r3-*, fe-r3-*), each failing on today's code. Details in BUGLOG.md, "Deep Check round 3 — found, not yet fixed".
How it was hunted: every door out to the other side — the link copy (first send and every round's refresh), the status page, the agreed Word file, the Word file a round is sent as (contract and history), the emails to their people, the notes channel and its live pings, the adviser's link.
- R3-1 Serious — the public status page counts and names our asks they were never sent (held by our reviewer, still a draft, a colleague's unadopted suggestion); with the new look public it prints the unsent wording.
- R3-2 Serious — the agreed Word file downloads from ANY live link: a status link, an adviser's link, and without the emailed code the link asks for.
- R3-3 Serious — the Word file a round is sent as carries every outside room's notes: another party's notes, and our outside adviser's notes.
- R3-4 Serious (fresh eyes) — the negotiation history sent as a Word file names the colleague who ruled on each change and carries changes held back.
- R3-5 Medium — every round after the first (the link refresh) skips the server's strip of our readings (brief, Jambo's readings, who is in the room, reminders…).
- R3-6 Medium (fresh eyes) — the server stores and serves whatever copy it is sent for a negotiation or signing link: review, desk, internal notes, risks, standards check, trail all served if a copy carries them (only the browser's allow-list stands between).
- R3-7 Medium — a code-named deal's real name in mails to the other side (signing-turn letter, duty chase; by reading: @-mention mail, signed-copy mail) while the link letter hides it. Asks: should the status page and their page hide it too?
- R3-8 Medium (fresh eyes, owner's ruling) — an adviser's link is served the whole conversation with the other side, every party's room.
- R3-9 Small (owner's ruling) — the desk's contributor is named to the other side on an adopted suggestion (each change carries its author, kept on purpose 14 Aug 2026; the desk promises only the lead's name travels).
Not proved / for the owner: typed version labels and the decider's name travel in "versions"; the change counters (chainSeq, seq) may show gaps where a change was held; a note's "done by" name; the drawn status page's Read stage hints whether we ran Jambo; the mention route mails whatever note text the browser sends (the browser offers their people only in shared notes).
Fresh eyes added R3-4, R3-6, R3-8 and the signing letter of R3-7, and confirmed R3-1, R3-3, R3-5 on their own. They called the agreed Word file download fine; R3-2's test proves otherwise. They called R3-9 by design (the 14 Aug ruling) — hence it is asked.
- OWNER'S RULINGS (29 Nov 2026, "go with your recommendations"): R3-7 a code-named deal by its code in every letter to the other side and on the public status page (their own page keeps the real name, the paper they read names it); R3-8 an adviser reads only their own notes; R3-9 an adopted suggestion travels in the adopter's name.
- FIXED 29 Nov 2026 ("Deep Check: fix round 3"): R3-1 … R3-9. Tests in the passing set as f1288-deep-check-*. Fresh eyes on the fixes found two things the fixes broke (a non-first party's own notes on links stored before; their own Word download) and four leaks still open (a single card's held draft and a revised ask on the status page; our private note in the history file; the signed copy's file name) — all fixed, tests f1288-deep-check-fe2-*. Their design question taken: only the page every party reads hides our drafts; our own screens (the Dossier's deal row, the Board) still count them. Their unproved one fixed too: Jambo's Email request is given the code name.


### Round 4 — Money rights (found 29 Nov 2026, ◐)
Found R4-1 … R4-15; fixed none yet. Tests in test/deep-check/ (r4-*, fe-r4-*), each failing on today's code. Details in BUGLOG.md, "Deep Check round 4 — found, not yet fixed".
How it was hunted: every GET route read as the Editor without money rights (clean on a plain book); then each Jambo tool driven through a scripted model, the Jambo routes that answer a press, the record's money mask key by key, the save's money restore, the mails, the exports, and every comparison of a value against a limit.
- R4-1 Serious — Jambo is handed the money blank for a reader without money: get_contract, compare_contracts and Discover's read build their text from the record (contractFullBody joins every field), and Jambo's own search finds a contract BY its amount and prints it.
- R4-2 Serious — Jambo's list takes a "worth more / less than" cut for a reader without money: the binary search the minValue rule was written to stop.
- R4-3 Serious — the brief POST (fresh or cached) answers the presser with its money section; only the GET removes it.
- R4-4 Serious — the renewal POST answers with the value signals; the model is handed the figure and its reasons, which may restate it, reach every reader unmasked.
- R4-5 Serious — the record's mask misses three copies of the amount: an amendment's new value (amendFacts), metadata.templateFields.value, metadata.sourceSpans.value.
- R4-6 Medium (owner's ruling) — a request's stated value reaches every editor of its stream, money rights or not.
- R4-7 Medium — the signing-limit refusal prints the contract's amount to a signer without money.
- R4-8 Medium — Internal review's "above a value" compares the raw number on both hosts (no conversion, no missing-rate rule, amendments unread); on a masked screen the gate always reads off.
- R4-9 Medium (fresh eyes) — approval rules are measured on the masked record in the browser: no step shown, Sign live, the server refuses.
- R4-10 Medium (owner's ruling) — "check before signing: require" holds a signer without money over a value row their screen never draws.
- R4-11 Medium — the contracts spreadsheet (server and the browser's three) heads "Value (KES)" over each deal's own-currency number, writes a salary as deal value, and gives a reader without money an empty Value column.
- R4-12 Medium (fresh eyes) — approval sentences and the rule-step history line print a foreign contract's figure as KES (the history line kept for ever).
- R4-13 Medium — the party brief adds a salary and a private stream's deals into the party's figure.
- R4-14 Small (found on the way) — when Jambo's day budget is spent, every member is told the dollars ("$x of $y spent today"); f975 says only the admin's spending pages.
- R4-15 Small (fresh eyes) — the Explorer map's card prints "Value · Non-monetary" to a reader without money on a money contract, and a salary as Value.
Not proved / for the owner: other money blanks not mapped to the value (a fee, a deposit) are not masked — SECURITY.md promises only "money-mapped" blanks; a salary shows as a dash in some cells; the phone's "Non-monetary" in English; approval rules and the signing limit measure a salary as deal value (maybe intended); Jambo's value cuts mix currencies for readers who may see money (said on purpose in the tool); the settings question names the figure with a bare currency field and checks only the stream.
Fresh eyes added R4-9, R4-12, R4-15, Discover's half of R4-1 and the empty-column half of R4-11, and found R4-8 and R4-11 on their own.
- OWNER'S RULINGS (29 Nov 2026, "go with your recommendations"): R4-6 hide a request's stated value from people without money rights (never from the asker); R4-10 keep the hold, and tell the signer someone who can see amounts must settle it, with Ask an admin.
- FIXED 29 Nov 2026 ("Deep Check: fix round 4"): R4-1 … R4-15. Tests in the passing set as f1289-deep-check-*. Found on the way and fixed: the Import review sheet (its own-currency head, a 0 for a reader without money, and a re-import that read only "Value (KES)"); Jambo's day budget also reached members through /api/ai/usage. Reversed: f2's August rule that the export keeps an empty Value column. Fresh eyes on the fixes found four more, all fixed: the brief's cache flipping between readers (a fault the fix made), Discover's shared answers, the Explorer export's salary, Jambo's minValue measured unconverted. Left as is: a person without money who drafts from a request carries no value; the old Reports page's export (no door on the computer).

### Round 5 — The server's wall on saving (found 29 Nov 2026, ◐)
Found R5-1 … R5-16; fixed none yet. Tests in test/deep-check/ (r5-*, fe-r5-*), each failing on today's code. Details in BUGLOG.md, "Deep Check round 5 — found, not yet fixed".
How it was hunted: every guard on PUT /api/contracts/:id tried with the shape it does not ask about — a new record instead of a stored one, another method word, another party, a status alone, a number as text, a list row's light copy — plus the delete route, people's own fields, preferences, sign-in and password routes, and every side route that writes a contract.
- R5-1 Serious — an editor records the OTHER SIDE's signature by an ordinary save (no link ever sent), and the server seals the contract off it.
- R5-2 Serious — status "Signed" alone (no signature) is stored past the signing limit, the sign folders and the check before signing; the record is then executed for good, with nobody's signature.
- R5-3 Serious — on a record marked Signed but not sealed, a save writes its OWN seal and frozen copy (any words) — the server is meant to be the only sealer.
- R5-4 Serious — a signature in a colleague's name: with any method word but 'session-authenticated', or by ticking their route row when it carries no member id. (Round 1 had noted the method half for round 7.)
- R5-5 Serious — a NEW contract may be stored carrying the admin's "approved" on a rule step, then signed past the rule; the approver check runs only on a contract that already exists.
- R5-6 Medium — restarting the signing (throwing away signatures given) is admin-only on the page, any editor on the server; the contract can then be deleted.
- R5-7 Medium — the list's light copy saved back wipes the uploaded file, its read text and the comments.
- R5-8 Medium (owner's ruling) — a new trail line is stored as the page wrote it: any name, any date. Asks: should the server stamp every new line with the person saving and the time?
- R5-9 Medium — anyone may make themself owner of a contract, then reopen a declined deal "as the owner". Asks: who may change a contract's owner (the owner and admins)?
- R5-10 Small — the server deletes a Declined (any unsigned) contract; the page deletes only Draft and Under Review.
- R5-11 Small — any status word is stored ("Whatever").
- R5-12 Small — the id counter can be set BACK to its start (uid 1e999 / "Infinity" read as nothing); rlUid takes huge numbers.
- R5-13 Serious (fresh eyes) — a NEW contract may be born Signed, with its maker's signature, past an open approval rule (same root as R5-5: the checks read only a stored record).
- R5-14 Serious (fresh eyes) — a value sent as text with commas ("36,000,000") reads as no number: the approval rule never matches and the signing limit sees no money, so both let a signature through.
- R5-15 Small (fresh eyes) — an editor without the hold grant rewrites a hold's who, when and why.
- R5-16 Small (fresh eyes) — guesses at the current password on "change password" are never limited.
What held: the sign-in wrong-guess limit; people's admin-only fields; a person changes only their own title and name; preferences take only known keys; a fully executed record stays frozen and undeletable; re-filing without the grant; the stream wall on every side route that writes a contract; approvals, limits and decisions on an existing contract with a real signature.
Not proved / for the owner: guesses at a two-step sign-in code when turning it off are not limited; a person may rename themself to a near look-alike of a colleague's name.
Fresh eyes added R5-13 … R5-16 and the "restart then delete" half of R5-6, and confirmed R5-1, R5-2, R5-3, R5-5, R5-6, R5-7, R5-8, R5-9 and R5-12 on their own.
- OWNER'S RULINGS (29 Nov 2026, "yes to R5-8 and R5-9"): every new trail line is stamped by the server with the person saving and the time; a contract's owner is changed only by its owner or an admin.
- FIXED 29 Nov 2026 ("Deep Check: fix round 5"): R5-1 … R5-16. Tests in the passing set as f1291-deep-check-*. Fresh eyes on the fixes found nine more (the stamped trail repeating on every save, which the first cut caused; their step ticked by naming another signer; a signature matched without its address; a stored signature rewritten; our address with a colleague's name; a step renamed and ticked in one save; an owner by the raiser's name and one's own id; a hash on a record under review; an emptied status) — all fixed, f1291-deep-check-fe2-*. Reversed: f107's August pin that a page may seal a signed-but-unsealed record once. Left as is, said to the owner: a pasted response code still enters the other side's signature (now in the paster's name, on the trail); an import of signed paper is any editor's to file, past the signing limit and approvals; the page's own prepared frozen copy is still what the server seals where it sends one (round 8). About forty older tests made a signed contract by saying so; they now plant it (`plantContract`).

### Round 6 — Before you sign (found 29 Nov 2026, ◐)
Found R6-1 … R6-9; fixed none yet. Tests in test/deep-check/ (r6-*, fe-r6-*), each failing on today's code. Details in BUGLOG.md, "Deep Check round 6 — found, not yet fixed".
How it was hunted: the page's one list (signBlockers) laid beside every server door that takes or starts a signature — the save, the signing link, their respond route, the handover — then each thing a rule reads asked "who may write this?".
- R6-1 Serious — an approval rule's yes that went stale (the amount raised) is revived by taking the step's stamp off in a save; the yes given for 36M then signs 900M.
- R6-2 Serious — a person marked "approval before signing" signs without the yes by taking their own row off the signing order first (the need is read only off the owner and the route rows).
- R6-3 Serious — the server asks our signature less than the page: it signs and SEALS over an open change in the negotiation; it seals with only our side's signature (a route naming only us); it stores a signature with nobody named to sign. Asks: is a one-sided paper (a letter, a policy) ever meant to seal?
- R6-4 Medium — the handover ("they run the signing") never asks our chosen signatory's signing limit or sign streams; the page does.
- R6-5 Serious — the check before signing and the "playbook departure" rule read the standards check stored on the contract, which any editor rewrites: an escalated departure "accepted by an admin" written by the editor, or a departure relabelled "aligned", and the next save signs.
- R6-6 Medium — a pasted response code (their signature entered by one of us) skips the check before signing that their own link would ask.
- R6-7 Serious (fresh eyes) — once the other side has signed, an editor raises the value (only the words freeze) and our signature is asked no approval rule; sealed at 900M with the finance step never asked. Probably the named yes too (not run).
- R6-8 Medium (fresh eyes) — the "foreign governing law" rule is lifted by dismissing the scan finding in a save (c.scan taken as sent) — the same root as R6-5.
- R6-9 Medium (fresh eyes) — while the agreed words are out with them, a signature of ours is refused only if its method word is 'session-authenticated'; 'typed' is stored (R1-2's one-word fault, in a third place).
Not proved / for the owner: the other side may sign over their OWN unanswered change (maybe intended); approver matched by name in a few places (taking back a yes held when tried); a signing link is issued with template-form answers not yet in the wording; the sign-streams check reads the incoming folder (small, behind the re-file grant); the value moving between two signatures (R6-7's root) may be by design for stored wording (ruled 27 Sep: "Key terms stay open between signatures").
Fresh eyes added R6-7, R6-8, R6-9 and confirmed R6-4 on their own; they checked and found holding: Viewers approve nothing, stand-ins say whom for, nobody approves their own, rule steps in order by the named approver, bulk approve re-checked by the server, the signing limit's money arithmetic, the phone's Sign reads signBlockers, every sgx_* text in both languages.
- OWNER'S RULINGS (29 Nov 2026, "with your recommendations"): R6-3 a paper signed by one side alone never seals; R6-7 the value is fixed from the first signature; and, asked during the fixes, no signing link goes out while a money contract's value is owed ("Refuse the link").
- FIXED 29 Nov 2026 ("Deep Check: fix round 6"): R6-1 … R6-9. Tests in the passing set as f1292-deep-check-*. Fresh eyes on the fixes found seven more, all fixed: re-asking a colleague undone, self-escalation, the scan's finding dropped by a new stamp, a refused ask counted settled, a marked person signing after the other side, a pasted code refused over our own draft, and a blank value made unfillable by the freeze (the owner's pick). Reversed: f580 (5) (our mark alone sealed), f408 (4) in part (the value open between signatures). Left as is, said to the owner: blank and empty-box rows stay on the page only; a claimed fresh standards check on changed words still replaces the findings.

### Round 7 — Sign links and the signing route (found 29 Nov 2026, ◐)
Found R7-1 … R7-12; fixed none yet. Tests in test/deep-check/ (r7-*, fe-r7-*), each failing on today's code. Details in BUGLOG.md, "Deep Check round 7 — found, not yet fixed".
How it was hunted: every door that mints or answers a signing link (the dialog, the resend, the phone, the turn release) tried with a link bound to nobody, a link stored before the route moved, a restart, a durable link and a purpose-less one; our own signature saved around the page; the route edited after a signature and after a handover; the signed copy filed on the page's word; the badge under each signature line.
- R7-1 Serious — a signing link bound to no signer (an address not on the route, or none: the resend and the phone send no signer) signs out of turn, lands on no step, says nothing; after the route names someone else it still signs, and with no mail server ticks the new signer's step in the old signer's name.
- R7-2 Medium — the server never asks the turn of OUR signature: ours before their first step, a second colleague before the first (the page holds both). Asks (fresh eyes): may a colleague on no step sign for our side?
- R7-3 Small — a link stored with no purpose is a review link everywhere but signs (the respond route reads the raw column) and skips the mint's sign checks. Asks: refuse unless "sign", with a dated exception for links older than purposes?
- R7-4 Medium — choosing "they run the signing" leaves a signing link already sent alive; it signs on HaTi.
- R7-5 Medium — while the words are out with them the signing route is not frozen: our signatory swapped, a signer added.
- R7-6 Serious — a signed copy whose words differ is filed by any editor sending "same": the server takes the page's comparison and text; the words of record now say 120 days, no approver, no reason.
- R7-7 Small — "signs 1st/2nd" under each line reads the list position, never the step: two in one step read 1st and 2nd (our paper, Fill in, their page).
- R7-8 Serious (fresh eyes) — a bound link follows the step's id: the person on the step replaced before anyone signed, Grace's old link signs Peter's step in her name.
- R7-9 Serious (fresh eyes) — a restart withdraws only bound links (new ids); an unbound link signs the restarted route's step, while the restart's trail line says every link sent no longer works.
- R7-10 Serious (fresh eyes) — a durable signing link is accepted; unbound, it signs two steps in one person's name.
- R7-11 Serious (fresh eyes) — after the first signature the route is moved through a row's `step` (the lock compares id, side, name, email, order, member, not step): Peter signs before our signatory, no restart.
- R7-12 Medium (fresh eyes) — the server never asks whose a filled sign spot is: any editor's save puts an image in Grace's or a colleague's spot "by" them, frozen into the record; the image may be an outside web address.
Not proved / for the owner: a review link may ask for a signing code (mail sent, nothing signable); two signers with the same name get the wrong badge; names (not the amber space) still drawn for a Viewer and on a sealed paper — read as intended.
Fresh eyes found R7-1, R7-2, R7-3, R7-4, R7-5 and R7-6 on their own too, and added R7-8 … R7-12; they checked and found holding: review, view, history and adviser links refused at signing; both sides named at mint and respond; a bound link refused out of turn and once its row is gone; a route change after a signature refused (but step); restart admin-only; the internal turn mail; sign spots never travel; the handover freezes words and value; signerNames carries no address.
Round 1's note "left for round 7" (a signature's maker asked only on 'session-authenticated') was closed by R5-4.
- OWNER'S RULINGS (29 Nov 2026, "with your recommendations"): R7-2 a colleague not on the signing order does not sign for our side; R7-3 only a signing link signs (links stored before purposes, only if bound).
- FIXED 29 Nov 2026 ("Deep Check: fix round 7"): R7-1 … R7-12. Tests in the passing set as f1293-deep-check-*. Fresh eyes on the fixes found five more, all fixed (a tracked deletion read as same, a second address taking over a link, a restart refused over filled marks, a signer's own address retiring their link, two refusals English-only). Reversed: f897's "a signing share to a stranger's email stays unbound". Left as is, said to the owner: an unreadable signed copy (PDF) still rests on the page's reading; a record born signed is not asked the turn.

### Round 8 — After signing (found 29 Nov 2026, ◐)
Found R8-1 … R8-15; fixed none yet. Tests in test/deep-check/ (r8-*, fe-r8-*), each failing on today's code. Details in BUGLOG.md, "Deep Check round 8 — found, not yet fixed".
How it was hunted: every way a record becomes sealed (their link last, our save last, the overnight catch-up, a copy filed from outside, an upload) asked "who wrote what the seal binds?"; every field of a sealed record tried in a save; the executed-copy mail and Send again read for addresses, hosts and receipts; the words of record read where HaTi reads a contract.
- R8-1 Serious — the server seals the copy the PAGE sends (sealPrep.html, its fingerprint, the first-party name, the "Signed & sealed" version), never compared with the stored words: our save carries a copy saying 180 days, Grace signs the 30-day words, the 180-day copy is sealed. (Round 5's left-over.) Asks: on a paper drawn from a template the server cannot draw the copy itself — keep the page's copy there, checked against its own fingerprint, or store the words at the first signature?
- R8-2 Serious — filing a copy signed outside HaTi keeps the page's `execution` whole: a frozen copy of any words (the Dossier then shows it as the paper), and the page's own seal string.
- R8-3 Serious — Send again (/distribute) takes the link host and the list of people from the request: Grace mailed "Your copy: https://evil.example/#share=<her live token>", our people a link to the same host, and the executed copy mailed to any address.
- R8-4 Medium — the executed-copies receipt (c.distribution) is any save's to write: a receipt saved before the last signature stops the server ever sending the copies, and says "delivered"; a later-dated one replaces the server's.
- R8-5 Medium — a sealed contract's signing steps are un-ticked and re-marked by a save (signerPlan on no frozen list; the "signature taken away" guard asks only unsigned records).
- R8-6 Medium — a sealed contract's look (company name, footer words on the executed copy) and its list of parties ("Between A, B and C") are rewritten by a save.
- R8-7 Medium — a signed copy whose words differ is the document of record, but only the overnight reading and duties read it: search, Jambo, Discover and the Dossier's paper read the agreed words. Asks: should the Dossier's paper show the signed copy's words?
- R8-8 Medium — an uploaded contract is sealed with the fingerprint the page wrote, never measured against the stored file; Verify says valid.
- R8-9 Serious (fresh eyes) — an uploaded paper that was negotiated is sealed as the original FILE: no agreed words frozen, and the executed mail attaches the original (60 days) while both signed 30. Asks: what is the sealed copy of an edited upload?
- R8-10 Serious (fresh eyes) — on a template-drawn paper the save carrying the last signature stores its own status Signed, its own hash and its own frozen copy ("THIS AGREEMENT IS VOID…"); nothing reseals it, no copies go.
- R8-11 Medium (fresh eyes) — /distribute takes each person's side from the request: Grace labelled ours gets our workspace's door and the code-named deal's real name.
- R8-12 Medium (fresh eyes) — a late seal (overnight catch-up) records the seal's day as the signing day (signedAt, execution.at), frozen for good; only the mail says both days.
- R8-13 Medium (fresh eyes) — a sealed amendment's kind (relation) is on no frozen list and no trail: relabelled a side-letter, the agreement it extended counts expired again. Asks: refuse, or allow and record?
- R8-14 Medium (fresh eyes) — Verify seal for a reader without money rights recomputes without the value and calls an untouched sealed contract tampered.
- R8-15 Small (fresh eyes) — seven after-signing refusals have no Swedish (executed freeze, one-party freeze, hold freeze, "signed by its signers", who runs the signing, delete executed, /distribute "not executed yet").
Not proved / for the owner: a typed "fill in" on a signed contract reaches Fill in's one door (pdFillGo), which asks nothing of a sealed paper itself (needs the browser to prove); a sealed amendment's amends items and valueSetHere not frozen (moves the parent's "as amended" reading); c.signatory not frozen (printed where no signatures are kept); their signature arriving while on hold waits for a page to open; the executed and progress mails are English only (said on purpose in the code); the Word file of a signed contract not read.
Fresh eyes added R8-9 … R8-15 and found holding: the executed freeze over wording, value, name, party, dates, changes, rounds, versions, fills, marks, signed copy, pay; the half-signed freeze; no delete of a signed contract; both sides needed to seal; never resealed; held records skipped overnight; staff mail carries no token; their page gets only the day executed; Verify agrees for server-sealed copies with money rights.
- OWNER'S RULINGS (29 Nov 2026, "go with your recommendations"): R8-1 the page's drawing stays only for template papers, re-checked by the server; R8-7 the signed copy's words are the paper and what HaTi reads; R8-9 a negotiated upload seals its agreed words; R8-13 a signed paper's kind and parent are refused once set.
- FIXED 29 Nov 2026 ("Deep Check: fix round 8"): R8-1 … R8-15. Tests in the passing set as f1294-deep-check-*. Fresh eyes on the fixes found six, all fixed (the look and the signer's clock dropped by the server's drawing; a negotiated upload still sealed as its file on the page's real path; the one search's passages; an upload kept on the record; a relabel in two saves; the password-reset link's address from the request). Fixed on the way: f133, red on main since round 6. Left as is, said to the owner: template papers' sealed words are the page's drawing.

### Round 9 — The Send screen (found 29 Nov 2026, ◐)
Found R9-1 … R9-16; fixed none yet. Tests in test/ as f1299-deep-check-r9-* and f1299-deep-check-fe-r9-*, each failing on today's code. Details in BUGLOG.md, "Deep Check round 9 — found, not yet fixed".
THE PROMISES: "sent" is said only when the provider took the mail (queued or refused moves nothing on); every send and reminder leaves a History line the server writes; a signing link held for its turn is never delivered early; a reminder is a send (same checks, never for a deal that is over, never naming what stayed home); our paper's first send goes out clean, and a send that fails moves nothing; the server is the wall (addresses, kinds, a real contract); a code-named deal is named by its code to outsiders; the phone does what the desktop does.
How it was hunted: every door that mails the other side (first send, extra people, the round on the standing link, Resend, Send it again, the overnight reminder, the chase, the hand-over letters, the phone) tried with the provider refusing, no provider, no address, an expired link, a held signing link, a deal that is over, a code-named deal.
- R9-1 Medium — the server writes its History line only if no "Shared" line is under two minutes old: a second send (another person, the phone) leaves none; a desktop send gets two.
- R9-2 Serious — a round is sent onto a standing link that has run out: mailed "open the same link", stamped sent; the link answers "expired".
- R9-3 Medium — a signing link held for its turn is mailed early by the Shares row's Resend and by the overnight reminder.
- R9-4 Medium — the overnight reminder stamps "reminded" whatever the provider did; a refused one is never tried again.
- R9-5 Medium — Resend from the Shares row mails them and writes no History line.
- R9-6 Small — a Word-file send with no address is accepted and "sent" to nobody.
- R9-7 Small — the route's History line calls a status page link or an adviser link a "Negotiation link".
- R9-8 Serious — the Send screen's extra people are written "Sent to …" and counted sent whatever happened (outbox, refused, a Word send with no file).
- R9-9 Medium — the first send folds our changes into a clean copy and saves it before asking the route; a refused send leaves them folded with "folded … before it was sent" in History.
- R9-10 Medium — a link whose email never went (outbox, refused, held) reads "Sent" in the Shares list, the waiting card ("Sent to Grace … · Not opened yet · Remind") and the journey strip. (Fresh eyes: a copy-link or WhatsApp link is the sender's own hand-over, so "sent" stands there.)
- R9-11 Medium — a send from the phone never hands the turn over or keeps the version "as it went out".
- R9-12 Serious (fresh eyes) — a reminder names "answers waiting on you" from every pending change of ours on the record: held by review, only suggested, never sent — their clause names leave the building.
- R9-13 Serious (fresh eyes) — on a code-named deal where they run the signing, the hand-over letters (agreed file, chase for the signed copy, differences sent back) carry the real name.
- R9-14 Medium (fresh eyes) — Resend mails "waiting for you" on a deal that is declined, archived or signed (the overnight reminder skips those).
- R9-15 Medium (fresh eyes) — the duty chase is stamped "Chased" and written in History by the page before the route is asked and whatever the mail did; the next one says "Second reminder … we wrote to you on" a letter that never left; "firmer" is taken from the request.
- R9-16 Medium (fresh eyes) — a send naming no contract, or an id not on the server, is mailed to any address under our name with no checks and no record.
Not proved / for the owner: an agreed file handed over by email still locks the words when the provider refused it (History says not delivered — may be intended); the overnight reminder may mail an old unopened link after a newer one went to the same address; a Word file's name is the page's; the "sent" count for the activation log is taken before delivery (internal count only).
- FIXED 29 Nov 2026 ("Deep Check: fix round 9", auto pilot, owner asleep): R9-1 … R9-14, R9-16; R9-15 in part. Tests in the passing set as f1299-deep-check-*. Fresh eyes on the fixes found four, all fixed: the chase's "letter left" stamp wiped or faked by a save (now the route's alone), the page still deciding "firmer" on its own (one reading, obChaseFirm), a signing link's send still written twice (route issue and the page's summary; a stranded copy), and Resend looking pressable on a deal that is over.
- Deep Check: decided by Claude's recommendation, for the owner to check:
  · R9-16 — a send must name a contract this server holds (refused otherwise). Other option: allow it for links with no contract. Undo: remove the two lines after `const shareId` in POST /api/shares.
  · R9-10 — two new link states on the Shares list, "Not sent" and "Held for their turn", where the mail never left or a signing link waits its turn; a copy-link or WhatsApp link stays "Sent". Other option: keep "Sent" and only add a note. Undo: shareNotSentState returns null.
  · R9-4 — a reminder waiting in the outbox (no mail provider) counts as reminded, so it is not re-queued nightly. Other option: only a provider's yes counts. Undo: drop `|| r.provider === 'outbox'` in runShareNudges.
  · R9-15 — the firmer chase letter needs a first letter this server saw leave; duties chased before today have no such stamp, so their next chase is the first letter again. Other option: treat an old "Chased" as a letter that left. Undo: obChaseFirm and the chase route read `chasedAt` too.
  · R9-14 — Resend refused on a signed, declined, archived or held deal (as the overnight reminder already was). Undo: remove srvNudgeRefusal from the resend route.
- R9-15 (page half), DECIDED 30 Nov 2026 (owner: "use your recommendations for questions", relayed by the Deep Check manager): a duty is marked "Chased" only when the chase email really leaves; a refused, queued or address-less chase leaves it unchased and says so to the person and in History. Replaces 29 Aug 2026's "the record whatever the mail does" (f255 (4) re-pointed; f1301).
  · Deep Check: decided by Claude's recommendation, for the owner to check — the other option was the 29 Aug rule (record the chase whatever the email does); undo: revert this pull request.
Left as is, said to the owner: the "awaiting" counts on the Contracts list and Home leave out links that never went (unsent, held) — read as right, not decided by anyone; CLAUDE.md is past its 97 KB stop, so the round's lines went to MAP-HISTORY and MAP-TESTS only.


### Round 10 — Guest links and codes (found 30 Nov 2026, ◐)
Found R10-1 … R10-8. Tests in test/ as f1302-deep-check-r10-*, each failing on today's code. Details in BUGLOG.md, "Deep Check round 10 — found, not yet fixed".
THE PROMISES: where the link code is on, a named guest's link does nothing — no reading, no writing, no file, no note, no answer — for anybody who has not proved the guest's inbox; one code, one proof, two gates (open, sign): proved once, not asked again to sign; a read-only, status or adviser link does only what its kind allows; each guest has their own link and code, and nothing made for one person is handed to another; staff mail carries only the plain app link, and the other side's mail their own link, which their page opens; a refusal says why and what to do, in both languages.
How it was hunted: every public route a link's token opens (the contract, notes, Done, likes, read, live, duties, answers, the form, the reading copy, the agreed file, the code routes, the status page) tried with the code on and no proof; every mail that carries a link read for whose link it carries and whether their page can open it; the sign path walked with a proof already in hand.
- R10-1 Serious — the note routes ask no code: a forwarded holder, refused the contract, posts a note in the guest's name, marks a note Done, and is handed every note in the room.
- R10-2 Serious — the answer route asks the code only to sign: a forwarded holder declines, accepts or answers every change in the guest's name.
- R10-3 Serious — "make a reading copy" asks no code: a forwarded holder mints a view link with no address, which asks no code, and opens the contract on it.
- R10-4 Medium — the fill-in form route asks no code: a forwarded holder fills the guest's form and is handed every value they typed.
- R10-5 Serious — a note mailed to the other side (mention) and the duty chase carry the NEWEST standing link on the contract, whoever it was made for: Grace is mailed Peter's link (with the code on it never opens for her; with it off she reads and writes as Peter; it may be an adviser's or another party's).
- R10-6 Medium — the executed-copy mail's "Your copy of the signed contract" link is `#share=<token>`, without the `t:` mark their page reads a server link by: it opens on nothing.
- R10-7 Medium — a guest who proved the code to open is mailed a second code to sign; asking for it clears the proof they opened with, so after signing the page asks for a code again.
- R10-8 Small — three of the code's refusals ("check it is you" on opening and on answering; only a negotiation link mints a reading copy) have no Swedish.
- R10-9 Small (fresh eyes) — four more of the code's answers had no Swedish (wrong code with tries left, the last try, too many tries, no address to send a code to), and the code screen printed the server's answers without srvMsg.
Fresh eyes found R10-1 … R10-5 again on their own (the chase too) and added R10-9; they found holding: the status page, the dead-before-who order, the constant-time ticket, staff mail with no token. Not proved / for the owner: anyone holding a link can ask for a fresh code, which shuts the guest's earlier proof out (written as intended, 4 Oct 2026); an expired link's "ask for a new link" needs no code (it is dead; it mails the sender only).
- FIXED 30 Nov 2026 ("Deep Check: fix round 10", auto pilot): R10-1 … R10-9. Tests in the passing set as f1302-deep-check-*. Re-pointed: f72 (the executed copy's link is #share=t:), f452 (7) (the page notes a link that asked a code).
- Fresh eyes on the fixes found three, all fixed: a 403 at signing answered by mailing a fresh code; a stale proof on a write with no way forward (the code screen now comes up); a mention carrying a read-only copy over the link they can answer through.
- Deep Check: decided by Claude's recommendation, for the owner to check:
  · R10-2 — where the link code is on, every answer on a guest's link (decline, accept, changes, decisions, ready), not only a signature, needs the code. Other option: keep "recorded, not required" for answers and only label them unverified. Undo: remove the `refuseIfCodeOwed` line from POST /api/shares/:token/respond.
  · R10-1 — an adviser's link that asks a code asks it for its notes too (it already asked it to open). Other option: let advisers' notes through uncoded. Undo: none needed short of removing the note routes' line.
  · R10-7 — a guest who proved the code to open signs with that proof (no second code); where the server no longer knows it, a fresh code is asked as before. Other option: always a fresh code to sign (stricter, but clears the opening proof). Undo: drop the `held` branch in portalSubmit's sign path.


### Round 11 — The other side's page (found 30 Nov 2026, ☑ fixed 30 Nov 2026)
Found R11-1 … R11-5. Tests in test/ as f1305-deep-check-r11-*, each failing on today's code. Details in BUGLOG.md, "Deep Check round 11 — found, not yet fixed".
THE PROMISES: their page shows them only what every party may see (the overlap) and their own room — never our desk (held, suggested, unsent), never an adviser's notes, never another party's room, never another link's key; each side answers only for itself, as a company (the link's party, never the body's); a read-only link (view, history, status) writes nothing, not even "read" or "typing"; their writes (answers, notes, Done, likes, duty ticks) are walled on the server whatever the page does; a refusal says why and where to go, in both languages.
How it was hunted: every public route their page calls (the contract, notes, Done, likes, read, live, beats, duties, answers, the form, the reading copy, the agreed file) tried from the wrong room — the other side on an adviser's note, an adviser on theirs, one party on another's, a reading copy on the guest's — and Who does what read against what the link was actually sent; the refusals read in Svenska.
- R11-1 Serious — "Done" from a link marks any note on the contract by its number (an adviser's, another party's) and hands back the stored row: its words and the link token of whoever wrote it.
- R11-2 Medium — their Who does what reads "Wording open" off a change we never sent, and refuses their Agree over it.
- R11-3 Medium — with two outside parties, one party's duty answer shows as the other's and is wiped by it.
- R11-4 Small — a reading copy stamps "Read" on our notes and shows to our side as typing.
- R11-5 Small — Who does what's refusals have no Swedish.
Fresh eyes: no separate helper agent could be started in this session (no such tool here); a second pass by the same worker, reading the routes in a different order (by what each returns rather than what it checks), found R11-4's typing half and nothing else. This is said plainly: the round had no independent second reader.
Not proved / for the owner: while a contract is on hold, their answers (changes, decisions, accept) are still taken by the link and wait unfiled until the hold is lifted — read as intended (a hold freezes our record, not their right to answer), not decided by anyone; a note's author is the name typed on their page (the page asks it, so one link can be used by several people on their side), by design.
- FIXED 30 Nov 2026 ("Deep Check: fix round 11", auto pilot): R11-1 … R11-5. Tests in the passing set as f1305-deep-check-r11-*. On the way: f904 red since round 10 (three server sentences with an escaped apostrophe), fixed.
- Fresh eyes on the fixes (the same worker, no separate helper available): checked the Done answer's new shape against every page that reads it (they read only the room list), the team-room ping after the shape change (liveRoomOfRow now reads `partyId` too — fixed in the same change), a link with no parties on the record (one empty room, unchanged), our own Done and duty answers (unchanged).
- Deep Check: decided by Claude's recommendation, for the owner to check:
  · R11-3 — each outside party's duty answer is its own; our page keeps drawing the counterparty of record's answer, another party's is on the record and in History under its name. Other option: a column per party on our page (new — needs the owner). Undo: srvDutyViewOf returns theirs 'theirs' for every link.
  · R11-2 — "argued" on their page means a change their own link was sent, or one from their side. Other option: every pending change (leaks our desk). Undo: the `sent` line in dutyOpenNums.
- Fresh eyes (separate reviewer, 30 Nov 2026): a second helper that did not do steps 1–5, given the promises and the code but not the findings, hunted their page, every share route and /deal on its own, then read the round's log. Nothing above was a false alarm; three new findings, each proved by a test failing on origin/main, each FIXED in the same change (auto pilot):
  · R11-6 Serious — their answer chose its own contract, link and time. /respond stored the page's body as sent; our browser files an answer on getContract(response.id) and names its party by response.token, and a signature, acceptance or decline is dated by response.at. So a negotiation link to one contract could decline, accept or answer the changes of ANOTHER contract in the workspace (change numbers repeat between contracts), answer as another party, and date its own signature. Fixed at the root: /respond stamps id, token and time from the link row and the server's clock; GET /api/shares/pending re-reads id and token off the link row (so answers already waiting are safe too); the poller hands applyResponse the listed link. (f1306-deep-check-fe-r11-the-answer-is-the-links)
  · R11-7 Small — their page's other refusals had no Swedish: the answer route (a review link cannot sign, nobody named to sign yet, superseded, signing link issued, handed over, executed, on hold, not your turn, answer the open points first, step already done, the signature image), the read-only links (view, history, status, adviser), notes and likes, the form, a withdrawn or expired link. Fixed: srvMsg lines in both books; seven sentences the server wrote in pieces are now one literal each (same words), so the lookup matches them. (f1306-deep-check-fe-r11-their-refusals-svenska)
  · R11-8 Small — their page said its own read-only reasons in English only (the wall over Redlines, the reason where the verbs would be, the negotiation's foot, "sent for signature" toast, the old notes box): through the book now, both languages. (same test)
  · Deep Check: decided by Claude's recommendation, for the owner to check: (1) the time on their answer and signature is when the server took it (seconds after their press), not their page's clock — other option: keep the page's time beside it as "their device said"; undo: drop `r.at = now()` in /respond. (2) An answer that was already waiting before this fix keeps the time it was stored with (only its contract and link are re-read) — other option: re-date it from the row's own time; undo: none needed.
  · Not proved (noted, not fixed): an open live stream from a link keeps hearing "something moved" pings (never words) after the link is withdrawn, until the page reconnects; a reading copy made from a second party's link may hear the first party's room's pings (never words). Neither shows any words or names.

### Round 12 — Filing a change (found 30 Nov 2026, ☑ fixed 30 Nov 2026)
Found R12-1 … R12-4. Tests in test/ as f1307-deep-check-r12-*, each failing on today's code. Details in BUGLOG.md, "Deep Check round 12 — found, not yet fixed".
THE PROMISES: every change is filed through ONE funnel (negoFileChange), whatever door it came in by (the editor, Copilot, the Playbook, Fill in, their link), and the funnel's guards hold for all of them; nothing is filed or decided once anybody has signed — in the browser AND on the server; a filing that changes nothing files nothing, an insertion with no wording files nothing, the other side never renames our clauses; ONE PROPOSAL ON THE TABLE — a counter measured against the standing text takes the table and the ask it set aside becomes history, a counter written on their wording parks it and the pair is decided together, refusing ours puts theirs back exactly as it stood; an unsent draft withdraws nothing from anyone — discarding it leaves the table as the other side knows it; what is on our table is what the other side is shown, and nothing unsent tells of itself; a refusal says the real reason for THIS attempt, in both languages.
How it was hunted: every door that writes c.changes was traced to the funnel (only the funnel pushes; only negoResolve and the bundle walk move a status); the supersede and park paths were driven with Discard, refusal and reopen on each; the copy of the link was built with a rival held back; the server's PUT was sent a change after one signature; the remembered refusal was read across two contracts.
- R12-1 Serious — Discard of an unsent draft leaves what it superseded off the table for good (their ask, or our own sent ask of an earlier round): unanswerable, uncounted.
- R12-2 Medium — between signatures the server takes a new change, or a moved decision, sent by hand; the funnel refuses both.
- R12-3 Medium — the remembered refusal is never cleared: a leftover reason from another contract is written into a contract's permanent history and toasted.
- R12-4 Medium — while our rival stays behind (held, in review, a suggestion), their own ask drops off the copy they are served, as if answered.
Fresh eyes: no helper could be started inside this run; a second pass by the same worker, reading the funnel's callers in reverse (from what each one reads back after the funnel answers null), found R12-3's toast half and nothing else. A separate fresh-eyes reviewer follows after the merge.
Not proved / left for round 13 (the desk): with the desk rule on, a contributor's suggestion on a clause carrying their ask supersedes it in the browser, and the server reads that as the contributor answering the other side (theirAnswersTouched) and refuses the save — not driven here. A counter arriving from their link that is measured on a pending formatting-only or heading-only ask of ours is read as written on top of it (stacksOn compares words only) — harmless by reading, not driven.
- FIXED 30 Nov 2026 ("Deep Check: fix round 12", auto pilot): R12-1 … R12-4. Tests in the passing set as f1307-deep-check-r12-*. The server half of R12-4 (srvLinkStrip puts back an ask whose superseder the server itself takes out) has no test of its own — the browser builds the copy, and the server's set only differs on a hand-sent request.
- Fresh eyes on the fixes (the same worker; a separate reviewer follows after the merge): checked a whole Discard against an ask answered by an ACCEPTED counter (superseded too, but an accepted change is never discarded — untouched); a revision Discard (revisions never supersede — untouched); the server freeze against every Deep Check server test of rounds 5–11 (green); the remembered reason read by the inbound toast (now the batch's own).
- Deep Check: decided by Claude's recommendation, for the owner to check:
  · R12-2 — between signatures a save may not add a change nor move one's wording or decision; a change no longer listed is not asked about. Other option: freeze the whole list as on the executed record. Undo: drop the `srvChangesMovedSince` line from the first-signature freeze.
  · R12-1 — what a discarded draft set aside comes back as pending. Other option: leave it history and say so. Undo: remove the loop in negoRetractDraft.
- Fresh eyes (separate reviewer, 30 Nov 2026): reviewed without the round's findings; all four stand (none a false alarm) and none overlap what it found. NEW, each proved red on main and FIXED (tests f1308-deep-check-fe-r12-*):
  · R12-5 Medium — between signatures their negotiation link still took wording and decisions, said "ok", and our browser dropped them in silence: the link refuses them now (both languages).
  · R12-6 Medium — a refused answer applied by the background poller drew a red box on whatever page was open, every poll beat: quiet from the poller, said by hand.
  · R12-7 Small — a no-op filing and an empty new clause gave no reason, so their link's wording that already stood was recorded as "could NOT be matched to a clause": the funnel says why.
  · R12-8 Small — the reason written into the history was in the applying reader's language: the history keeps English, the reader is told in theirs.
  · On the way: f13 (attention list) red on main since round 11's server-stamped time; the test now uses the server's time.
  · Deep Check: decided by Claude's recommendation, for the owner to check: R12-5 — after the first signature the link refuses new wording, decisions and a returned redline, but still takes a signature, an acceptance, a decline and a withdrawal (none moves the wording). Other option: refuse every answer but a signature. Undo: remove the "ONCE ANYBODY HAS SIGNED" block in POST /api/shares/:token/respond.
  · Not proved (noted, not fixed): the desk rule's refusal in the funnel leaves no remembered reason and ignores `quiet`, so a batch (Prepare redlines) on a desk-blocked contract may say it once per proposal — not driven here; left for round 13 (the desk).

### Round 13 — The desk, seats and locks (found 30 Nov 2026, ☑ fixed 30 Nov 2026)
Found R13-1 … R13-6. Tests in test/ as f1309-deep-check-r13-*, each failing on today's code. Details in BUGLOG.md, "Deep Check round 13 — found, not yet fixed".
THE PROMISES: with the desk rule on (off by default), a negotiation is worked by the people on its desk — the lead, contributors, and a colleague named to review (an open review is a seat, narrow: the changes handed to them); anybody else only reads it, on the page and on the server; only the lead reaches the other side (sends, answers their changes); a contributor's redline is a suggestion that stays in our draft, touches nothing else, and travels only once the lead adopts it; nobody rules on their own suggestion; only the lead or an admin moves who is on the desk; a refusal says why once, where the reader looks, and "quiet" means quiet; one clause, one pair of hands — a lock is the desk's, asking takes nothing, only the holder hands it on, and only to somebody who asked; Follow me is asked before it is followed, carries a clause id and nothing else, and stores nothing; who is in the room is written only by its own route, never moves the record's version, never names an address or a seat, and is never fetched by reading.
How it was hunted: the funnel's desk guard and the stamp traced against every guard beside it (R12's lead b); a contributor's filing driven on a clause carrying their ask, both as a rival and written on top, then saved to the server (R12's lead a); every server difference the PUT asks about the desk (roster, seats, suggestions, discards, review seats) tried by each seat with a hand-made save; the lock and presence routes tried by a desk reader; the batch doors that file through the funnel read for whether they pass "quiet" on.
- R13-1 Serious — a contributor's suggestion on a clause carrying their ask sets the ask aside; the server reads it as the contributor answering them and refuses the whole save.
- R13-2 Medium — the desk refusal ignores "quiet" and remembers no reason, and Prepare redlines drops the "quiet" it is handed: one red box per proposal.
- R13-3 Medium — the named reviewer may correct the change they were handed on the page; the server refuses it as a reader's.
- R13-4 Small — a desk reader takes a clause lock by a direct request, and the lead's filing on that clause is then turned away.
- R13-5 Medium — a reader's save may close the desk (the closed mark is not part of the roster the server guards), and the wall then stands down.
- R13-6 Medium — a contributor's NEW change arriving with no suggestion stamp, or already marked adopted, passes the server and travels as the lead's own.
Fresh eyes: no helper could be started inside this run; a second pass by the same worker, reading the server's desk guards against every field the browser's desk reads (closedAt, the review seat, a new change's stamp), found R13-5 and R13-6. A separate fresh-eyes reviewer follows after the merge.
Not proved / left for later: a single filing door (Jambo's Apply on one clause, the clause editor, the one-press counter) answers a refusal by the frozen or desk guard with the guard's red box and then its own "nothing changed" — a desk reader cannot reach these doors from the page, and the frozen case belongs to round 14 (redlines and the clause editor). The page lets an open-review seat file a NEW change (stamped as a suggestion); the server keeps the seat to the changes handed over (R13-3's narrow reading), so such a new change is refused — not driven. A contributor may revise the lead's own unsent draft on the same clause in the same round (the funnel folds it as a revision, marked "revised by"), with no suggestion stamp — written as intended by the fold, not driven.
- FIXED 30 Nov 2026 ("Deep Check: fix round 13", auto pilot): R13-1 … R13-6. Tests in the passing set as f1309-deep-check-r13-*. Re-pointed: f168 (a contributor's change arrives stamped), f453 (1) (the stamp's questions live in deskFilingIsSuggestion), f1273 (2) (Check against hushes each refusal).
- Fresh eyes on the fixes (the same worker; a separate reviewer follows after the merge): the moved "one proposal on the table" block driven again through f207, f208, f733, f734, f314, f1307 (all green); the batch doors read for whether `quiet` would have cost a filing's history line (it would — hence `refusalQuiet`); the lock route's hand-over read for a reviewer seat (kept open).
- Deep Check: decided by Claude's recommendation, for the owner to check:
  · R13-1 — a suggestion sets nothing aside (neither their ask nor our own sent ask) until the lead adopts it; adoption does what the lead's own filing would. Other option: let the server accept a contributor setting their ask aside. Undo: call negoTakeTable unconditionally in negoFileChange and drop it from deskAdoptSuggestion.
  · R13-3 — the reviewer's seat on the server is narrow: only the changes in their review. Other option: a reviewer files anything a contributor could. Undo: remove the `handed` exception in the PUT's reader branch.
  · R13-2 — a new `refusalQuiet` hushes only a refusal's box; `quiet` keeps its meaning. Other option: pass `quiet` and lose each filing's history line. Undo: drop `refusalQuiet` from the batch doors.
- Fresh eyes (separate reviewer, 30 Nov 2026): read the desk, the lock and /here routes, presence.js and the phone's desk lines without the round's findings; none of R13-1 … R13-6 repeated. Three new, each proved by test/f1310-desk-fresh-eyes (red on main 563207f75) and FIXED in the same change:
  · R13-FE1 Medium — the server guarded the desk's ids only, so a reader's save could rename the lead or write `desk.announce`, the one desk sentence that travels: the lead's next send carried "<anything> is now handling this agreement on our side" to the other side. Fixed: the lead's name and address, who started the desk and `announce` are part of `deskRosterStamp` (lead or admin only); Ask to join and Put away stay open to a reader.
  · R13-FE2 Small — the phone's reader band said "Ask to be added and you can redline it here"; the phone files no negotiation changes. Fixed in both books: "…then redline it on a computer".
  · R13-FE3 Small — /lock took any string of any length as a clause id and wrote it onto the record (/here already clamps its spot). Fixed: a clause id's shape, 80 at most, else 400.
- Deep Check: decided by Claude's recommendation, for the owner to check (fresh eyes, round 13):
  · R13-FE1 — the lead's name and address, who started the desk and the travelling sentence are guarded with the roster. Other option: guard only `announce`. Undo: take those fields back out of `deskRosterStamp`.
  · R13-FE3 — a lock's clause id is letters, digits, `_ . : -`, at most 80. Other option: /here's narrower shape (no `.` or `:`, 64). Undo: remove the shape check at the top of POST /api/contracts/:id/lock.
- Deep Check: waiting for the owner's decision (fresh eyes, round 13):
  · Should a shared note to the other side be the lead's alone when the desk rule is on? Today any editor's shared note reaches them.
  · Should the desk's Reading band stand down while the desk rule is off (a non-member may redline then)? f166 pins it as drawn.
  · Not proved, left alone: the beat sends the open redline card's id on every beat, not only while somebody follows (a change id of the same contract, read by colleagues who can open it anyway); the desk's Reading band (desktop and phone) draws while the desk rule is OFF, when a non-member may in fact redline — f166 pins that band with the rule off, so changing it reverses a tested choice and waits for the owner; a shared note from a contributor or reader reaches the other side (POST /api/contracts/:id/messages asks no desk seat) — whether "only the lead reaches the other side" covers notes is the owner's ruling.

### Round 14 — Redlines and the clause editor (found 30 Nov 2026, ☑ fixed 30 Nov 2026)
Found R14-1 … R14-4. Tests in test/ as f1311-deep-check-r14-*, each failing on today's code. Details in BUGLOG.md, "Deep Check round 14 — found, not yet fixed".
THE PROMISES: every door that writes wording (the clause editor, the inline pencil, the engine's File change, Jambo's Apply on one clause, the one-press counter, the Playbook's rows, Add a clause) files through the ONE funnel and inherits all its guards; the changes column shows each change once, in paper order, read RAW, its row carrying all its verbs — theirs Accept · Reject · Counter, ours Edit · Send · Review · Ladder · Discard last; answering the other side is the lead's act, and every place that offers Accept, Reject or Counter (the row, the notes beside the paper, the editor) offers it only to who may answer; a counter written on their wording parks it and the pair is decided together; the ladder reads the record and never initialises; the editor files only through the funnel, asks before leaving unfiled work, refuses a colleague's held clause first, and on their seat carries no Copilot and no locks; with the desk on, a contributor's wording is a suggestion that touches nothing else until the lead adopts it, and an open review lets the named reviewer correct only the changes handed to them — the page offers what the server takes; a refusal says the real reason once, where the reader pressed, and "nothing changed" is said only when nothing changed; nothing is filed or decided once anybody has signed.
How it was hunted: round 13's three leads driven first (a single filing turned away by the freeze; a named reviewer filing a new change; a contributor filing on the lead's own draft); then every caller of the funnel read for what it says when the funnel answers null; every place that offers Accept · Reject · Counter on their asks read against negoMayAnswer (the row, the notes beside the paper, the clause editor's own row buttons); the ladder's readers read for an initialising call.
- R14-1 Medium — a single filing the freeze, the desk or the front-matter guard turns away draws the real red box, and then the door that pressed adds "Nothing changed — no fingerprint was filed" (the clause editor, its page line too, the inline pencil, the one-press counter, the engine's File change), "That wording matches the clause already" (Jambo's Apply on one clause), or a second red "not filed" (Add from the library, the Playbook review window).
- R14-2 Medium — with the desk rule on, the page lets a named reviewer who is not on the desk file a brand-new change on any clause (stamped as a suggestion); the server refuses the whole save as a reader's, so the work is lost on the next load.
- R14-3 Medium — with the desk rule on, a contributor who edits a clause carrying the lead's own unsent draft rewrites that draft in place ("revised by", no suggestion stamp); the lead's next send carries the contributor's words as the lead's own, never adopted. The server takes the save.
- R14-4 Small — the notes beside the redlined paper offer "Reject · hold yours" (and "Counter at …" where a figure is read) on the other side's asks to any editor; with the desk rule on, a desk reader and a contributor see them too — Reject presses a row button that is not drawn for them, and a desk reader's Counter is refused.
Fresh eyes: no helper could be started inside this run; a second pass by the same worker, reading each door's null branch against what the funnel already said, found R14-1's library and Playbook-window halves and R14-4. A separate fresh-eyes reviewer follows after the merge.
Not proved / left for later: a lead who files on a clause where only a contributor's suggestion stands folds into that suggestion (it stays stamped as the contributor's and waits for adoption) — written as the fold intends, not driven.
- FIXED 30 Nov 2026 ("Deep Check: fix round 14", auto pilot): R14-1 … R14-4. Tests in the passing set as f1311-deep-check-r14-*.
  · R14-1: the funnel now remembers WHICH reason it refused for and whether it drew the box itself (`negoLastRefusalKey`, `negoRefusalSpoke`); every single filing door says the outcome through ONE reading, `negoRefusalSay(fallback, {bag, kind, toast})` — the real reason once, the door's own "nothing changed" only where nothing was refused (the clause editor and its page line, Add a clause in the editor, File change and its bar, the inline pencil, Jambo's Apply on one clause, the one-press counter, Add from the library, the Playbook review window). On the way: the front-matter refusal now keeps `refusalQuiet` too.
  · R14-2 and R14-3: the fold belongs to the seat (`deskFoldOf`, asked by the funnel): the lead revises their own draft; a contributor revises only their own open suggestion or a change handed to them for review, and otherwise files a suggestion of its own beside it (a colleague's proposed new clause is refused with `dk_sg_not_yours`); a colleague whose only seat is an open review corrects only what was handed (`dk_review_seat_only`), and the clause editor's door says so before it opens (`deskReviewSeatRefusal`). The server refuses a contributor's save that moves the wording of a change of ours that is not their own open suggestion nor handed to them.
  · R14-4: the notes beside the redlined paper offer Counter and Reject only where `negoMayAnswer(c)`; their reason stays for everyone.
- Fresh eyes on the fixes (the same worker; a separate reviewer follows after the merge): re-ran the desk, review, funnel, column, ladder, editor and notes tests (f13, f37, f154–f196, f207–f279, f313, f314, f410–f491, f503, f570–f759, f929, f1027–f1037, f1117–f1172, f1243, f1273, f1307–f1310: green); read the server's new check against every other writer of a change's fingerprint (only filing re-issues one); checked their page (side counterparty) and the rule-off path keep the old fold.
- Deep Check: decided by Claude's recommendation, for the owner to check:
  · R14-3 — a contributor's wording on a clause carrying the lead's (or a colleague's) unsent draft is filed as their own suggestion beside it; the lead's adoption then takes the table as usual. A colleague's proposed NEW clause cannot be rewritten by a contributor (refused with the reason). Other option: refuse the contributor on any clause that carries somebody else's draft. Undo: in negoFileChange use `slot[0]` instead of deskFoldOf, and remove the server's "rewrites nobody else's wording" block.
  · R14-2 — the reviewer's seat is narrow on the page too: only the clauses whose changes were handed to them. Other option: widen the server to take a reviewer's new change as a suggestion. Undo: remove the `refuse` branch for the review seat in deskFoldOf and the deskReviewSeatRefusal check in clauseEditorRefusal.
  · R14-4 — "Counter at …" and "Reject" beside the paper are offered only to who may answer the other side (with the desk rule on, the lead or an admin); a contributor still redlines that clause in the editor, which files a suggestion. Other option: keep Counter for a contributor (it files a suggestion). Undo: drop `mayAnswer &&` / `mayAnswer ?` in pd2RedNotes.
- Fresh eyes (separate reviewer, 30 Nov 2026): hunted the editor's leave and save doors (every caller of rlCloseClauseEditor), the ladder's readers and presses, the phone, their page, and every verb that decides after a signature, without reading the findings above. R14-1 … R14-4 were not challenged (not re-driven). Three new, each red on origin/main 92df870, fixed under the standing auto pilot, tests f1311-deep-check-r14-5/6/7:
  · R14-5 Medium — on the editor's Risks tab the walk's own presses (‹ Previous, Skip, the foot's walk arrows, ‹ Back, and "Which clause is this about?" choosing another clause) closed and reopened the editor through js/risks.js without the leave question, throwing typed wording away. FIXED: one `_rkLeaveThen` asks `ceLeaveGuard` first and only a yes moves the walk (`riskWalkPress`, `riskWherePick`).
  · R14-6 Small — the editor as the Dossier's tab drew "They asked" with Accept · Reject (and the ladder card its "Accept their …") to anyone who may open the editor, a desk contributor too: Accept closed the editor and did nothing, Reject sent them to a row button not drawn for them. FIXED: drawn and pressed only where `negoMayAnswer` says yes (`ceMayAnswer`); what they asked still shows.
  · R14-7 Small — "Put it back" on a let-go ask was taken after a signature by the page (`negoUnwithdraw` asked no freeze) and by the server (`srvChangesMovedSince` read only hash and status), reopening a dispute on signed words. FIXED: refused on `negoWordingFrozen` with the reason, and the server refuses a save that un-withdraws an ask.
  · Not proved: in the tabbed editor the Accept press looks for the row's own button under `.redline-page`; whether the Redlines face is still in the page while the Editor tab is open was not measured (browser only) — if it is not, Accept closes the editor and does nothing for the lead too. Left for a browser check.
- Deep Check: decided by Claude's recommendation, for the owner to check (fresh eyes):
  · R14-7 — only putting an ask BACK is refused after a signature; letting a refused ask go stays open, as round 12's fresh eyes ruled for their link. Other option: refuse withdrawing too. Undo: remove the `negoWordingFrozen` block in negoUnwithdraw and the "let-go ask put back" loop in srvChangesMovedSince.
  · R14-6 — the editor shows what they asked to every seat; only the buttons follow `negoMayAnswer`. Undo: drop `ceMayAnswer()` from ceTabPaint, ceLadderCardHtml and the two press cases.

### Round 15 — Notes and live conversations (found 30 Nov 2026, ☑ fixed 30 Nov 2026, PR #1113)
Found R15-1 and R15-2. Tests in test/ as f1312-deep-check-r15-*, each failing on today's code. Details in BUGLOG.md, "Deep Check round 15 — found, not yet fixed".
THE PROMISES: a note is ONE message on one thread (a change's or the contract's), written by ONE writer (negoPostComment); it is in ONE room — Internal (ours, never leaves) or one outside party's (travels on the discussion channel to that party only, never to another party, an adviser or their team); internal notes, `given`, `seen`, `decided` and who has read what never travel; only YOUR OWN note may be changed or removed, and only BEFORE it has gone to the other side (an admin gets no exception) — on the page and on the server; "sent" means the channel took it; filing a change never asks for a note; a like is one of six faces, written only by its own route, an internal note's like never crosses; a live stream carries pings, never words, each person hears only contracts in their scope, a link only its own party's room; typing beats are never stored and ours never reach a link; Read is stamped only by their link, once; Jambo reads one room of one conversation on a press and sends nothing; a Viewer reads every room and writes in none; with the desk rule on, reaching the other side is the lead's act (R15-2 below).
How it was hunted: every route that writes a note or a channel row (POST/PATCH messages, notes/react, mention, live, beat, read, their link's routes) read for its walls; the contract save read for what it asks about the notes on the record; every door that files a shared note of ours traced to negoPostComment and the channel post; every place the note box is drawn read for who it is drawn for.
- R15-1 Medium — the server takes a save that rewrites or removes a colleague's note, rewrites or removes a note the other side already holds, takes the "sent" mark off one, or files a new note in a colleague's name; the page refuses all of these.
- R15-2 Medium (decided by Claude's recommendation; raised by round 13's fresh eyes) — with the desk rule on, any colleague who may edit writes to the other side in their room (the channel route and the mention mail ask no desk seat), and the page offers them the box.
Fresh eyes: no helper could be started inside this run; a second pass by the same worker, reading each send door's answer when the writer refuses, found that the old row comment box said "Comment sent" when nothing was filed (fixed with R15-2). A separate fresh-eyes reviewer follows after the merge.
Not proved / left for later: the mention route mails whatever words the request carries to somebody on the other side — it does not check that they stand on a shared note (the page sends only a shared note's words, and anyone who may write to them can already post those words; the server writes no History line for the mail) — a lead for round 23/9-style "every act leaves a record". The old row comment box (negoLiveCardsHtml / data-nego-send) posts a shared comment without stamping `sentAt`, so its writer could still delete it on our side after it went — whether that box is drawn on our seat today was not measured (browser only). Likes and Done on a shared note cross to the other side from any editor with the desk rule on — not a note, left as they are. A Viewer's typing beat is taken by /api/live/beat (it writes nothing; a Viewer has no box to type in).
- FIXED 30 Nov 2026 ("Deep Check: fix round 15", auto pilot): R15-1 and R15-2. Tests in the passing set as f1312-deep-check-r15-*. Re-pointed: f264 (8) (the chat panel's box asks `notesMayWrite(c, opts, room)` and says `notesNoWriteWhy`).
  · R15-1: the contract save asks `srvNoteWordsRefusal(prev, next, user)` — a stored note whose words (who, byId, side, room, time, text, anchor, reply, mentions) moved, or that is gone from a thread still on the record, must be the saver's own (id first, name second) and not yet gone (the stored `sentAt`, or its copy on the channel); `sentAt` is never taken off; a new note of ours is not filed under another member's id or name. Done, given, seen and decided stay open to every editor, as on the page.
  · R15-2: one browser reading `deskMayShareNote`/`deskShareNoteBlock` (js/desk.js); the one writer `negoPostComment` refuses a shared note of ours with the reason; the note box in an outside room is drawn only where `notesMayWrite(c, opts, room)` (card notes, the Notes panel, an open conversation, the whole-contract chat, the face notes), else the reason `notesNoWriteWhy` (the lead's name, Internal stays open); the highlight's "Add a note" offers only the rooms the reader may write in (`rlNoteRoomActs`). The server: POST /api/contracts/:id/messages refuses (403, `desk: 'not-the-lead'`, `srvDeskShareNoteRefusal`) and the mention route skips somebody on the other side (`why: 'desk'`). Their words lifted from a returned Word file are theirs and stay open. The Handbook's 3.6 tip says it (both books). On the way: the old row comment box said "Comment sent" when nothing was filed — it now stops where the writer refused.
- Deep Check: decided by Claude's recommendation, for the owner to check:
  · R15-2 — with the desk rule on, a note in an outside party's room (and a mention mailed to somebody on the other side) is the lead's or an admin's; Internal notes stay open to everybody who may edit; with the rule off nothing changes. Other option: anyone who may edit may write to them (how it worked before). Undo: remove the `deskShareNoteBlock` check in negoPostComment, the `room` test in notesMayWrite, and `srvDeskShareNoteRefusal` in the two server routes.
  · R15-1 — no admin exception (the page's own rule: "an admin gets no exception"); a new note under a name that is no member's (an imported or fixture name) is still taken. Other option: let an admin rewrite or remove any note. Undo: remove the `srvNoteWordsRefusal` call in PUT /api/contracts/:id.
- Fresh eyes (separate reviewer, 30 Nov 2026): found and fixed six more (FE15-1 … FE15-6), each proved by test/f1313-deep-check-fe-r15-notes-fresh-eyes.test.js, red at the parent (2d0f2e5fe). Nothing in round 15's two findings was a false alarm. The round's own "Not proved" lead on the mention route is now proved and fixed (FE15-1, FE15-2).
  · FE15-1 Medium — POST /api/contracts/:id/mention mailed the other side whatever words the request carried: an internal note's, words on no note, and to a person of a DIFFERENT outside party than the note's room. Now somebody on the other side is told only of a shared note that crossed (`noteId` → its channel copy), only in their own party's room, and the mail carries the channel's words, never the body's (skipped `not-shared` / `other-party`). The page tells the other side's people once the channel took the note (rlNotesSend), sending the note's id.
  · FE15-2 Medium — a tag mailed to the other side left no History line ("every act leaves a record"); now "Told X of a note — emailed to …" or "Note tag NOT sent to X: why".
  · FE15-3 Small — a Viewer colleague named by id was mailed the tag (the page's picker offers none); now skipped `viewer`.
  · FE15-4 Small — a signed-in live stream asked the person as they were when the tab opened: an admin made a walled-off member kept hearing the contract's pings. `liveUserMay` re-reads the person at every ping.
  · FE15-5 Small — a withdrawn or run-out link's open stream kept hearing its room's pings; `liveShareMay` asks the link at every ping.
  · FE15-6 Small — a Viewer's typing beat (POST /api/live/beat) was carried as "is typing" to colleagues; refused (403).
  Re-pointed: f266 (7) (the drawer's one send, two moments: Internal at once, the other side after the channel), f1021, f1288, f1302 (r10-5, fe-r10) post the shared note on the channel before tagging.
  Decided by Claude's recommendation, for the owner to check: FE15-1 (a tag reaches the other side only once the note crossed; colleagues are still mailed the note's words at once — other option: mail the page's words as before; undo: drop the `crossed` checks in the mention route and call negoNotifyMentions before the channel post again); FE15-2 (the History line only for mail to the other side, not for a colleague's tag — other option: a line for every tag; undo: remove the srvTrailAdd call in the mention route). Waiting for the owner: nothing.
  Not proved / left: with the desk rule on, a non-lead's typing beat in an outside room still reaches our colleagues (nothing is written or sent to them); the old row comment box's `sentAt` (round 15's own note) not re-measured (browser only).

### Round 16 — Playbook, standards and risks (found 30 Nov 2026, ☑ fixed 30 Nov 2026, PR #1115)
Found R16-1 … R16-8. Tests in test/ as f1314-deep-check-r16-*, each failing on today's code. Details in BUGLOG.md, "Deep Check round 16 — found, not yet fixed".
THE PROMISES: a standard (a library clause plus the playbook positions naming it) changes only one way — Admin or Legal proposes with a reason, any decider but its author (an admin, or somebody an admin ticked) says yes or no, a no always with its reason, and only that decide route writes an approved version (its number, who approved, when, the next review); one standard per topic; once one standard is approved, no settings save writes the standards; a departure from a standard on a contract is decided by who may decide it (an escalated one by an admin, a ticked decider or the colleague it was escalated to), and every decision — Allow once, Refuse, Approve for the whole template — names who gave it, written by the server; a template-wide approval settles a departure of OUR TEMPLATE'S OWN WORDS, at that version, and nothing else; what is settled leaves the deciders' pile and its count, as the signing check reads it; HaTi's own unattended check never replaces a check a person kept; "meets our playbook" is said only of a check that asked every standard; risks are read RAW, never travel, and Edit with Copilot files through the one funnel and never after a signature.
How it was hunted: every route that writes a standard, a departure's decision or the template approval list read for its walls (POST /api/standards/changes …/decide …/withdraw, PUT /api/settings, POST /api/templates/departure-approvals, PUT /api/contracts/:id's check guard, the overnight new-paper check and book reader); every reader of a departure's state (sgDepartures, the signing card, ldStandards and Approvals' piles, the bell) read against the others; every place that says "meets our playbook" read against deviationSummary's `complete`.
- R16-1 Medium — the overnight new-paper check (runPlaybookPrep) re-reads the row and then writes its own check over a check a person kept while the model was thinking (their Allow once and escalations lost); its own comment promises the opposite, and the book reader beside it gets this right.
- R16-2 Medium — a departure's refusal is taken as the page wrote it: any editor's save may refuse an escalated departure (which takes it off the deciders' pile), in anybody's name (the owner's bell then says that person refused it). Acceptances are stamped by the server; refusals were not.
- R16-3 Medium — a departure settled by "Approve for the whole template" stays in Approvals' first pile as "Waits for you" and in the Playbook page's "to decide" count; the signing check and the card read it as settled, so the press looks as if it did nothing and the count never goes down.
- R16-4 Medium — the template-wide approval settles any contract from that template departing on that topic, whatever its paper now says: a clause the other side redlined into something worse is settled by the approval given for the template's own words, on the signing check of both hosts.
- R16-5 Small — the decide route takes a "no" to a change of a standard with no reason (the page asks one; the proposer reads it on the bell).
- R16-6 Small — two colleagues may each propose a NEW standard for the same topic; both wait and both can be approved, leaving two standards for one topic.
- R16-7 Small — the Board's standards reading says "Meets our playbook" of a check that asked only some of the standards.
- R16-8 Medium — approval stamps (version, approved by, when, next review) are taken on anybody's word outside the decide route: a proposal's starting book (used while nothing is stored) and an admin's settings save on a workspace not yet governed both store an entry "approved by" somebody who never said yes (and the forged stamp then governs the workspace).
Fresh eyes: no helper could be started inside this run; a second pass by the same worker, reading each reader of a departure's state against the signing check, found R16-3 and R16-7. A separate fresh-eyes reviewer follows after the merge.
Not proved / left for later: a proposal's starting book can still carry different WORDING for other standards than HaTi's starting book (the server keeps no copy of the browser's starting book, f296) — only its approval stamps are now refused; the first-open check (pbCheckOnOpen) runs, spends and writes onto a signed contract never checked (the overnight readers keep a signed record unwritten) — whether a signed contract is checked on open is the owner's call (f1106 names no such wall); a standard's owner (`ownerId`) may name any id, not only a member — nothing mails or gates on it today.
- FIXED 30 Nov 2026 ("Deep Check: fix round 16", auto pilot): R16-1 … R16-8. Tests in the passing set as f1314-deep-check-r16-*.
  · R16-1: runPlaybookPrep leaves a check kept after its re-read alone (`bump('done')`, the book reader's own rule).
  · R16-2: srvCheckFactsGuard stamps a new or changed refusal with the caller (`refOf` → `stampOf`), and keeps a refusal of an escalated departure only from `stdDecides` or the colleague it was escalated to; taking a refusal back stays open.
  · R16-3: the Playbook page's reading counts a departure settled by a template approval as allowed (`ldTplApproved` → `sgTplApproval`, in `ldStandards` and `ld6DepRows`), so it leaves Approvals' first pile (apnDepRows) and the "to decide" count.
  · R16-4: `sgTplKey` carries the departing words on the paper (`sgTplWords`: case, spacing and punctuation aside), both hosts.
  · R16-5: …/decide refuses a no without a reason (400).
  · R16-6: a colleague's NEW standard waiting for the same topic is said (409), and a yes to a new standard for a topic the library holds by then is refused (409).
  · R16-7: `hbStdStateOf` says "met" only where `pbReviewComplete` is not false; a check that asked only some standards reads as not checked.
  · R16-8: one `stdUnstamped` (js/stdladder.js, `STD_STAMPS`): a proposal's starting book (at proposal and at decide) and a settings save before the standards are governed are taken without version, approved by, when and next review.
- Deep Check: decided by Claude's recommendation, for the owner to check:
  · R16-4 — a template-wide approval covers the template's own words only; an approval given before today carries no words and no longer matches, so those departures ask again (stricter). Other option: keep old approvals matching by topic and position alone. Undo: drop the `sgHash(sgTplWords(v.quote))` part of sgTplKey.
  · R16-7 — a partial check with nothing off is drawn as "Not checked" (no new word). Other option: a fourth bucket "Partly checked" (a new word in both books). Undo: return 'met' again at the end of hbStdStateOf.
  · R16-2 — taking a refusal back stays open to every editor (it only returns the departure to the deciders' pile). Other option: only who may decide takes it back. Undo: remove `refOf` and its two calls in srvCheckFactsGuard.
- Waiting for the owner: nothing.
- Fresh eyes (separate reviewer, 30 Nov 2026): R16-1 … R16-8 each stand (none a false alarm). Nine more found, each proved by a test red on main (test/f1315-deep-check-fe-r16-server, -page), all FIXED in the same change (auto pilot):
  · FE16-1 Small — the proposal route took a change to a standard with no reason (the page asks one). Fixed: 400.
  · FE16-2 Small — a change to one standard could move it onto a topic another standard holds (R16-6 caught only NEW standards): two standards for one topic. Fixed: `stdTopicTaken` at propose and decide (409).
  · FE16-3 Medium — any editor's save could accept an escalated departure (R16-2 guarded only the refusal); signing still held it, but the acceptance took it off the deciders' pile. Fixed: `accOf` keeps an escalated acceptance only from an admin, a named decider or the colleague asked.
  · FE16-4 Medium — a new check that carried a colleague's acceptance (pbCarryDecisions marks it stale when the words moved) was re-stamped with whoever ran the check, and a carry with the stale mark left off was believed on moved words. Fixed: a carried acceptance keeps its giver; the server marks moved words stale itself.
  · FE16-5 Small — a refusal of a departure with no reason was kept. Fixed: refused (what stood is kept).
  · FE16-6 Medium — the Playbook page, its counts and Approvals' pile took ANY acceptance as settled, so a stale or wrongly given one left the list while signing still held it. Fixed: `ldSettled` reads signing's own sgDepartureSettled.
  · FE16-7 Small — the Dossier's Standards door (pd2StdGo) said "Every position is met on this wording" of a partial or cut-short check (R16-7's fault in another place). Fixed: only when the check asked every standard; else "The Playbook check did not ask every position".
  · FE16-8 Small — the Approvals door's "N waiting on you" left out the departures and standard changes Mine lists and counts. Fixed: approvalsDoorCount counts them.
  · FE16-9 (decided) — the check on first open (pbCheckOnOpen) spent an AI call and wrote onto a signed contract. Fixed: pbOpenCheckMay refuses a signed one.
  Checked and holding: the phone (reads the same functions), Jambo's "Check against" (reads the stored contract behind the wall, quotes checked, writes nothing), the risk scan's Edit path (clauseEditorRefusal refuses a signed paper; the funnel files; the provenance note never travels), the share allow-list (no risks, check or scan leave).
  Not proved: a whole-template approval given from a contract whose own clause was already redlined covers those redlined words, not the template's own (the server holds no copy of a built-in template's words to compare).
- Deep Check: decided by Claude's recommendation, for the owner to check (fresh eyes):
  · FE16-9 — the check on first open never runs on a signed contract (no AI call, nothing written), as the overnight checks. Other option: let it run once on an unchecked signed contract. Undo: remove the signed line in pbOpenCheckMay.
  · FE16-3 — an acceptance of an escalated departure by somebody not allowed is dropped (what stood is kept), as the refusal is. Other option: keep it stamped and let signing refuse it (the old way). Undo: remove the `mayDecideIt` line in `accOf` (srvCheckFactsGuard).
- Waiting for the owner (fresh eyes): nothing.

### Round 17 — Duties and reminders (found 30 Nov 2026, ☑ fixed 30 Nov 2026, PR #1117)
Found R17-1 … R17-7. Tests in test/f1316-deep-check-r17-duties.test.js, each failing on today's code. Details in BUGLOG.md, "Deep Check round 17 — found, not yet fixed".
THE PROMISES: a duty is kept on its contract and filed one way, through its sheet (proposals Jambo found are read only and nothing starts decided); a duty is ours or theirs, never a person of the other side's name; a Viewer is given no duty, no reminder, no chase; a duty is marked done by the person who marks it, on a day moved back but never forward, and a repeating duty opens its next one; a step held back by an earlier one is neither chased nor reminded; Chase is the Send screen as a reminder — editors only, only a duty of THEIRS and still open, to one of THEIR contacts named by id on the stored contract (never an address from the page), with the note, the code name kept, their own link; the firmer letter only after a first letter that LEFT; a duty is "Chased" only when the chase email really left (owner, 30 Nov 2026), and History says it either way; their automatic reminders go only where an admin switched them on and the duty asks, 7 days before and on the day, once each; our duties' owner (the named person, else the contract's owner) is reminded 7 days before, on the day and the day after; Late promises prepares the chase and tells our side, never writes to them; no reminder or mail reaches somebody who cannot open the contract's stream, nor a Viewer; "sent" means sent — a reminder is counted and recorded only once the mail left; a deal that is over or in dispute (declined, archived, on hold) reminds and chases nobody, the press and the sweep alike.
How it was hunted: every route and run that writes or reads a duty's chase, completion or reminder read for its walls (PUT /api/contracts/:id, POST …/chase, GET …/chase-preview, runReminders' duties, runOurPromises, runLateChases, the daily brief, GET …/ob-reminders); every reader of "chased" (the chase route, the page's obChaseFirm, Late promises' mail, Home's desk, Jambo's firmer card) read against the others; the page's Chase door against the route's refusals.
- R17-1 Medium — a save could mark a duty "Chased" with no email at all (chasedAt, chasedBy and the firmer chase's stamps were taken from the page on a new or an old duty), against the owner's 30 Nov rule; the page then said "Chased on …".
- R17-2 Small — Late promises (the morning mail) and Home's desk read "already chased" off the person's stamp, while the chase route sends the firmer letter only after a first letter that LEFT: on a duty with a stamp but no letter that left, the owner was told "The first chase went on … A firmer chase is ready" and the press sent the first letter again; Home's desk offered no chase at all.
- R17-3 Medium — Late promises mailed somebody who cannot open the contract's stream: the duty's named person was looked up with no stream, and the owner fallback asked no stream either (every other reminder asks it). The daily brief's own lookup asked no stream either (no mail leaked there — the brief is per reader's scope — but an out-of-stream name hid the admins' "unassigned" line).
- R17-4 Medium — "sent" did not mean sent for duty reminders: their automatic reminder was recorded on the duty's timeline ("Reminded Peter on …") and its day marked before the letter went, so a refused letter read as sent and never went again; our duty's reminder (runOurPromises) was marked and counted though the provider refused it.
- R17-5 Small — our duties' reminders never reached the duty's timeline record (ob_reminds): the panel's "Reminded … on …" line could never show for a duty of ours since the reminders moved to their own agent.
- R17-6 Medium — a contract on hold for a dispute still sent their automatic reminders, and the Chase press (and its preview) still wrote to them on a held, archived or declined deal — the link reminder refuses all three (R9-3), and Late promises skips held and archived ones.
- R17-7 Small — a duty's completion was taken as the page wrote it: a save could mark a duty done in a colleague's name, or dated after today (the page refuses a future day; the server did not).
Fresh eyes: no helper could be started inside this run; a second pass by the same worker re-read each reader of "chased" and each reminder's send against the "sent means sent" rule and found R17-2 and R17-5. A separate fresh-eyes reviewer follows after the merge.
Not proved / left for later: the Late promises mail writes the first chase's day as a bare ISO date ("2026-11-20") where the chase letter says it in words; the Obligations list's "Reminded automatically" for their duty reads the contract's address while the sweep writes to the duty's chosen contact (a contact removed since reads as reminded); the browser check chase-many-verify waits for a "Chased" stamp from a test server with no mail provider (since the 30 Nov ruling the stamp needs a letter that left) — not run here (browser checks run on GitHub).
- FIXED 30 Nov 2026 ("Deep Check: fix round 17", auto pilot): R17-1 … R17-7. Tests in the passing set as f1316-deep-check-r17-duties.
  · R17-1: `CHASE_MAILED_KEYS` (srvKeepChaseMailed) carries chasedAt, chasedBy, chaseAuto, chaseFirmAt and chaseFirmBy too: the stored stamps win on every save, a new duty carries none.
  · R17-2: runLateChases calls the firmer chase ready only after `chaseMailedAt` (its day from `chaseFirmMailedAt`/`chaseMailedAt`); Home's desk (desknight) asks `obChaseFirm(o)`.
  · R17-3: runLateChases asks the contract's folder of the named person (`obligationRecipient(o.assignee, r.folder)`) and of the owner (`ownerOf(c, folder)`); the daily brief passes the folder too.
  · R17-4: their automatic reminder records ob_reminds only once the letter left (or waits in the outbox), and gives its day mark back on a refusal; runOurPromises' `once` gives the mark back and counts nothing (`mailFailed`) where no address took the mail.
  · R17-5: runOurPromises' `once` writes ob_reminds (soon · today · overdue, to whom) for each reminder that went.
  · R17-6: one `srvChaseShutWhy(c)` (declined · archived · on hold, the link reminder's own words): the chase route and the preview answer 409, the their-reminders sweep skips; the page's obligationChase says the same before the Send screen opens (`obChaseShutKey`, srv_nudge_* both books); Home's desk offers no chase on a held deal.
  · R17-7: `srvStampCompletions` (PUT): a completion new or changed against the stored duty is in the caller's name and never after today (the later of the workspace's day and the server's); one carried unchanged keeps who did it.
  Re-pointed (each pinned the old rule the owner's 30 Nov ruling or this round reverses): f413 3a (o5's chase carries the letter that left) and 3c (the stamp planted as the route writes it, a stale save cannot undo it); f399 (ob2's chase carries the letter that left); f305 phase 8 (the completion in the saver's name); browser fixtures narrow-pages-verify (planted, not saved) and agents-do-the-work-verify (the letter that left).
- Deep Check: decided by Claude's recommendation, for the owner to check:
  · R17-6 — a PERSON'S Chase press on a held, archived or declined deal is refused (not only the automatic reminders), as a link's Remind already is. Other option: refuse only the automatic reminders and let a person still chase during a dispute. Undo: remove the two `srvChaseShutWhy` lines in the chase and chase-preview routes and the `obChaseShutKey` line in obligationChase.
  · R17-7 — a completion is stamped with whoever saved it (the person pressing Done); a completion written on a new record (an import) is stamped with the importer. Other option: only refuse a future day and leave the name as written. Undo: drop the `o.completedBy = by;` line in srvStampCompletions.
- Waiting for the owner: nothing.
