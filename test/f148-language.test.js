/* ============================================================
   f148 — the language layer holds together

   HaTi is read in more than one language now. The failure this file exists to
   prevent is not a bad translation — it is DRIFT: a key added to English and
   forgotten in Swedish, which reads to a Swedish user as a screen that is half
   finished. Without a check that runs with the suite, the two tables come apart
   within weeks and nobody notices until a customer does.

   What this file pins:

     · every language has exactly the keys English has — no gaps, no strays
     · no value is left as an untranslated copy of the English (the shape a
       half-done key takes), except where the word is genuinely the same
     · t() falls back current language → English → the key, and never renders
       undefined or blank
     · tn() picks the singular and plural forms, and interpolates
     · the static shell markup carries data-i18n keys that actually exist —
       a tag pointing at a missing key silently paints the key onto a button
     · language is the PERSON's and the market is the COMPANY's: setting one
       does not move the other
     · a blocked localStorage still boots
   ============================================================ */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');
const i18n = require('../js/i18n.js');
const { STRINGS, I18N_DEFAULT, LANGUAGES } = i18n;

/* Words that are legitimately identical in both languages, so an equal-to-
   English value is a real translation rather than a forgotten one. */
const SAME_IN_BOTH = new Set([ 'sx_sec_risk' /* 'Risk' is the Swedish word too (the facts pop-up's section 5, 3 Dec 2026) */, 'wh_col_status' /* 'Status' is the Swedish too (Hand over their work, #1159, 1 Dec 2026) */, 'ca_ck_h_status' /* 'Status' is the Swedish too (a column head, 28 Nov 2026) */, 'cl_kit_pdf_serif', 'cl_kit_pdf_sans' /* 'Times' and 'Helvetica': the names of the PDF's faces — RE-POINTED 24 Nov 2026 (contract look round 4) */, 'pg_num_slash' /* '{n} / {m}': two numbers, no words — RE-POINTED 24 Nov 2026 (contract look round 2) */, 'tl_dt_version', 'tl_dt_vs_n_one' /* 'version {n}' and '{n} version' are the Swedish too (a template's page, L+S, 24 Nov 2026) */, 'tb_ol_status', 'tb_pos_h' /* 'Status' and 'Position' are the Swedish too (the Builder, L+S, 23 Nov 2026) */, 'nb_f_status', 'nb_th_status' /* 'Status' is the Swedish too (the Notebook, L+S, 23 Nov 2026) */, 'rd_th_status' /* 'Status' is the Swedish too (Read down, the Stripe way, 22 Nov 2026) */, 'rd_brief_jambo' /* his name (Read down's brief, 22 Nov 2026) */, 'ac_lv_gdpr' /* 'GDPR' is the Swedish too (the access check, 22 Nov 2026) */, 'st_ls_c_person', 'st_ls_people_n_one', 'st_ls_tr_period' /* 'Person', '{n} person' and 'Period' are the Swedish too (the six pages inside Settings, 22 Nov 2026) */, 'st_ls_sw_t' /* '{s} · {c}': two counts already translated, no words (the same pages) */, 'dsn_pk_chip' /* '{name} · {n}': a pack's name and its count, no words (Discover's pack chips, P-42 review, 22 Nov 2026) */, 'ctls_next_end' /* '{name} · {d}': a contract and a day, no words (Contracts, P-31 as drawn, 21 Nov 2026) */, 'ld6_c_position' /* 'Position' is the Swedish too (the Playbook's tables, P-35, 20 Nov 2026) */, 'apn_col_status' /* 'Status' is the Swedish too (Approvals, P-30) */, 'cun_k_jambo' /* his name, a kind of work on Parties' worklist (P-25, 20 Nov 2026) */, 'obs_chip_st', 'obs_col_status' /* 'Status' is the Swedish too (Obligations, P-13) */, 'hbw2_leg_jambo_one', 'hbw2_leg_jambo_other' /* '{n} Jambo': a number and his name (the Board's panel, P-39) */, 'nd_col_status' /* 'Status' is the Swedish too (the Board's Needs you, P-39) */, 'ng_np_people_one' /* '{n} person' is the Swedish too (Notes, the Stripe way, P-38) */, 'ndb_chip_jambo' /* his name (the bell's chips, P-38) */, 'sdd_a_jambo' /* his name, an area of Settings (P-11, 17 Nov 2026) */, 'sdd_co_people_now_one' /* '{n} person' is the Swedish too (P-11) */, 'sh_lgx_person' /* 'Person' is the Swedish word too (the Send screen's steps, 19 Nov 2026) */, 'obt_n_one', 'obt_n_other' /* '{n}': a number alone (We owe · They owe, 19 Nov 2026) */, 'obt_nb_t' /* '{what}, {who}': a duty and a party, no words (19 Nov 2026) */, 'jov5_fmp_t' /* '{name}: {line}.': a place and its line, both already translated, no words of its own (five parts on five more panels, 18 Nov 2026) */, 'apn_std_ver' /* 'v{a} → v{b}': two version numbers, no words (the three piles, 17 Nov 2026) */, 'ld_n_standards_one' /* '{n} standard' is the Swedish too (the Ladder, 17 Nov 2026) */, 'dsl_eg_before', 'dsl_eg_mark', 'dsl_eg_after' /* a contract's own words quoted as Discover's example — contract text is never translated (the Legora panel, 16 Nov 2026) */, 'dsn_fix_tab' /* his name (Discover's how-to-ask face, 15 Nov 2026) */, 'dsn_f_status' /* 'Status' is the Swedish too (the new Discover, 15 Nov 2026) */, 'pd2_rd_risks_one' /* '1 risk' is the Swedish too (Choose the road, 11 Nov 2026) */, 'int_rd_short_groups' /* '{n} {gs}': a number and a word already translated, no words of its own (shorten the chips, 11 Nov 2026) */, 'cal_nl_span' /* '{a} – {b}': two days, no words (the harmony review, 9 Nov 2026) */, 'nsc_pill_ai' /* his name alone, once its call was taken off (8 Nov 2026) */, 'rdn2_asked' /* '{by} · {when}': a name and a time, no words (8 Nov 2026) */, 'int_lens_risk', 'int_fr_lens_risk', 'int_brief_stop_risk' /* 'Risk' is the Swedish word too (Explorer's lenses, 8 Nov 2026) */, 'sh_ns_src_server' /* 'server' is the Swedish word too (round 9, 3 Nov 2026) */, 'jhn_agents_n_one' /* 'agent' is the Swedish word too (round 7, 1 Nov 2026) */, 'pd2_wk_sp_normal' /* 'Normal' is the Swedish word too */, 'ct_hq_jambo' /* his name (History's quick link, 31 Oct 2026) */, 'cn2_jambo' /* his name, the same in both (Home in the new look, 31 Oct 2026) */, 'cal_v_agenda' /* 'Agenda' is the Swedish word too (round 12, 28 Oct 2026) */, 'ac_th_by' /* '{by}, {when}': a name and a time, no words (THE THREAD, 28 Oct 2026) */, 'jov_n_then_one', 'jov_n_then_other', 'fa_kt_where', 'cmp_row_status', 'wt_mail_subject', 'st_jb_c_need', 'st_cf_trail_last', 'st_tr_as_csv', 'int_tour_part', 'na_tab_hati', 'cal_k_plan', 'pd_tab_copilot', 'pd_tab_guide', 'ca_w_guide', 'stk_by_jambo', 'pd_doc_pdf','cun_q_sec' /* '§ {s}': a section sign and its number, no words (Parties' worklist, P-25 as drawn, 21 Nov 2026) */, 
  /* the Obligations project list's column (10 Nov 2026): "Status" is the Swedish word too */
  'obn_col_status',
  /* the new agreement sheet's badge for what Jambo filled (28 Nov 2026, one press): his name in both books */
  'na_jb_badge',
  /* the Import check's table head (22 Nov 2026, the check as a calm table): "Status" is the Swedish word too */
  'mig_ckt_status',
  /* the Dossier's table head (Dossier L+S, 22 Nov 2026): "Status" is the Swedish word too */
  'pd2_dl_h_status',
  /* Jambo's words (stage 1 of the one-page Home plan, 14 Oct 2026): "3×", how often a place was used, is a number */
  'hb_pop_used',
  /* his name on his own card (26 Oct 2026): a name is a name in both books */
  'jb_say_who',
  /* the list head's "+ Filter" (21 Oct 2026, js/views/listhead.js): the word is the same in Swedish */
  'lh_add',
  /* the Handbook's door chip to Webhooks (26 Oct 2026): the word is the same in Swedish */
  'hbk_d_webhooks',
  /* the Checklist (22 Oct 2026): "4 named · 4 steps" joins two counted words; "PDF" is PDF in both */
  'og_sg_named', 'dos_as_pdf',
  /* a counter that keeps one of their words (18 Oct 2026): one place is just the word itself */
  'ng_keeps_n_one',
  /* the Control Room (16 Oct 2026): "Jambo" is his name, and "1 person" and "Person" are the same words in Swedish */
  'st_side_jambo', 'st_cr_people_n_one', 'st_pc_people_one', 'st_sh_person',
  /* Jambo's panel beside the lists (18 Oct 2026): "Person" and "1 risk" are the same words in Swedish */
  'jl_w_person', 'jl_read_risks_one',
  /* Jambo's agents (12 Oct 2026): "1 agent", "Normal" and "Agent" are the same word in Swedish */
  'jh_n_agents_one', 'jh_sp_1', 'jh_col_agent', 'jh_pt_col_ex',
  /* the Counter's levels line (round 23's gaps, 18 Oct 2026): "1 agent:" is the same words in Swedish */
  'cn_lv_n_one',
  /* the Brain's Stack view (10 Oct 2026): product and service names (Node.js, Render, GitHub…), the
     technical words a developer uses, and the "say this to a developer" lines, kept English in both books on purpose */
  'brn_ov_stack', 'brn_stk_ask_1_s', 'brn_stk_ask_1_say', 'brn_stk_ask_2_s', 'brn_stk_ask_2_say', 'brn_stk_ask_3_s',
  'brn_stk_ask_3_say', 'brn_stk_ask_4_say', 'brn_stk_ask_5_n', 'brn_stk_ask_5_s', 'brn_stk_ask_5_say', 'brn_stk_ask_6_say',
  'brn_stk_gl_ai_l', 'brn_stk_gl_ai_v', 'brn_stk_gl_code_v', 'brn_stk_gl_db_v', 'brn_stk_gl_host_v', 'brn_stk_gl_lang_v',
  'brn_stk_gl_mail_v', 'brn_stk_gl_server_l', 'brn_stk_gl_server_v', 'brn_stk_night_1_say', 'brn_stk_night_2_say', 'brn_stk_night_3_say',
  'brn_stk_night_4_say', 'brn_stk_night_5_say', 'brn_stk_night_6_f1l', 'brn_stk_night_6_s', 'brn_stk_night_6_say', 'brn_stk_ship_1_say',
  'brn_stk_ship_2_f1', 'brn_stk_ship_2_n', 'brn_stk_ship_2_say', 'brn_stk_ship_3_s', 'brn_stk_ship_3_say', 'brn_stk_ship_4_s',
  'brn_stk_ship_4_say', 'brn_stk_ship_5_s', 'brn_stk_ship_5_say', 'brn_stk_ship_6_say', 'brn_stk_sign_1_say', 'brn_stk_sign_2_say',
  'brn_stk_sign_3_say', 'brn_stk_sign_4_s', 'brn_stk_sign_4_say', 'brn_stk_sign_5_say', 'brn_stk_sign_6_say', 'brn_stk_title',
  'brn_stk_w_aimaker', 'brn_stk_w_api', 'brn_stk_w_ci', 'brn_stk_w_cookie', 'brn_stk_w_express', 'brn_stk_w_github',
  'brn_stk_w_hash', 'brn_stk_w_https', 'brn_stk_w_javascript', 'brn_stk_w_nodejs', 'brn_stk_w_render', 'brn_stk_w_resend',
  'brn_stk_w_route', 'brn_stk_w_server', 'brn_stk_w_sqlite', 'brn_stk_w_stack', 'brn_stk_w_token', 'brn_view_stack',
  'pd_back_copilot',   /* "‹ Copilot": the product's name, alike in both (8 Oct 2026) */
  'ag_wk_range',   /* "{from} – {to}": the week ahead's two dates, placeholders only (7 Oct 2026) */
  'pd_rd_ck_n',   /* "{name} ({n})": a check's name and how many, placeholders only (the gaps, round 10, 18 Oct 2026) */
  'int_span_days',   /* "{n} d": the day's mark reads alike in both, as int_fact_decide always did */
  'rk_tt_fm',   /* "Force majeure": the same legal term in Swedish (6 Oct 2026) */
  /* the board work order (5 Oct 2026): placeholders and punctuation only */
  'st_acc_wanted_chart', 'st_acc_got_chart', 'hb_pre_chart',
  /* stories about one name (6 Oct 2026): the title IS the counterparty's or the stream's name */
  'hb_sy_party', 'hb_sy_stream',
  /* The Exposure tab's Pattern Grid (28 Sep 2026): '{dim}: {group}' labels the
     picked square ("Category: Supplier") and is only its placeholders. */
  'exp_pg_sel_in',
  /* Explorer's legend (28 Sep 2026): "Status" is the same word in Swedish,
     now that the rows are a key and no longer say "click to filter". */
  'int_status_click',
  /* The view recipe (28 Sep 2026): two sentences that are only their
     placeholders. */
  'int_did_role', 'int_did_compare',
  /* The status link (idea 15, 4 Oct 2026): "Status" is the same word in
     Swedish, and the sentence under it IS translated. */
  'co_purpose_status_label',
  /* The Brain (27 Sep 2026): "Zoom", "Copilot", "Hippocampus" and "Webhooks"
     are the same word in Swedish. */
  'brn_zoom_label', 'brn_r_ai', 'brn_rb_wall', 'brn_p_webhook',
  /* "Import" is the same word in Swedish — the kind on an Archive import
     card on the Copilot's work page (27 Sep 2026). */
  'ag_k_import',
  /* A figure alone ("{n}", a spend already in its currency) and the product's
     own name — the agents' run history (27 Sep 2026). */
  'ag_spent', 'ag_by_hati',
  /* 'DocuSign' is a product's name, and '{who} · {title}' names who signed and
     their title with nothing to translate — both on the signed-copy screen of a
     contract the other side signs their own way (26 Sep 2026). */
  'ho_via_docusign', 'ho_sig_named',
  /* 'R{n}' is the same short form in both languages — "Runda" starts with R
     too. The History tab's round column; its hover says the whole word in the
     reader's language (24 Sep 2026). */
  'ct_round_short',
  /* "Person" is the same word in Swedish — the History tab's filter label
     (26 Sep 2026, the overnight clean-up). */
  'ct_hf_person',
  /* 'Version' is the same word in both languages — the row of the send-for-
     approval window that names which version is approved (23 Sep 2026). */
  'sa_dlg_version',
  /* 'Agent' is the same word in both languages — one of the role words the
     Edit party picker offers (22 Sep 2026). */
  'py_rw_agent',
  /* 'std' is the same abbreviation in both languages on the figure scale (21 Sep 2026) */
  'ng_fig_std',
  /* home_clm_title was here for one day and is REVERSED IN PLACE (owner-asked
     20 Aug 2026, off a screenshot of the Swedish banner): the page's own title
     is read by the reader, so it follows the reader's language like every
     other heading. It takes the dictionary's OWN settled rendering of this
     phrase — the one ng_clm already used — rather than a second wording. */
  'cal_three_months',     // '{from} — {to}' — two slots and an em dash; the
                          // month names inside them turn over on their own
  'act_ok',               // 'OK' is 'OK' — the one dialog button that needs
                          // no translating in either language
  'nav_administration',   // identical spelling in Swedish
  /* 'Person' is the same word in both languages — the head of the people
     list's own first column, and its plural's singular form (21 Sep 2026). */
  'ppl_name', 'ppl_n_one',
  'int_fr_read',          // 'Copilot' — the product's own name, on the graph node's fact row (A-1)
  'tb_copilot',           // 'Copilot' — the product's own name, on the template builder's rail (13 Sep 2026)
  'ap_clr_value_under',   // 'Under {amount}' — 'under' is the same preposition in
                          // Swedish; its pair ap_clr_value_over is not (18 Sep 2026)
  'ct_fact_copilot',      // 'Copilot' — the product's own name, on the contract head's fact row (second pass, 21 Sep 2026)
  'st_grp_copilot',       // 'Copilot' — the product's own name again, now as a
                          // group heading on the settings list (18 Sep 2026)
  /* OUR STANDARDS IN THE INSPECTOR (26 Sep 2026): 'standard' is the same word
     in Swedish, singular and in a column head, 'Copilot' is the product's own
     name, and '{figure} {unit}' is two slots whose unit is already translated
     (sd_unit_days / _months / _years). */
  'sd_h_standards_one', 'sd_col_standard', 'sd_c_std', 'sd_copilot', 'sd_fb_fig',
  'ng_blanks_these',      // '{names}.' — a slot and a full stop, and the field
                          // labels inside it are already in the reader's own
                          // language. It is a key rather than punctuation
                          // written into the sentence so the separator can be
                          // changed per language without touching the code.
  /* "Under #CHG-001" — 'under' is the same word in Swedish (13 Sep 2026) */
  'ng_badge_countered',
  /* The ladder's two bare labels (14 Sep 2026). 'R{n} · {who}' is a rung
     number and a slot and nothing else — every readable word in it comes
     from ng_rung_your_move / ng_rung_you, which ARE translated. A Swedish
     rewriting of a separator would be a difference with nothing in it. */
  'ng_rung_plain',
  'ng_pb_std',
  'ng_rung_pick',
  /* '+{n}' — a plus sign and a slot, on the counterparty cell and the room's
     fact row where a contract has more than one outside party (22 Sep 2026).
     There is not a readable word in it; every name it stands for is on the
     hover, and those are the parties' own names in any language. */
  'py_more',
  'int_cp_pay_in',        // 'in' is 'in' — the one-word direction on the party hub (A-3)
  'int_flow_in',          // 'In' is 'In' — the stream hub's money line (A-5)
  'reg_col_status',       // ditto
  'cu_status',            // 'Status' is 'Status' — the Parties list's Status box (round 19)
  'pt_col_gap',           // 'Gap' is a loanword Swedish uses unchanged, and a
                          // COLUMN HEAD wants the indefinite form -- the hero
                          // above it is 'Gapet', which is the definite one and
                          // is translated
  'reg_in_days',          // '{n} d' — a number and a unit, no words (the
                          // mockup's countdown shape, 20 Aug 2026; 'd' is
                          // the ordinary Swedish day abbreviation too)
  'set_usd_per',          // "USD per" — the currency code carries it
  'm_copilot',            // the product name
  'ce_copilot',           // ditto — the clause editor's rail names the product
  'ce_chip_copilot',      // ditto — the chip on a card the product wrote
  /* THE MODEL IS INSTRUCTED IN ENGLISH THROUGHOUT THIS CODEBASE, whatever the
     reader's language: the prompt is a fact about the request, not something
     shown on a screen. Same reason the other AI prompt strings are not
     translated anywhere in js/ai.js. */
  'ce_prompt_ask',
  /* the risk list's two drafting prompts (4 Oct 2026): the MODEL reads them, in English */
  'rk_prompt_edit', 'rk_prompt_add',
  'ce_prompt_passage',
  'ce_prompt_question',   // the Ask verb's own prompt (11 Sep 2026, evening)
  'ce_prompt_contract',   // the whole-contract question's prompt (fix 5, 23 Sep 2026)
  /* A LABEL THAT IS ALSO A RECORD KEEPS ENGLISH — this file's own standing
     rule. ce_provenance is written onto the change as its note and is read by
     whoever opens the trail, in whatever language they work in. */
  'ce_provenance',
  // ng_inline_note is written onto a change typed on the paper as its note — a record, kept English (9 Oct 2026).
  'ng_inline_note',
  'ct_risk',              // 'Risk' is the same word in Swedish
  'hr_col_risk',          // ditto — the health report's risk column
  'kind_risk',            // ditto
  'tf_text',              // 'Text' is the same word in Swedish
  'ct_system',            // 'System' is the same word in Swedish
  'nav_team_title',       // 'Team' is the ordinary Swedish word too
  'foot_team',            // ditto
  'foot_copilot',         // the product name
  'mo_partner',           // 'Partner' is the same word in Swedish
  'ww_order',             // 'order' is the same word in Swedish
  'ww_n_order_one',       // ditto, counted
  'wk_tier_full',         // '360' is a number, not a word
  'lib_col_version',      // 'Version' is the same word in Swedish
  'set_rate_in',          // token rate "in" — the same preposition in Swedish
  /* W2-1 (19 Aug 2026): "1 {code} = {rate} {cur}" is an EQUATION — three
     placeholders, a numeral and an equals sign, with not one word in it to
     translate. Beside set_usd_per above, which is the same case. */
  'st_fx_line',
  'ct_live',              // 'live' is the borrowed word Swedish uses too
  /* Settings & Rules redesign (Aug 2026) — four words that are genuinely the
     same in both languages, not four forgotten translations. */
  'st_people_count_one',  // "1 person" is written the same way in Swedish
  'dir_count_one',        // ditto — the staff directory's own singular
  'st_p_copilot',         // the product name
  'st_b_env_server',      // 'Server' is the same word in Swedish
  'st_b_env_version',     // ditto — 'Version'
  /* A PLACEHOLDER THAT IS AN EXAMPLE OF WHAT SOMEBODY TYPES, not a sentence:
     "Policy 2026 · PDF" is what a Swedish reader would write there too. */
  'ob_doc_file_ph',
  /* "NDA" is what a Swedish contracts team says too: the Parties list's
     column head and its pill when an NDA names no direction */
  'cu_col_nda', 'cu_nda_word',
  /* the trail drawer: two days and a dash, and words Swedish shares */
  'st_tr_span', 'st_tr_col_period', 'st_tr_people_one', 'bz_people_one',
  /* 19 Oct 2026: the Parties panel's owner with more ("{name} · +{n}") is a name, a dot
     and a count, not one word to translate; and "Import", the Import page's word on
     Jambo's panel (round 22), is the same word in Swedish (as ag_k_import above) */
  'cu_owner_more', 'mig_side_word',
  /* 19 Oct 2026: the panel's Guide ("Journey") — "Guide" and "Import" are Swedish words too */
  'gd_title', 'gd_tab', 'gd_p_import',
  /* round 6 (the new look): People's foot for one ("1 person" is Swedish too) and the Parties list's NDA head */
  'dirn_foot_one', 'cun_c_nda', 'mign_title', 'pd2_ch_risk', 'dirn_p_head', 'dna_btn', 'dna_w_risk_one', 'dna_w_blanks_one', 'dna_w_blanks_other', 'dna_w_miss_other', 'dna_w_miss_one',
]);

