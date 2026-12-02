# Request to contract — the target flow (draft for Young's approval, 2 Dec 2026)

Drawn from the brief of 2 Dec 2026 (tests on MK-519, MK-520, MK-521). Nothing in the code changes until Young approves.

Each box is marked:
- **[exists]**: HaTi does this today.
- **[change]**: HaTi does part of it today, and it needs changing.
- **[new]**: not built yet.

Who acts: 🙋 Requester · ⚖️ Legal · ✨ Jambo · ⚙️ HaTi (automatic) · ⛔ a gate (something is blocked until a condition is met).

```mermaid
flowchart TD
  %% ---------- REQUESTER ASKS ----------
  subgraph ASK["🙋 Requester asks"]
    A1["🙋 Requests page › New request<br/>guided form, 3 steps<br/>[exists]"]
    A2["⚙️ Reads the typed words:<br/>other company, value, dates<br/>[exists] — counterparty on step 2 [change]"]
    A1 --> A2
  end

  A2 --> S1["⚙️ Files the request in its template's folder<br/>[change] — today some have no folder"]
  S1 --> S2["⚙️ Matches a template · readiness score<br/>[exists]"]
  S2 --> S3["⚙️ Tells Legal: bell + email, turnaround target 2 days<br/>[exists]"]

  %% ---------- LEGAL TAKES IT ----------
  S3 --> L1{"⚖️ Request page:<br/>one button 'Take & draft'<br/>[new] — today Take it, then Draft, then pick again"}
  L1 -->|"a template fits"| PA1["⚙️ Takes the request, picks the matched template,<br/>creates the draft filed in the template's folder<br/>[new] one step · folder [change] (went to Procurement)"]
  L1 -->|"no paper of ours fits"| PB1["⚖️ 'Build it from nothing'<br/>[exists]"]

  %% ---------- PROCESS B ----------
  subgraph PB["Process B — no template"]
    PB1 --> PB2["✨ Jambo writes the WHOLE first draft in one go<br/>from the request's words<br/>[change] — today one section at a time, about 30 s each"]
    PB2 --> PB3["⚖️ Edits section by section<br/>blanks: only true deal details; the rest default to Keep<br/>[change] — today 45 one-by-one decisions"]
    PB3 --> PB4["⚙️ Saved as a ONE-OFF contract, not published to Our paper<br/>no template details, folder or publish check on the urgent path<br/>[new]"]
  end

  %% ---------- FILL ----------
  PA1 --> F0["⚙️ Fill in once, used everywhere:<br/>the request's and form's answers go into the form AND the contract's blanks,<br/>each saying where it came from ('from Wanjiru's request')<br/>[change] — the form fills the template's blanks since MK-520; the source line and the request's own words are not yet carried"]
  PB4 --> F0
  F0 --> R1["✨ Jambo reads in the background<br/>starts by itself when the draft is created or saved<br/>[new] — today only on a press of Read"]
  F0 --> F1["⚖️ Opens straight in Fill in:<br/>only what is truly missing, grouped Parties · Money · Dates,<br/>playbook defaults pre-filled to confirm (30-day cure, Swedish law, SCC)<br/>dates typed any way<br/>[change] — dates done (MK-520); grouping and defaults new"]
  F1 -->|"saved with a change"| R2["⚙️ The read goes out of date;<br/>✨ Jambo re-reads only the changed paragraphs<br/>[exists] on a press since MK-520 · [new] by itself"]
  R2 --> RS
  R1 --> RS

  %% ---------- READY TO SEND ----------
  RS["⚖️ ONE 'Ready to send' screen<br/>blanks left · Jambo's findings · playbook gaps · names used wrongly ·<br/>no title / no signature block · annexes named but missing<br/>one-click fixes: Use Customer everywhere · Make it a blank ·<br/>Add signature block · Fill from request<br/>[change] — the Send screen's 'Before you send' exists; the fixes are new"]
  RS --> G1{"⛔ GATE: has Jambo read THIS version?<br/>(the server checks, every route)<br/>[exists] since MK-520"}
  G1 -->|"no"| G1N["Buttons grey with the reason + 'Read now'<br/>(where Jambo cannot read: 'Send anyway' with a reason)<br/>[exists] since MK-520"]
  G1N --> R2
  G1 -->|"yes"| T1["⚖️ Send to requester<br/>also on the contract page itself<br/>[exists] on the request · [change] contract page"]

  %% ---------- REQUESTER CHECKS ----------
  T1 --> T2["⚙️ Tells the requester: email + bell<br/>'Wanjiru: your draft is ready to check — due in 3 days'<br/>[change] — target exists; the due line in the email is new"]
  T2 --> T3{"🙋 One tap from the email:<br/>Looks right / Change this<br/>secure link, status + the draft only, expires<br/>[change] — today she signs in to answer"}
  T3 -->|"Change this"| T4["⚙️ Back to Legal, with her words<br/>[exists]"]
  T4 --> F1
  T3 -->|"Looks right"| C1["⚖️ Send to the other company<br/>[exists]"]
  C1 --> G2{"⛔ GATE again: read on this version?<br/>[exists]"}
  G2 -->|"no"| G1N
  G2 -->|"yes"| N1["⚖️ Negotiate → Sign → Live<br/>stages in this order: Arrive → Fill → Read → Negotiate → Sign → Live<br/>[exists] since MK-520"]
  N1 --> N2{"Process B only:<br/>after signing, HaTi offers 'Save as a template'<br/>[new] — NEEDS YOUNG'S DECISION (see below)"}
```

## Things that run alongside, everywhere

| What | Who | Mark |
|---|---|---|
| Every send, share, review, signature link, export-to-send and Jambo chat action blocked until read; the server checks | ⛔ | [exists] since MK-520 for links, Send to requester, review, Word and PDF export · **[change] for Jambo chat actions** |
| Any edit after the read makes it out of date | ⚙️ | [exists] since MK-520 |
| Notify the next person when it is their turn, with the turnaround target | ⚙️ | [exists] for Legal (2 · 5 · 3 days) · [change] the due line in the requester's email |
| The request stays attached through Builder → optional publish → draft; never picked again | ⚙️ | [change] — bug 6: after publishing, "Draft a contract from it" opened empty |
| Search finds pages, settings, requests and contracts by name; "People & roles" opens Settings | ⚙️ | [change] |
| One dropdown or pop-up open at a time; Cancel and Esc close every send and share dialog | ⚙️ | [change] — bug 4, Part B |

## Needs Young's decision

1. **A Requester role.** Should a person who can only ask, track and confirm be its own role? Today any Editor can take and draft any request. (In Round 3 you chose "No new role"; this brief asks again, so I'll wait for your word.)
2. **"Publish anyway" with no signature block.** Should HaTi refuse it, or let it through with a warning?
3. **The requester's secure link.** How long does it stay valid (for example 7 days)? It would show only the request's status and the draft, read-only, with Looks right / Change this.
4. **"Save as a template" after signing.** In November you removed "Save as template" from the contract's menu, so that templates have only one way in (New agreement › Create a template). Offering it after signing would add that second way back. Should it come back, only for a one-off contract built from nothing?
5. **Jambo reading by himself.** In November you chose "Jambo reads once, only on a press" (to control AI spending). A background read on every create and save spends AI without a press. Should it read by itself, and if so: on creation only, or after every save too?
