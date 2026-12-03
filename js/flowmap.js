// HaTi — THE FLOW MAP AS DATA: how every page reaches the next (owner, 31 Oct 2026).
/* ============================================================================
   THE MAP IS PART OF THE PLATFORM (owner, 31 Oct 2026: "include the map to the
   platform … and it has to be updated as the page changes shape over time as a
   rule"; docs/PLAN-the-legora-way.md, round 0).
   ----------------------------------------------------------------------------
   ONE TABLE, FLOW_MAP: every word Jambo can open (CA_PLACES, js/copilotacts.js)
   has one row here — its stage on the contract's life, and the three ways a
   person leaves it, cheapest first:
     a  THE STEP: what HaTi opens next with no press (flow rule 4)
     d  THE DOORS: at most five green words above Jambo's box (flow rule 6)
     p  LIKELY NEXT: what Jambo predicts, read from the person's own desk
   Each is [target place, {en, sv} words]. The page (js/views/flowmap.js) draws
   this table; f964 fails when a place is not on the map, when a target is not a
   place, when a row has no stage or more than five doors.

   A CHANGE THAT ADDS, MOVES OR REMOVES A PAGE, A DOOR OR A STEP UPDATES THIS
   TABLE IN THE SAME CHANGE. A page not on the map is not finished.
   Nothing here reads or writes a record.
   ========================================================================== */