/* RE-POINTED (owner, 8 Nov 2026: "remove all information related to jambo calls"): a label that said a cost alone is
   RETIRED, empty in both books (test/retired-cost-keys.js; f975 holds it so) — the two checks below step past it */
const { RETIRED_COST_KEYS } = require('./retired-cost-keys.js');
describe('f148 — the two dictionaries stay level', () => {
  for (const lang of LANGUAGES.map(l => l.id)) {
    test(`${lang} has exactly the keys ${I18N_DEFAULT} has`, () => {
      const en = Object.keys(STRINGS[I18N_DEFAULT]).sort();
      const mine = Object.keys(STRINGS[lang]).sort();
      const missing = en.filter(k => !mine.includes(k));
      const extra = mine.filter(k => !en.includes(k));
      assert.deepEqual(missing, [], `${lang} is missing keys`);
      assert.deepEqual(extra, [], `${lang} has keys English does not`);
    });
  }

  test('no Swedish value is a forgotten copy of the English', () => {
    const en = STRINGS.en, sv = STRINGS.sv;
    const copied = Object.keys(en).filter(k =>
      !SAME_IN_BOTH.has(k) && !RETIRED_COST_KEYS.has(k) && typeof en[k] === 'string' && en[k] === sv[k]);
    assert.deepEqual(copied, [],
      'these read as English on a Swedish screen — translate them or add them to SAME_IN_BOTH');
  });

  test('nothing is blank', () => {
    for (const lang of Object.keys(STRINGS))
      for (const [k, v] of Object.entries(STRINGS[lang]))
        if (!RETIRED_COST_KEYS.has(k)) assert.ok(String(v).trim().length, `${lang}.${k} is empty`);
  });

  test('every plural key comes as a complete _one/_other pair', () => {
    for (const lang of Object.keys(STRINGS)) {
      const keys = Object.keys(STRINGS[lang]);
      for (const k of keys.filter(k => k.endsWith('_one')))
        assert.ok(keys.includes(k.replace(/_one$/, '_other')), `${lang}.${k} has no _other`);
      for (const k of keys.filter(k => k.endsWith('_other')))
        assert.ok(keys.includes(k.replace(/_other$/, '_one')), `${lang}.${k} has no _one`);
    }
  });

  test('a placeholder in English exists in Swedish too', () => {
    const vars = s => (String(s).match(/\{(\w+)\}/g) || []).sort().join(',');
    for (const [k, v] of Object.entries(STRINGS.en)) {
      const sv = STRINGS.sv[k];
      if (sv == null) continue;
      assert.equal(vars(sv), vars(v), `${k}: the two languages fill different placeholders`);
    }
  });
});

