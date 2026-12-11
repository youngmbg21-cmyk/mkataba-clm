# HaTi architecture audit — 5 December 2026

A read-only check of HaTi as it is built today, against 8 rules. No code was changed.
The flowcharts are in `HATI_ARCHITECTURE.html` (open it in a web browser).

**Count:** 0 High, 3 Medium, 5 Low. A second, fresh reviewer checked every problem against the code. One suspected problem turned out to be wrong and was removed, so it is not listed.

---

## One important fact first

One HaTi server holds exactly **one company**. Once the first company signs up, the server refuses any other sign-up.
So today every customer company needs its own copy of HaTi on Render. To put many small businesses on one server, HaTi would first need to be changed to hold many companies.

Inside one company, the walls between streams (folders) are checked by the server, not only hidden on screen.

---

## How HaTi works today (short version)

- **Screens:** one web app, used in a browser on a computer or phone. The other side of a deal never logs in. They use a private link.
- **Server:** one program on Render (service `hati-clm`). It answers every screen and runs timed jobs.
- **Database:** one file-based database on Render's permanent disk (1 GB). It holds contracts, people, settings and the uploaded files themselves.
- **Login and permissions:** email + password, an optional two-step code, and 30-day logins. Roles are Admin, Editor or Viewer, plus which streams each person may see. Rights like signing limits and "may see money" are set per person.
- **Files and PDFs:** Word files, PDFs and scanned pages are read **in the person's browser**, not on the server. The server builds two kinds of PDF itself: the sealed signed copy and the audit-trail report.
- **AI:** Anthropic powers Jambo. Every call has a time limit, one retry and a daily spending cap.
- **Outside services:** Render (hosting), Resend (email), Anthropic (AI), phone alert services, and your own systems through signed outgoing webhooks (automatic messages HaTi sends to another program).
- **Background jobs:** timers inside the server send reminders and briefs every 12 hours, check Jambo's helpers every 5 minutes, send the monthly report every 6 hours, and also sweep requests, check saved alerts and take an hourly snapshot for charts.
- **Incoming webhooks:** one. The "Mailroom" lets an email provider forward contracts into HaTi.

---

## The 8 rules

