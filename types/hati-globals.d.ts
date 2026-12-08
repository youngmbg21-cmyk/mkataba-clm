/* THE SHAPES THE TYPE CHECK READS (security round 2, E14, 7 Dec 2026).
   HaTi is plain JavaScript; `npm run typecheck` (tsc --noEmit, strict) checks the files tsconfig.json names, each
   marked `// @ts-check`. A shared file (js/jurisdiction.js: the market and the money) runs in two hosts: in the
   browser it reads a few page globals, each behind a `typeof … === 'function'` guard, and on the server none of them
   exist. This file says what those globals ARE when they exist, so the checker can hold the code to them. It
   describes; it adds nothing to the running app. No `any`: what is not known is `unknown` and is narrowed where read. */

/** A market's pack (JURISDICTIONS in js/jurisdiction.js). */
interface JxPack {
  id: string; name: string; adjective: string; currency: string; locale: string; markers: string[];
  [field: string]: unknown;
}

/** The part of a contract record the money code reads. Everything else on the record is kept as it is. */
interface HatiMoneyRecord {
  id?: string; value?: unknown; folder?: string; status?: string; archived?: unknown; parentId?: string | null;
  valueSetHere?: unknown; pay?: unknown;
  metadata?: { currency?: unknown; category?: unknown; [field: string]: unknown } | null;
  amendFacts?: { value?: unknown; [field: string]: unknown } | null;
  [field: string]: unknown;
}

/** An exchange rate as the settings store it: units of the workspace currency for one unit of `code`. */
interface HatiFxRate { rate?: unknown; at?: string | null }

/** The browser's book (js/core.js `state`), as far as the money code reads it. */
interface HatiState {
  settings?: { fxRates?: Record<string, HatiFxRate>; privateStreams?: Record<string, { on?: boolean } | undefined>; [k: string]: unknown };
  contracts?: HatiMoneyRecord[];
}

declare let state: HatiState | undefined;
declare let REMOTE: { org?: { jurisdiction?: string } } | undefined;
declare let LS: { org: string; [k: string]: string } | undefined;
declare function getOrg(): { jurisdiction?: string } | null;
declare function lsGet(key: string): unknown;
declare function lsSet(key: string, value: unknown): void;
declare function isMonetary(c: HatiMoneyRecord): boolean;
/** js/quiet.js (security round 2, Rule 10): the one writer of "it failed and HaTi carried on" — the place and the
    error in, a Q- reference out. Absent where quiet.js is not loaded, so it is read behind a `typeof` guard. */
declare function hatiQuiet(where: string, e: unknown): string;

interface Window {
  langId?: () => string;
  langSet?: (id: string, opts?: { repaint?: boolean }) => void;
  currentUser?: () => unknown;
  API_MODE?: () => boolean;
  api?: (path: string, method?: string, body?: unknown) => Promise<unknown>;
  I18N_LS?: string;
}