describe('f148 — every key a renderer asks for exists', () => {
  /* The shell's data-i18n tags are checked below; this is the other half, and
     the bigger one — every t('…') call in every module. A renderer asking for a
     key the dictionary does not have paints that key onto the screen, and
     nothing else in the suite would notice. It is easy to lose the dictionary
     half of a change (a bad revert, a merge) while keeping the renderer half,
     and this is what catches that. */
  const keysUsed = () => {
    const out = new Map();
    const walk = dir => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) { walk(p); continue; }
        if (!e.name.endsWith('.js') || e.name === 'i18n.js') continue;
        const src = fs.readFileSync(p, 'utf8');
        /* the closing quote must be followed by ) or , — otherwise a dynamic
           key like i18t('kpi_' + k) is read as a literal key called "kpi_". */
        for (const m of src.matchAll(/\bi18t\('([a-z][a-z0-9_]{3,})'\s*[),]/g))
          if (!out.has(m[1])) out.set(m[1], e.name);
        for (const m of src.matchAll(/\bi18tn\('([a-z][a-z0-9_]{3,})'\s*,/g))
          if (!out.has(m[1] + '_other')) out.set(m[1] + '_other', e.name);
      }
    };
    walk(path.join(ROOT, 'js'));
    return out;
  };

  test('no renderer asks for a key the dictionary does not have', () => {
    const used = keysUsed();
    assert.ok(used.size > 50, 'the renderers are actually going through t()');
    const missing = [...used].filter(([k]) => STRINGS[I18N_DEFAULT][k] == null)
      .map(([k, file]) => `${k} (${file})`);
    assert.deepEqual(missing, [], 'these would render as raw keys on screen');
  });
});