| Rule | Result | In plain words |
|---|---|---|
| 1. Slow work off the main line | **Problem** (#1) | Reading uploads happens in the browser ✓. AI calls wait without freezing anyone ✓. Only the whole-workspace export freezes everyone. |
| 2. Clear data types | **Problem**, minor (#7, #8) | Money must be a real number and each contract keeps its own currency ✓. The contract record has no full shape check, and one file uses the old "var". There is no "any", because HaTi is not written in TypeScript. |
| 3. Exact comparisons | **Problem** (#3) | Strict comparisons are used everywhere ✓. Signing limits keep 0, blank and "no limit" apart ✓. But a blank contract value is passed to Jambo as 0. |
| 4. Honest errors | **Problem**, minor (#5, #6) | A failing request always gets a clear sentence and a proper error code ✓. One timed sweep hides its failures, and "not sent" answers use the success code. |
| 5. Missing data | **Pass** | No crash found where something optional is missing. "No email address on file" is handled and said. Not every one of the 35,000 server lines was proven; the weak spot is #3. |
| 6. Waiting for the database and outside services | **Problem** (#2) | The database is built into the server and answers at once ✓. AI, phone alerts and webhooks have time limits ✓. Resend (email) does not. |
| 7. Incoming messages / webhooks | **Problem**, minor (#4) | The Mailroom checks its secret key safely and limits how often it can be called ✓, but it does not ignore duplicates. HaTi gets no webhooks from Render or Resend, so email bounces are not tracked inside HaTi. |
| 8. Customer data separation | **Pass** | Inside a company, changing an ID in the web address returns "not found" for anything outside your streams, and the server enforces it ✓. Between companies: not applicable today, because each server holds one company. |

---

## The problems

| # | What is wrong | What could happen to a customer | How serious | Rule |
|---|---|---|---|---|
| 1 | "Export everything" (the backup the deployment guide recommends) packs every contract and every file into one zip, all at once, in memory. | While it runs, HaTi freezes for everyone in the company. With a lot of files the server can run out of memory and restart, so the backup fails when it is most needed. | Medium | 1 |
| 2 | The email call to Resend has no time limit. | If Resend is slow, the person pressing Send or Invite waits for minutes. Timed reminders go out one after another, so one stuck email delays all the others. | Medium | 6 |
| 3 | A contract with no value entered is described to Jambo as worth 0. | Jambo may say a contract is worth nothing, or count it among the smallest deals, when nobody has entered its value yet. | Medium | 3, 5 |
| 4 | The Mailroom does not notice when the same email arrives twice. | Email providers resend when HaTi is slow to answer, so the same contract appears twice in the import list and may be filed twice. | Low | 7 |
| 5 | The timed sweep that turns approved requests into drafts hides its own failures. | If it breaks, approved requests quietly stop becoming drafts and no admin is told. | Low | 4 |
| 6 | "Not sent" answers (no email address on file) use the normal success code. | HaTi's own screens show them correctly. A monitoring tool or a future program would count them as successes. | Low | 4 |
| 7 | A saved contract is checked field by field for the important parts, but everything else is stored exactly as the browser sent it. | A screen bug or a hand-made request could store odd information on a contract and confuse other screens later. | Low | 2 |
| 8 | One shared screen file uses the old "var" style, 33 times, on purpose. | No customer effect today. It makes developer mistakes a little easier. | Low | 2 |

### For the developer

| # | File and line |
|---|---|
| 1 | `server/server.js` 18341–18390 (`GET /api/export/workspace.zip`: all `files` rows loaded with `.all()` at ~18376, `makeZip` at 18387); `makeZip` with `zlib.deflateRawSync` at 128–140; `STORAGE_MAX_BYTES` default 750 MB at 23299. The Render plan is `starter` (render.yaml). |
| 2 | `server/server.js` 4421–4429 `sendEmail`: `fetch` to Resend with no `signal`. Compare the AI at 9285, push at 29108 and webhooks at ~14347 (`req.setTimeout`). |
| 3 | `server/server.js` 15872 (`copilotCard`), 15900 (detail), 15938 (`copilotMoneyOf`), 16164 (portfolio rows): `value: Number(c.value) \|\| 0`. No prompt says that 0 means "not recorded". |
| 4 | `server/server.js` 15273–15360 `POST /api/mailroom`: no message-id or `fileHash` comparison before `upsertContract`. |
| 5 | `server/server.js` 15148: `setInterval(() => { try { runIntakeLanes(); } catch (_) {} })`. The `{cleared, skipped}` result is discarded, and per-row failures at 15144 are never logged. |
| 6 | `server/server.js` 21053, 21317, 21345, 21741: `res.json({ ok:false … })` or `emailSent:false` with HTTP 200. |
| 7 | `server/server.js` 6617–6631 `PUT /api/contracts/:id`: `const c = { ...contract }`, with field checks from about 6648. There is no allow-list of keys. |
| 8 | `js/components.js` from 1545: 33 top-level `var` declarations (deliberate shared global scope). |

---

## Top 5 fixes, in order

1. **Make "Export everything" stream its zip piece by piece, or build it in the background and email a link.** The company's backup should never freeze HaTi for everyone or crash the server.
2. **Give the Resend email call a time limit, like every other outside call.** A slow email provider should never leave people waiting minutes on Send, or hold up every reminder behind it.
3. **Tell Jambo "no value recorded" instead of "0".** Customers should never be told a contract is worth nothing when its value simply has not been filled in.
4. **Make the Mailroom ignore an email it has already filed.** Check the email's own ID, or the file's fingerprint, so the same document never lands twice.
5. **Make the requests sweep report its failures where an admin will see them, like the other timed jobs already do.** Approved requests should never silently stop turning into drafts.

---

## What is already done well

- **Stream walls are on the server.** Changing an ID in the web address to open a contract, file, message or AI answer you may not see returns "not found". Private streams and code-named deals are walled too.
- **The other side sees only what was sent.** Their link is long and random. Internal notes, reviews and held-back changes never travel.
- **Heavy reading happens in the browser**, so a big upload never slows the shared server.
- **Money is careful.** The amount must be a real number. Currencies stay apart, and a missing exchange rate is said, never guessed. People without money rights get no figures.
- **Two people saving at once is caught** by a version number, so nobody's work is silently overwritten.
- **"Sent" means sent.** Every email attempt is logged with the provider's answer.
- **Outgoing webhooks are done properly.** They are signed, time-limited, carry an ID so duplicates can be dropped, refuse internal addresses, and switch off after repeated failures.
- **Login is solid.** Passwords are stored scrambled (scrypt), wrong guesses are counted, sessions expire, temporary passwords must be changed, two-step codes are available, and reset links are never shown on screen.
- **A failing request always gets an answer.** One safety net on the server catches every failure, so screens are never left hanging and the server does not crash.
- **Most timed jobs report their failures to the admin.**

---

## Also worth knowing (not part of the 8 rules)

- Uploaded files are stored inside the database, in a form about one third larger than the original file. The storage ceiling is 750 MB, on a 1 GB disk that also holds everything else. A full disk would stop all saving for the company. Unclear how close any customer is today.
- Backups depend on someone pressing Export (problem #1), or on Render's own disk snapshots. Whether those snapshots are turned on cannot be seen from the code.

## What was checked, and how

- I read the server code in slices: login, permissions, every contract route with an ID in its address, files, the Mailroom, outgoing webhooks, email sending, AI calls, PDF building, the timed jobs and the error handling.
- I scanned every server route to make sure each one that reads a contract by ID checks the person's streams.
- A second, fresh reviewer re-checked each problem against the code.
- Nothing was run against a live server. No browser tests were run, apart from opening the HTML file to check that its flowcharts draw.