const FLOW_STAGES = [
  { k: 'arrive', spine: true, en: 'Arrive', sv: 'Kommer in' },
  { k: 'read', spine: true, en: 'Read & fill', sv: 'Läs & fyll i' },
  { k: 'nego', spine: true, en: 'Negotiate', sv: 'Förhandla' },
  { k: 'sign', spine: true, en: 'Approve & sign', sv: 'Godkänn & signera' },
  { k: 'live', spine: true, en: 'Live', sv: 'Gäller' },
  { k: 'book', spine: false, en: 'The book', sv: 'Avtalsboken' },
  { k: 'house', spine: false, en: 'The house', sv: 'Huset' },
];
const _w = (en, sv) => ({ en, sv });
/* k · st (stage) · hub · a (step) · d (doors, ≤5) · p (likely next) · s (one line on what it is) */
const FLOW_MAP = [
  /* ---- ARRIVE ---- */
  /* THE BOARD IS WHERE YOU LAND (owner, 10 Nov 2026: the Home page was deleted): it took Home's stage and its likely next */
  { k: 'board', st: 'arrive', s: _w('where you land: your book, and what waits on you', 'där du landar: din avtalsbok och det som väntar på dig'),
    a: [['explorer', _w('a figure → its contracts on the map', 'en siffra → dess avtal på kartan')]], d: ['draft', 'ourpaper', 'contracts', 'explorer', 'calendar'],
    p: [['document', _w('the late duty or the first thing waiting', 'den försenade plikten eller det första som väntar')], ['redline', _w('their answers to send', 'deras svar att skicka')], ['approvals', _w('an approval asked of you', 'ett godkännande du ombeds ge')]] },
  { k: 'needs', st: 'arrive', s: _w('what waits on you, on the Board', 'det som väntar på dig, på tavlan'),
    a: [['document', _w('a row pressed → where it waits', 'en rad → där den väntar')]], d: ['board'], p: [] },
  { k: 'upload', st: 'arrive', s: _w('one reader, two doors', 'en läsare, två dörrar'),
    a: [['document', _w('Add → the paper with its Dossier, read on arrival', 'Lägg till → pappret med sin dossier, läst vid ankomst')]], d: ['contracts', 'import', 'ourpaper'], p: [] },
  /* A CONTRACT FROM NOTHING (owner, 3 Dec 2026): no paper fits → the facts card, Build → the draft with its Draft tab */
  { k: 'draft', st: 'arrive', s: _w('the one sheet: our paper, theirs, or built new from your facts', 'det enda bladet: vårt papper, deras, eller byggt nytt ur dina uppgifter'),
    a: [['document', _w('Create, or Build the contract → its Dossier, read on arrival', 'Skapa, eller Bygg avtalet → dess dossier, läst vid ankomst')]], d: ['ourpaper', 'requests', 'contracts'],
    p: [['requests', _w('nothing fits and no right to write new paper → ask for a paper', 'inget passar och ingen rätt att skriva nytt papper → be om ett papper')]] },
  { k: 'import', st: 'arrive', s: _w('many files at once', 'många filer på en gång'),
    a: [['contracts', _w('File the N → they stand in the list', 'Arkivera N → de står i listan')]], d: ['contracts', 'calendar'],
    p: [['fill', _w('the files that need you', 'filerna som behöver dig')]] },
  { k: 'requests', st: 'arrive', s: _w('asks for a paper or advice', 'förfrågningar om papper eller råd'),
    a: [['draft', _w('Start the draft → the one form, filled', 'Börja utkastet → formuläret, ifyllt')]], d: ['draft', 'ourpaper', 'people'],
    p: [['draft', _w('the paper that fits', 'pappret som passar')]] },
  /* ---- READ & FILL ---- */
  { k: 'document', st: 'read', hub: true, s: _w('THE HUB: a contract opened on purpose shows its paper and Dossier; every door lands here', 'NAVET: ett avtal som öppnas med avsikt visar sitt papper och sin dossier; varje dörr landar här'),
    a: [], d: ['brief', 'fill', 'redline', 'sign', 'history'],
    p: [['fill', _w('fill in what is owed', 'fyll i det som saknas')], ['approvals', _w('answer the approval', 'svara på godkännandet')], ['share', _w('send what waits', 'skicka det som väntar')]] },
  { k: 'brief', st: 'read', s: _w('Jambo\'s one reading of this wording', 'Jambos enda läsning av denna text'),
    a: [['document', _w('I have read it → the Dossier, the check cleared', 'Jag har läst den → dossiern, kontrollen klar')]], d: ['document', 'history'],
    p: [['fill', _w('the blanks', 'tomrummen')], ['approvals', _w('the approval', 'godkännandet')]] },
  /* FILL IN ON THE PAPER, THE LEGORA WAY (owner's pick, 11 Nov 2026): the paper first, the form for what has no place on it */
  /* NEGOTIATE, THEN FILL IN (owner, 26 Nov 2026): our paper's answers once the redlines are settled, never a redline; their paper is theirs to fill */
  { k: 'fill', st: 'read', s: _w('the details owed on our paper, typed where they stand once the redlines are settled (signers too); the form for the rest', 'uppgifterna som saknas på vårt papper, skrivna där de står när ändringarna är klara (även undertecknare); formuläret för resten'),
    /* CHOOSE THE ROAD (owner picked "The Legora Way", 11 Nov 2026): filled in and nothing sent, the card asks how it goes out */
    a: [['document', _w('Enter → the next space; the last saves and goes back to the Dossier', 'Enter → nästa plats; den sista sparar och går tillbaka till dossiern')],
      ['share', _w('Choose the road → negotiate, or send for their mark-up or for signature', 'Välj väg → förhandla, eller skicka för deras ändringar eller för underskrift')]], d: ['document', 'sign'],
    p: [['approvals', _w('answer the approval', 'svara på godkännandet')], ['sign', _w('before you sign', 'innan du signerar')]] },
  { k: 'next', st: 'read', s: _w('the next steps on one contract', 'nästa steg på ett avtal'),
    a: [], d: ['document'], p: [['fill', _w('what is owed first', 'det som saknas först')]] },
  /* ---- NEGOTIATE ---- */
  { k: 'redline', st: 'nego', s: _w('their asks and your answers', 'deras önskemål och dina svar'),
    a: [['share', _w('Send all → the Send screen', 'Skicka alla → skicka-skärmen')]], d: ['document', 'history', 'negotiations'],
    p: [['share', _w('send the answers', 'skicka svaren')]] },
  /* OUR PAPER GOES OUT CLEAN THE FIRST TIME, AND THE CARD WAITS ON THEM (owner's picks "Said Once" and "The Legora
     Way", 12 Nov 2026): a first send of our paper folds our fixes in; after it the Dossier's card says who it waits on */
  { k: 'share', st: 'nego', s: _w('the letter and its walls; our paper goes out clean the first time', 'brevet och dess spärrar; vårt papper går ut rent första gången'),
    a: [['history', _w('Sent → the record written, said once', 'Skickat → posten skriven, sagt en gång')],
      ['document', _w('Sent → the card waits on them, Remind', 'Skickat → kortet väntar på dem, Påminn')]], d: ['redline', 'history', 'document'], p: [] },
  { k: 'negotiations', st: 'nego', s: _w('every live round', 'alla pågående rundor'),
    a: [['redline', _w('a row → its Redlines', 'en rad → dess ändringar')]], d: ['contracts', 'approvals', 'board'],
    p: [['redline', _w('the round that is your move', 'rundan där det är ditt drag')]] },
  /* ---- APPROVE & SIGN ---- */
  { k: 'approvals', st: 'sign', s: _w('decide and sign', 'besluta och signera'),
    a: [['sign', _w('Approve → Before you sign, for the signer', 'Godkänn → innan du signerar, för den som signerar')]], d: ['negotiations', 'contracts', 'calendar'],
    p: [['brief', _w('read the brief first', 'läs sammanfattningen först')]] },
  { k: 'sign', st: 'sign', s: _w('the one list, then the pad', 'den enda listan, sedan blocket'),
    a: [['history', _w('signed by all → the receipt, the seal, the copies sent', 'signerat av alla → kvittot, förseglingen, kopiorna skickade')], ['oblig', _w('then the duties found, to add', 'sedan pliktema som hittats, att lägga till')]],
    d: ['document', 'brief', 'approvals'], p: [['fill', _w('the blank that stops you', 'tomrummet som stoppar dig')]] },
  /* ---- LIVE ---- */
  { k: 'oblig', st: 'live', s: _w('what each side owes', 'vad varje sida är skyldig'),
    a: [], d: ['calendar', 'contracts', 'board'], p: [['oblig', _w('the late one: mark done or chase', 'den försenade: markera klar eller påminn')]] },
  { k: 'calendar', st: 'live', s: _w('agenda, week and horizon', 'agenda, vecka och horisont'),
    a: [], d: ['oblig', 'board'], p: [['oblig', _w('what is due this week', 'det som förfaller denna vecka')]] },
  { k: 'history', st: 'live', s: _w('the trail', 'spåret'),
    a: [], d: ['document', 'share'], p: [] },
  /* ---- THE BOOK ---- */
  { k: 'work', st: 'book', s: _w('what Jambo prepared, on the Board', 'det Jambo har förberett, på tavlan'),
    a: [['document', _w('a piece → where it lands', 'en del → där den landar')]], d: ['board', 'house'], p: [] },
  { k: 'explorer', st: 'book', s: _w('the map of the book', 'kartan över avtalsboken'),
    a: [], d: ['board', 'contracts'], p: [] },
  { k: 'contracts', st: 'book', s: _w('the list, by folder', 'listan, per mapp'),
    a: [['document', _w('a row → its Dossier', 'en rad → dess dossier')]], d: ['upload', 'draft', 'reads'],
    p: [['document', _w('the one that needs you', 'det som behöver dig')]] },
  { k: 'wall', st: 'book', s: _w('Contracts as cards', 'avtal som kort'),
    a: [['document', _w('a card pressed twice → its Dossier', 'ett kort två gånger → dess dossier')]], d: ['contracts', 'board'], p: [] },
  { k: 'list', st: 'book', s: _w('Contracts as a table', 'avtal som tabell'),
    a: [['document', _w('a row → its Dossier', 'en rad → dess dossier')]], d: ['contracts', 'wall'], p: [] },
  /* PARTIES, AS DRAWN (owner's yes, 19 Nov 2026): one list, the party's panel says its facts, contacts and agreements */
  { k: 'parties', st: 'book', s: _w('one list of the parties you hold paper with', 'en lista över parterna ni har avtal med'),
    a: [['contracts', _w('All its agreements → Contracts, narrowed to them', 'Alla dess avtal → Avtal, avgränsat till dem')],
      ['people', _w('Its contacts → People, narrowed to them', 'Dess kontakter → Personer, avgränsat till dem')]], d: ['contracts', 'people', 'explorer'], p: [] },
  { k: 'people', st: 'book', s: _w('the people, as a table; a party\'s contacts kept here', 'personerna, som tabell; en parts kontakter hålls här'),
    a: [['parties', _w('Party → its row on Parties', 'Part → dess rad under Parter')]], d: ['settings', 'contracts'], p: [] },
  { k: 'ourpaper', st: 'book', s: _w('templates and shelves', 'mallar och hyllor'),
    a: [['draft', _w('Use it → New agreement', 'Använd → nytt avtal')]], d: ['draft', 'standards', 'settings'], p: [] },
  /* STANDARDS, THE LADDER (owner's pick, 17 Nov 2026): its own page; a change waits for another admin's yes */
  { k: 'standards', st: 'book', s: _w('each standard as a ladder, and its departures', 'varje standard som en stege, och dess avvikelser'),
    a: [['document', _w('a departure → Open the paper', 'en avvikelse → Öppna pappret')]], d: ['ourpaper', 'approvals', 'settings'], p: [] },
  { k: 'mynotes', st: 'book', s: _w('your private notes', 'dina privata anteckningar'),
    a: [], d: ['calendar', 'approvals'], p: [] },
  /* THE NOTEBOOK (owner's pick, 23 Nov 2026): laws, our policies and research, kept for Jambo to quote */
  { k: 'notebook', st: 'book', s: _w('laws, our policies and research Jambo may quote', 'lagar, våra policyer och forskning som Jambo får citera'),
    a: [], d: ['handbook', 'standards', 'board'], p: [] },
  { k: 'reads', st: 'book', s: _w('Discover: ask every contract a question, the answers kept', 'Upptäck: ställ en fråga till varje avtal, svaren sparas'),
    a: [['contracts', _w('an answer → its words on the contract', 'ett svar → dess ord i avtalet')]], d: ['contracts', 'board', 'alertme'], p: [] },
  /* ALERT ME WHEN (owner's pick, 23 Nov 2026): every alert on a question; a hit lands on its contract */
  { k: 'alertme', st: 'book', s: _w('Discover\'s alerts: a new contract that answers your way', 'Upptäcks larm: ett nytt avtal som svarar som du valt'),
    a: [['document', _w('a hit → its words on the contract', 'en träff → dess ord i avtalet')]], d: ['reads', 'contracts'], p: [['document', _w('the newest hit not yet opened', 'den nyaste träffen som inte öppnats')]] },
  /* ---- THE HOUSE ---- */
  { k: 'settings', st: 'house', s: _w('the control room', 'kontrollrummet'),
    a: [], d: ['people', 'ourpaper', 'handbook'], p: [] },
  { k: 'house', st: 'house', s: _w('Jambo\'s agents and their office', 'Jambos agenter och deras kontor'),
    a: [], d: ['board', 'settings'], p: [] },
  { k: 'handbook', st: 'house', s: _w('how to do each thing', 'hur man gör varje sak'),
    a: [], d: ['board', 'settings', 'flowmap'], p: [] },
  { k: 'flowmap', st: 'house', s: _w('how every page reaches the next', 'hur varje sida når nästa'),
    a: [], d: ['board', 'handbook', 'guide'], p: [] },
  { k: 'brain', st: 'house', s: _w('the parts and how they connect', 'delarna och hur de hänger ihop'),
    a: [], d: ['settings', 'flowmap'], p: [] },
  { k: 'guide', st: 'house', s: _w('every page by stage, in the nav window in the middle', 'varje sida per steg, i navigeringsfönstret i mitten'),
    a: [], d: ['board', 'handbook', 'flowmap'], p: [] },
  { k: 'alerts', st: 'house', s: _w('the bell: what needs you', 'klockan: det som behöver dig'),
    a: [['document', _w('a row → where it waits', 'en rad → där den väntar')]], d: ['board', 'oblig', 'approvals'], p: [] },
  { k: 'activity', st: 'house', s: _w('what happened, in the side panel', 'vad som hänt, i sidopanelen'),
    a: [], d: ['history', 'board'], p: [] },
  { k: 'help', st: 'house', s: _w('an answer from the handbook', 'ett svar ur handboken'),
    a: [], d: ['handbook', 'guide'], p: [] },
  { k: 'back', st: 'house', s: _w('the one way back', 'den enda vägen tillbaka'),
    a: [], d: [], p: [] },
];
/* the spine every contract walks, drawn faintly when nothing is chosen */
const FLOW_SPINE = [['upload', 'document'], ['draft', 'document'], ['document', 'redline'], ['redline', 'share'], ['document', 'approvals'],
  ['approvals', 'sign'], ['sign', 'history'], ['sign', 'oblig'], ['oblig', 'calendar']];
const FLOW_DOORS_MAX = 5;
function flowMapRow(k){ return FLOW_MAP.find(r => r.k === k) || null; }

Object.assign(window, { FLOW_STAGES, FLOW_MAP, FLOW_SPINE, FLOW_DOORS_MAX, flowMapRow });