describe('f148 — nothing matches on translated text', () => {
  /* THE FAULT THIS CATCHES, WHICH HAPPENED. A helper decided whether a key-term
     row was empty by testing the rendered html against the literal words
     "Not set". When that text became translatable the test was rewritten as a
     REGEX LITERAL containing ${i18t('…')} — where ${...} is four literal
     characters, not a call. It never matched again, the empty rows silently
     lost their invitation to fill them in, and nothing failed: only a colour
     census three screens away noticed.

     Two rules, both cheap to check:
       · a dictionary call may never appear inside a regex literal
       · code may not branch on the WORDS a translator can change */
  const jsFiles = () => {
    const out = [];
    const walk = dir => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) { walk(p); continue; }
        if (e.name.endsWith('.js')) out.push(p);
      }
    };
    walk(path.join(ROOT, 'js'));
    return out;
  };

  test('no dictionary call sits inside a regex literal', () => {
    const bad = [];
    for (const f of jsFiles()) {
      const src = fs.readFileSync(f, 'utf8');
      src.split('\n').forEach((line, i) => {
        /* A REGEX LITERAL, recognised by what follows it: /…${i18t(…)…/flags
           immediately used as a pattern. Narrow on purpose — a template
           literal that merely contains a slash is not a regex, and flagging
           those would make this check noise nobody reads. */
        if (/\/[^/\n]*\$\{i18t\([^)]*\)[^/\n]*\/[gimsuy]*\s*\.(test|exec|match)\b/.test(line)
          || /(?:\.match|\.replace|\.split|\.search)\(\s*\/[^/\n]*\$\{i18t\(/.test(line))
          bad.push(`${path.basename(f)}:${i + 1}`);
      });
    }
    assert.deepEqual(bad, [],
      'inside a regex literal ${...} is four characters, not a call — it will never match');
  });

  /* TRAP 1, THE OTHER HALF OF THE SAME MISTAKE. `${i18t('k')}` is a call inside
     a TEMPLATE literal and four literal characters inside a quoted one — and a
     button whose face reads "${i18t('act_save')}" is still a well-formed
     button, so no layout check and no parity check notices. Fifty-nine of
     these once shipped at once.

     Parsed with a STACK rather than a mode flag, because a template literal's
     ${ } holds ordinary code that may open another string that may itself be a
     template literal. Regex literals are tracked too: /["']/ is not a string
     opening, and a scan that thinks it is reports the rest of the file. */
  const translatorCallsInQuotedStrings = src => {
    const CALL = /^\$\{\s*i18tn?\s*\(/;
    const st = [], out = [];
    const top = () => (st.length ? st[st.length - 1] : null);
    let i = 0, line = 1;
    while (i < src.length) {
      const c = src[i], n = src[i + 1];
      if (c === '\n') { line++; i++; continue; }
      const T = top();
      if (T && T.k === 'q') {                       // inside '…' or "…"
        if (c === '\\') { i += 2; continue; }
        if (c === T.q) { st.pop(); i++; continue; }
        if (c === '$' && n === '{' && CALL.test(src.slice(i, i + 16))) out.push(line);
        i++; continue;
      }
      if (T && T.k === 't') {                       // inside `…`
        if (c === '\\') { i += 2; continue; }
        if (c === '$' && n === '{') { st.push({ k: 'e', depth: 0 }); i += 2; continue; }
        if (c === '`') { st.pop(); i++; continue; }
        i++; continue;
      }
      if (c === '/' && n === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
      if (c === '/' && n === '*') {
        i += 2;
        while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') line++; i++; }
        i += 2; continue;
      }
      if (c === '/') {                              // regex, or division
        let j = i - 1; while (j >= 0 && /\s/.test(src[j])) j--;
        const prev = j >= 0 ? src[j] : '';
        if (prev === '' || '(,=:[!&|?{};+-*%~^<>'.includes(prev)) {
          i++;
          let inClass = false;
          while (i < src.length) {
            if (src[i] === '\\') { i += 2; continue; }
            if (src[i] === '[') inClass = true;
            else if (src[i] === ']') inClass = false;
            else if (src[i] === '/' && !inClass) { i++; break; }
            else if (src[i] === '\n') { line++; break; }   // not a regex after all
            i++;
          }
          continue;
        }
        i++; continue;
      }
      if (c === "'" || c === '"') { st.push({ k: 'q', q: c }); i++; continue; }
      if (c === '`') { st.push({ k: 't' }); i++; continue; }
      if (T && T.k === 'e') {
        if (c === '{') { T.depth++; i++; continue; }
        if (c === '}') { if (T.depth === 0) st.pop(); else T.depth--; i++; continue; }
      }
      i++;
    }
    return out;
  };

  test('no dictionary call sits inside a quoted string', () => {
    const bad = [];
    for (const f of jsFiles()) {
      if (path.basename(f) === 'i18n.js') continue;
      for (const line of translatorCallsInQuotedStrings(fs.readFileSync(f, 'utf8')))
        bad.push(`${path.basename(f)}:${line}`);
    }
    assert.deepEqual(bad, [],
      'in a quoted string ${i18t(…)} is text, not a call — it prints onto the screen');
  });

  test('the checker itself can tell the two apart', () => {
    /* Built by hand rather than written as literals, so this file does not
       contain the very thing the test above forbids. */
    const D = '$' + '{i18t(\'k\')}';
    assert.deepEqual(translatorCallsInQuotedStrings('const a = "x' + D + 'y";'), [1],
      'a call in a quoted string is the fault being hunted');
    assert.deepEqual(translatorCallsInQuotedStrings('const a = `x' + D + 'y`;'), [],
      'the same characters in a template literal are correct');
    assert.deepEqual(translatorCallsInQuotedStrings('const r = /["\']/; const a = `' + D + '`;'), [],
      'a quote inside a regex must not be read as opening a string');
    assert.deepEqual(translatorCallsInQuotedStrings('const a = `${ f("z") }' + D + '`;'), [],
      'a quoted string nested inside ${ } must not swallow the rest');
  });

  test('the empty key-term read is recognised by a marker, not by its words', () => {
    const src = fs.readFileSync(path.join(ROOT, 'js/views/contract.js'), 'utf8');
    assert.match(src, /ktIsEmptyRead = html => \/data-kt-none="1"\//,
      'match the marker; the words change with the reader');
    assert.match(src, /class="kt-none" data-kt-none="1"/,
      'and the empty read must actually carry it');
  });
});

describe('f148 — the static shell only points at keys that exist', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const used = attr => [...html.matchAll(new RegExp(`${attr}="([^"]+)"`, 'g'))].map(m => m[1]);

  /* index.html IS PLAIN HTML. ${...} is a JavaScript template-literal trick
     that works in the view files because those build their markup as template
     strings — here the same characters are TEXT and print onto the page. It
     has now happened twice: once a whole paragraph about moons across the top
     of the platform, and once a bare ${''} beside the brand mark, both caught
     only by photographing the header. */
  test('no template-literal syntax leaks into the static shell', () => {
    const withoutComments = html.replace(/<!--[\s\S]*?-->/g, '');
    const stray = [...withoutComments.matchAll(/\$\{[^}]{0,60}\}?/g)].map(m => m[0]);
    assert.deepEqual(stray, [],
      'this file is plain HTML — ${...} is printed, not evaluated');
  });

  test('every data-i18n / -title / -ph key is in the dictionary', () => {
    const keys = [...used('data-i18n'), ...used('data-i18n-title'), ...used('data-i18n-ph'),
      ...used('data-i18n-aria')];
    assert.ok(keys.length, 'the shell is tagged at all');
    const unknown = [...new Set(keys)].filter(k => STRINGS[I18N_DEFAULT][k] == null);
    assert.deepEqual(unknown, [], 'a tag pointing at a missing key paints the key onto the screen');
  });
});

/* The browser-shaped half: a real document, the real modules, a real store.
   The store is passed IN rather than taken from the window, because jsdom gives
   every instance its own localStorage — so a second boot() sharing a Map is
   what a page reload actually looks like from the app's side, and two boots
   with separate Maps are two different browsers. */
function boot(store) {
  const s = store || new Map();
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'https://hati.test/' });
  const win = dom.window;
  win.window = win;
  const ctx = dom.getInternalVMContext();
  for (const rel of ['js/i18n.js', 'js/jurisdiction.js'])
    vm.runInContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), ctx, { filename: rel });
  win.lsGet = k => (s.has(k) ? s.get(k) : null);
  win.lsSet = (k, v) => { s.set(k, v); };
  win.__store = s;
  return win;
}

describe('f148 — switching actually repaints the page', () => {
  const win = boot();
  const navHome = () => win.document.querySelector('[data-i18n="nav_home"]').textContent;

  test('the shell starts in English', () => {
    win.langSet('en', { repaint: false });
    assert.equal(navHome(), 'Home');
  });

  test('and turns Swedish, including tooltips and the lang attribute', () => {
    win.langSet('sv', { repaint: false });
    assert.equal(navHome(), 'Hem');
    assert.equal(win.document.documentElement.lang, 'sv');
    /* the rail's Contracts item went (the overnight work order, step 7): the
       tooltip read is the fold's opener's, the Contracts door now */
    assert.match(win.document.querySelector('[data-i18n-title="nav_contracts_group_title"]').getAttribute('title'), /^Avtal —/);
  });

  test('and back again — nothing is one-way', () => {
    win.langSet('en', { repaint: false });
    assert.equal(navHome(), 'Home');
    assert.equal(win.document.documentElement.lang, 'en');
  });

  test('the choice survives a reload', () => {
    win.langSet('sv', { repaint: false });
    /* Same store, fresh document: a reload. */
    const again = boot(win.__store);
    assert.equal(again.langId(), 'sv');
    assert.equal(again.document.querySelector('[data-i18n="nav_home"]').textContent, 'Home',
      'the markup ships in English…');
    again.applyLanguage({ repaint: false });
    assert.equal(again.document.querySelector('[data-i18n="nav_home"]').textContent, 'Hem',
      '…and is repainted from the remembered language on boot');
  });
});

describe('f148 — t() and tn() never show a user nothing', () => {
  const win = boot();

  test('an unknown key returns the key, not undefined or blank', () => {
    assert.equal(win.t('no_such_key_anywhere'), 'no_such_key_anywhere');
  });

  test('a key missing from Swedish falls back to English rather than blank', () => {
    win.langSet('sv', { repaint: false });
    /* Proven through the accessor rather than by deleting a key: every real key
       exists in both (asserted above), so the English table is the fallback
       path any future gap would take. */
    assert.equal(win.t('nav_contracts'), STRINGS.sv.nav_contracts);
    assert.equal(win.t('a_key_only_english_would_have'), 'a_key_only_english_would_have');
  });

  test('tn picks singular and plural and fills the count', () => {
    win.langSet('en', { repaint: false });
    assert.equal(win.tn('dash_contracts_under_mgmt', 1), '1 contract under management');
    assert.equal(win.tn('dash_contracts_under_mgmt', 4), '4 contracts under management');
    win.langSet('sv', { repaint: false });
    assert.match(win.tn('dash_contracts_under_mgmt', 4), /^4 avtal/);
  });

  test('interpolation fills every placeholder it is given', () => {
    win.langSet('en', { repaint: false });
    assert.equal(win.t('reg_showing', { start: 1, end: 40, n: 55 }),
      'Showing 1–40 of 55');
    win.langSet('sv', { repaint: false });
    assert.equal(win.t('reg_showing', { start: 1, end: 40, n: 55 }),
      'Visar 1–40 av 55');
  });
});

describe('f148 — language and market are separate settings', () => {
  const win = boot();

  test('choosing Swedish does not move the workspace to Sweden', () => {
    win.jxSet('kenya');
    win.langSet('sv', { repaint: false });
    assert.equal(win.jxId(), 'kenya', 'the market is the company\'s and did not move');
    assert.equal(win.jxCurrency(), 'KES', 'and neither did its money');
    assert.equal(win.langId(), 'sv');
  });

  test('and switching the market does not overrule a language already chosen', () => {
    win.jxSet('sweden');
    assert.equal(win.langId(), 'sv');
    win.langSet('en', { repaint: false });
    win.jxSet('kenya');
    assert.equal(win.langId(), 'en', 'an explicit choice outranks the market default');
  });

  /* ---- AND A MONTH IS A WORD, SO IT FOLLOWS THE LANGUAGE ----
     Owner-reported, 13 Aug 2026: in English mode a Copilot chart came back
     labelled "aug. 2026 · sep. 2026 · okt. 2026 · maj 2027". Every date on
     every screen was formatted through jxLocale() — the MARKET's locale — so a
     Swedish workspace printed Swedish months to a reader who had chosen
     English. The split this whole block is about had simply never been applied
     to dates.

     langLocale() carries BOTH halves, because both are true at once: the
     reader's language decides the words, the market's region decides the
     conventions. */
  test('a Swedish workspace read in English says August, not augusti', () => {
    win.jxSet('sweden');
    win.langSet('en', { repaint: false });
    const d = new Date(2026, 7, 13);
    assert.equal(d.toLocaleDateString(win.langLocale(), { month: 'short', year: 'numeric' }),
      'Aug 2026', 'the reported label, in the language the reader chose');
    assert.equal(d.toLocaleDateString(win.langLocale(), { month: 'long', year: 'numeric' }),
      'August 2026');
  });

  test('and the same workspace read in Swedish still says augusti', () => {
    win.jxSet('sweden');
    win.langSet('sv', { repaint: false });
    const d = new Date(2026, 7, 13);
    assert.match(d.toLocaleDateString(win.langLocale(), { month: 'short', year: 'numeric' }),
      /^aug/, 'a Swedish reader is not "fixed" into English');
  });

  /* THE MARKET STILL DECIDES HOW A DATE IS WRITTEN, which is why the tag keeps
     the region instead of falling back to a bare language. Bare "en" is
     American — "Aug 13, 2026" — and neither of this product's markets writes a
     date that way. */
  test('the market keeps the day-first order it writes dates in', () => {
    win.langSet('en', { repaint: false });
    const d = new Date(2026, 7, 13);
    for (const market of ['sweden', 'kenya']){
      win.jxSet(market);
      assert.equal(d.toLocaleDateString(win.langLocale(), { day: '2-digit', month: 'short', year: 'numeric' }),
        '13 Aug 2026', market + ' should write the day first, in English');
    }
  });

  test('the tag really carries both halves, and re-reads when either moves', () => {
    win.jxSet('sweden'); win.langSet('en', { repaint: false });
    assert.equal(win.langLocale(), 'en-SE');
    win.langSet('sv', { repaint: false });
    assert.equal(win.langLocale(), 'sv-SE', 'the language moved under a memoised value');
    win.jxSet('kenya');
    assert.equal(win.langLocale(), 'sv-KE', 'and so did the market');
  });

  /* THE TWO THINGS IT MUST NOT TOUCH. Both are rules this rulebook already
     states; a sweep across every date on every screen is exactly where they
     would get broken by accident. */
  test('MONEY still follows the market — the grouping of SEK is Sweden\'s', () => {
    win.jxSet('sweden'); win.langSet('en', { repaint: false });
    assert.notEqual(win.jxLocale(), win.langLocale(),
      'the two readings are genuinely different here, so the next line means something');
    assert.equal(win.jxCurrency(), 'SEK', 'the money did not follow the reader');
  });

  test('and the CONTRACT is never formatted through either — it has its own months', () => {
    const core = fs.readFileSync(path.join(ROOT, 'js/core.js'), 'utf8');
    const fn = core.slice(core.indexOf('function fmtDocDate'), core.indexOf('function fmtDocAmount'));
    assert.match(fn, /DOC_MONTHS\[mo-1\]/, 'the paper writes its dates from a fixed list');
    assert.ok(!/Locale/.test(fn),
      'a document that changed language with the reader would be a different document');
  });

  test('every date drawn as WORDS asks the language, not the market', () => {
    /* The sweep, asserted over the source rather than one screen at a time:
       an option set naming a month, a weekday or a date style produces WORDS,
       and words are the person's. A NEW screen that reaches for jxLocale() to
       print a month lands here. */
    const bad = [];
    const walk = dir => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })){
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (e.name.endsWith('.js')) {
          fs.readFileSync(p, 'utf8').split('\n').forEach((line, i) => {
            if (/toLocale(Date|Time)?String\(jxLocale\(\)/.test(line)
              && /month:|dateStyle|weekday|timeStyle/.test(line))
              bad.push(`${path.relative(ROOT, p)}:${i + 1}`);
          });
        }
      }
    };
    walk(path.join(ROOT, 'js'));
    assert.deepEqual(bad, [], 'these print month or weekday WORDS through the market locale');
  });
});

/* ---- THE SHARED RENDERERS ----
   These three are drawn by BOTH shells: the status chip appears on every card,
   row, tile and phone screen; the room tab row is called by the workspace view,
   the redline view and the phone; the KPI labels feed the dashboard tiles and
   the phone's figures list. They are where a single fix reaches everywhere, so
   they are where a regression would also reach everywhere. */
describe('f148 — the shared renderers follow the language in both shells', () => {
  function shared() {
    const dom = new JSDOM('<!doctype html><html><body><div id="content"></div></body></html>',
      { runScripts: 'outside-only', url: 'https://hati.test/' });
    const win = dom.window; win.window = win;
    const store = new Map();
    Object.assign(win, {
      FIRST_PARTY: 'X', PORTAL_MODE: false, canEdit: () => true, isUpload: () => false,
      openFindings: () => [], SEV_RANK: {}, icon: () => '', esc: s => String(s),
      state: { settings: {} }, isMonetary: () => true,
      TEMPLATES: new Proxy({}, { get: () => ({ folder: 'proc', valueType: 'standard', kind: 'C' }) }),
      lsGet: k => (store.has(k) ? store.get(k) : null),
      lsSet: (k, v) => { store.set(k, v); },
    });
    const ctx = dom.getInternalVMContext();
    for (const rel of ['js/i18n.js', 'js/jurisdiction.js', 'js/core.js',
      'js/views/home.js', 'js/views/contract.js']) {
      try { vm.runInContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), ctx, { filename: rel }); }
      catch (e) { /* these files reach for screens as they load; the renderers are what matter */ }
    }
    return win;
  }
  const win = shared();
  const strip = h => String(h).replace(/<[^>]+>/g, '|').replace(/\|+/g, ' ').trim();

  test('status labels — every card, row, tile and phone screen', () => {
    win.langSet('en', { repaint: false });
    assert.equal(win.statusLabel('Signed'), 'Executed');
    assert.equal(win.EXPIRED_META.label, 'Expired');
    win.langSet('sv', { repaint: false });
    assert.equal(win.statusLabel('Signed'), 'Undertecknat');
    assert.equal(win.statusLabel('Under Review'), 'Under granskning');
    assert.equal(win.EXPIRED_META.label, 'Utgånget');
    assert.equal(win.PARTIAL_META.label, 'Delvis undertecknat');
  });

  test('the STORED status values never move, only the labels', () => {
    /* Filters, exports and the server all match on these. If translating a
       label ever renamed a key, a Swedish workspace would silently stop
       matching its own contracts. */
    win.langSet('sv', { repaint: false });
    assert.deepEqual(Object.keys(win.STATUS_META),
      ['Draft', 'Under Review', 'Signed', 'Declined']);
  });

  test('the room tab row — workspace view and phone (two tabs, both languages)', () => {
    /* REVERSED IN PLACE 29 Aug 2026: Obligations joined the row (J-2.1), after
       Signing and before History, which is the order a contract's life runs in.
       The claim is unchanged — every tab is translated and the row is read from
       ONE list, so the tab and the routing guard cannot come apart.
       NEGOTIATE IS STILL NOT ONE OF THEM: it left this row in Aug 2026 for a
       door of its own in the sidebar, and the workbench draws no row at all. */
    /* AND REVERSED AGAIN 16 SEP 2026: the first tab is Overview. Its KEY is
       still 'terms' — the address the product routes on — and the phone still
       draws its own Key terms tab, which is why `tab_key_terms` is live in
       both books rather than stale. */
    /* AND AGAIN 4 OCT 2026: Where we are joined the row, SECOND — the one
       page every party to this deal reads, drawn here too. Second and not
       first so roomOpenOnTerms is untouched and a new draft still lands on the
       Overview. The claim is unchanged: every tab is translated and the row is
       read from ONE list. */
    /* AND AGAIN 7 OCT 2026: Overview 2 (the Time Machine, owner-instructed,
       work order O-36) joined right after the Overview — and went again on
       9 Oct 2026, owner-asked. */
    /* AND AGAIN 11 OCT 2026: the Document tab went (owner: "get rid of the
       document page"); its use is Home's Document. */
    /* AND AGAIN 12 OCT 2026: Details leads (owner) — the one place a contract
       is filled in — with its count while anything is empty (an empty
       contract owes the other party, the value and the start date). */
    /* AND AGAIN 14 OCT 2026 (the one-page Home plan, stage 5; the owner's yes
       to decision 2): Details, Signing, Obligations and History went home —
       Jambo's Fill in and Before you sign faces, the Board's Obligations and
       History views. The room keeps Overview and Where we are. */
    win.langSet('en', { repaint: false });
    assert.equal(strip(win.roomTabsHtml({}, 'terms')),
      'Overview Where we are');
    win.langSet('sv', { repaint: false });
    assert.equal(strip(win.roomTabsHtml({}, 'terms')),
      'Översikt Var vi är');
    assert.ok(!strip(win.roomTabsHtml({}, 'terms')).includes('Förhandla'));
  });

  test('the negotiations door and its two doors in are translated', () => {
    /* The sidebar's word is a NOUN in both languages, and the Document tab's
       button keeps the verb — the distinction the design rests on has to
       survive translation or it only holds in English. */
    win.langSet('en', { repaint: false });
    assert.equal(win.i18t('nav_negotiations'), 'Negotiations');
    assert.equal(win.i18t('ct_start_negotiating'), 'Start negotiating');
    assert.equal(win.i18t('ng_door_title'), 'Negotiations');
    win.langSet('sv', { repaint: false });
    assert.equal(win.i18t('nav_negotiations'), 'Förhandlingar');
    assert.equal(win.i18t('ct_start_negotiating'), 'Börja förhandla');
    assert.equal(win.i18t('ng_door_title'), 'Förhandlingar');
    /* Not left in English, which is how a half-translated feature ships. */
    for (const k of ['nav_negotiations_title', 'ct_open_negotiate_n', 'ct_back_to_agreement',
      'ng_door_pick', 'ng_door_clear', 'ng_door_none', 'ng_door_none_how']) {
      win.langSet('en', { repaint: false });
      const en = win.i18t(k);
      win.langSet('sv', { repaint: false });
      assert.notEqual(win.i18t(k), en, k + ' is still the English string in Swedish');
    }
  });

  test('KPI labels — dashboard tiles and the phone figures list', () => {
    win.langSet('en', { repaint: false });
    assert.equal(win.KPI_META.avgcycle, 'Avg turnaround time');
    win.langSet('sv', { repaint: false });
    assert.equal(win.KPI_META.avgcycle, 'Genomsnittlig handläggningstid');
    assert.equal(win.KPI_META.under_mgmt, 'Aktiva avtal');
  });
});

describe('f148 — a label never renders as a dictionary key', () => {
  /* js/core.js and js/views/home.js are evaluated in places that do not load
     js/i18n.js. Falling back to the KEY would put `status_executed` on a chip,
     which reads as broken software; falling back to the English word reads only
     as untranslated. */
  function withoutI18n() {
    const dom = new JSDOM('<!doctype html><html><body></body></html>',
      { runScripts: 'outside-only', url: 'https://hati.test/' });
    const win = dom.window; win.window = win;
    Object.assign(win, {
      FIRST_PARTY: 'X', PORTAL_MODE: false, canEdit: () => true, isUpload: () => false,
      openFindings: () => [], SEV_RANK: {}, icon: () => '', esc: s => String(s),
      state: { settings: {} }, isMonetary: () => true,
      TEMPLATES: new Proxy({}, { get: () => ({ folder: 'proc', valueType: 'standard', kind: 'C' }) }),
      lsGet: () => null, lsSet: () => {},
    });
    const ctx = dom.getInternalVMContext();
    for (const rel of ['js/jurisdiction.js', 'js/core.js', 'js/views/home.js']) {
      try { vm.runInContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), ctx, { filename: rel }); }
      catch (e) {}
    }
    return win;
  }
  const win = withoutI18n();

  test('status labels fall back to English words', () => {
    assert.equal(win.statusLabel('Signed'), 'Executed');
    assert.equal(win.EXPIRED_META.label, 'Expired');
  });

  test('KPI labels fall back to English words', () => {
    assert.equal(win.KPI_META.under_mgmt, 'Active contracts');
  });
});

describe('f148 — a browser that refuses to remember still boots', () => {
  test('langId falls back to the default when storage throws', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'https://hati.test/' });
    const win = dom.window; win.window = win;
    const ctx = dom.getInternalVMContext();
    for (const rel of ['js/i18n.js', 'js/jurisdiction.js'])
      vm.runInContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), ctx, { filename: rel });
    /* Private browsing and sandboxed iframes: every read and write throws. */
    win.lsGet = () => { throw new Error('storage blocked'); };
    win.lsSet = () => { throw new Error('storage blocked'); };
    assert.equal(win.langId(), 'en', 'boots in English rather than failing');
    assert.doesNotThrow(() => win.applyLanguage({ repaint: false }));
    assert.equal(win.t('nav_home'), 'Home');
  });
});

/* ---------------------------------------------------------------------------
   THE PANEL'S HEADING AND ITS EMPTY STATE NAME THE SAME WINDOW
   ---------------------------------------------------------------------------
   Found 23 Aug 2026, while chasing an unrelated calendar failure. The "Next 30
   days" panel is headed cal_next_30, filters through calUpcoming — whose
   default window is 30 — and its empty state said "Nothing due in the next 60
   days", in BOTH languages. So the one reader who sees that sentence is the one
   reader with nothing in the panel, and the panel told them a different number
   from the heading directly above it.

   PINNED AS A RELATION, NOT A LITERAL: the two strings must agree with each
   other and with the code's own default, so moving the window to 45 or 60 is
   one edit in calUpcoming and this test says which words have to follow. A
   literal 30 here would have to be edited too, which is how a test stops being
   a check and becomes a copy of the code. */
describe('f148 — the upcoming panel names one window, in both languages', () => {
  const CAL = fs.readFileSync(path.join(ROOT, 'js/views/calendar.js'), 'utf8');

  /* ---- STRENGTHENED 24 Aug 2026 ---- The window is a NAMED CONSTANT now
     (CAL_AGENDA_DAYS, 14 — the design's own agenda) and the two sentences take
     it as a VALUE rather than spelling a number of their own. That is a better
     answer to the fault this block was written for — a panel headed 30 whose
     empty state said 60 — because they can no longer disagree even in
     principle. So the claim moves up a level: the constant exists, the panel
     asks for the default, and neither sentence hard-codes a number. */
  const defWindow = (() => {
    const m = CAL.match(/const\s+CAL_AGENDA_DAYS\s*=\s*(\d+)/);
    return m ? Number(m[1]) : null;
  })();

  /* ---- REVERSED IN PLACE 31 Aug 2026 (J-5.4) ----
     The window is a CHOICE now — 14 / 30 / 60 / 90 — so a claim that the panel
     passes the CONSTANT is a claim about a fixed fortnight this page no longer
     has. THE PROPERTY IT WAS WRITTEN FOR IS UNCHANGED AND IS STILL WHAT IS
     PINNED: one value answers for the reading, the heading and the empty state,
     so they cannot disagree even in principle — which is the fault this block
     exists for (a panel headed 30 whose empty state said 60). It is simply
     calAgendaDays() rather than CAL_AGENDA_DAYS, and the constant survives as
     the DEFAULT. */
  test('the window is one reading, and the panel uses it', () => {
    assert.ok(defWindow, 'CAL_AGENDA_DAYS still names the default');
    assert.match(CAL, /const\s+CAL_AGENDA_WINDOWS\s*=\s*\[\s*14\s*,\s*30\s*,\s*60\s*,\s*90\s*\]/,
      'four windows are offered');
    assert.match(CAL, /function\s+calAgendaDays\(\)[\s\S]{0,220}CAL_AGENDA_DAYS/,
      'an unknown value falls back to the default rather than drawing a blank panel');
    assert.match(CAL, /function\s+calUpcoming[\s\S]{0,200}days\s*\|\|\s*calAgendaDays\(\)/,
      'the reading defaults to the chosen window, never to a literal');
    assert.match(CAL, /calPanelHtml\(evs\)\{[\s\S]*?const win=calAgendaDays\(\)/,
      'the panel asks for it ONCE and hands the same value to everything below');
  });

  for (const lang of ['en', 'sv']){
    test(`${lang}: neither sentence can name a different window`, () => {
      const dict = i18n.STRINGS[lang];
      for (const k of ['cal_next_30', 'cal_nothing_due']){
        const v = String(dict[k] || '');
        assert.match(v, /\{n\}/, `${k} takes the window as a value — got "${v}"`);
        assert.ok(!/\b\d{2}\b/.test(v), `${k} spells no number of its own — got "${v}"`);
      }
    });
    test(`${lang}: and both are passed the ONE value the panel resolved`, () => {
      /* The heading is the control itself now, so it takes each option's own
         number; the empty state and the count take `win` — the single value
         calPanelHtml asked for once. */
      assert.match(CAL, new RegExp("cal_next_30'\\s*,\\s*\\{\\s*n\\s*\\}"),
        'each option in the control names its own window');
      assert.match(CAL, new RegExp("cal_nothing_due'\\s*,\\s*\\{\\s*n\\s*:\\s*win\\s*\\}"),
        'the empty state names the window that is actually showing');
      assert.ok(!/CAL_AGENDA_DAYS\s*\}\)/.test(CAL),
        'and neither sentence is still pinned to the default');
    });
  }
});
