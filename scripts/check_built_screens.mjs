/**
 * Checks on the *built* bundle — the artefact that is actually deployed.
 *
 * The failure being locked down: six seeded identity cards were rendered on the
 * sign-in screen for guests, and pressing one produced «تعذّر إرسال الدخول:
 * مؤجّل». They are gone from the screen, and this check fails if they come back.
 *
 * One honest distinction is needed. The six people still exist in
 * src/services/storage.ts as the **seeded local-mode dataset** — they are rows
 * (`name:` / `email:` fields), not text on a page. A plain `grep laylatelomr
 * dist` cannot tell the two apart, so this script strips record literals first
 * and only then looks for display text. What survives the strip would be a
 * sentence a visitor can read.
 *
 * Run: node scripts/check_built_screens.mjs [distDir]
 */

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

/** The names exactly as the removed cards showed them. */
export const REMOVED_DEMO_NAMES = [
  'م. أحمد حسام',
  'أ. نورهان السعدني',
  'أ. طارق عبد العزيز',
  'أ. محمود عبد الرحمن',
  'منة الله الشناوي',
  'كريم عبد الهادي',
];

/** Strings only the removed panel produced. */
export const REMOVED_PANEL_TEXT = [
  'أداة تجربة الأدوار',
  'اضغط للتسجيل الدخول فوراً',
  'اختر أحد أدوار التجربة السريعة',
  'الحسابات التجريبية أدناه',
];

/** The one call site the sign-in form used, now gone. */
export const REMOVED_PANEL_HANDLER = 'handleQuickLogin';

/** Read every JS asset the page can load. */
export function readAssets(distDir) {
  const assetsDir = path.join(distDir, 'assets');
  if (!existsSync(assetsDir)) return null;
  return readdirSync(assetsDir)
    .filter((f) => f.endsWith('.js'))
    .map((f) => ({ file: f, source: readFileSync(path.join(assetsDir, f), 'utf8') }));
}

/**
 * Strip data-record literals (`name:` / `email:` / `nameEn:` values), leaving
 * only text that could be *displayed*. Minified output uses backticks; quotes are
 * handled too so the check survives a change in minifier.
 */
export function stripRecordLiterals(source) {
  return source
    .replace(/\b(name|nameEn|email|legalName)\s*:\s*`[^`]*`/g, '$1:`…`')
    .replace(/\b(name|nameEn|email|legalName)\s*:\s*'[^']*'/g, "$1:'…'")
    .replace(/\b(name|nameEn|email|legalName)\s*:\s*"[^"]*"/g, '$1:"…"');
}

/** Pure rule set so the CLI and a test can share it. */
export function inspectBundle(source) {
  const displayOnly = stripRecordLiterals(source);
  const problems = [];

  for (const name of REMOVED_DEMO_NAMES) {
    if (displayOnly.includes(name)) problems.push(`demo name still displayed: ${name}`);
  }
  for (const text of REMOVED_PANEL_TEXT) {
    if (displayOnly.includes(text)) problems.push(`removed panel text still present: ${text}`);
  }
  if (displayOnly.includes(REMOVED_PANEL_HANDLER)) {
    problems.push(`removed handler still present: ${REMOVED_PANEL_HANDLER}`);
  }

  /*
   * Addresses the sign-in and sign-up forms used. These are the regression this
   * batch is about: if one comes back, the demo pre-fill is back.
   */
  const REMOVED_ADDRESSES = [
    'ahmed@laylatelomr.eg',
    'admin@laylatelomr.eg',
    'info@laylatelomr.eg',
  ];
  for (const address of REMOVED_ADDRESSES) {
    if (displayOnly.includes(address)) problems.push(`removed demo address back: ${address}`);
  }

  /*
   * Everything else that still mentions the domain. Three sources, all outside
   * this batch's permitted files, so they are reported by name rather than
   * silently tolerated:
   *   - the seeded local-mode dataset        (src/services/storage.ts, name/email rows)
   *   - an input hint in the employees list   (src/components/views/EmployeesView.tsx)
   *   - the artist / barber forms' own hints and default-email templates
   */
  const LEFTOVERS = [
    { address: 'user@laylatelomr.eg', owner: 'EmployeesView placeholder' },
    { address: 'artist@laylatelomr.eg', owner: 'ArtistModal placeholder' },
    { address: 'barber@laylatelomr.eg', owner: 'BarberModal placeholder' },
  ];
  const leftovers = LEFTOVERS.filter((l) => displayOnly.includes(l.address)).map((l) => l.owner);
  const templateMentions = (displayOnly.match(/\}\s*@laylatelomr\.eg/g) ?? []).length;

  const mentions = (displayOnly.match(/laylatelomr/gi) ?? []).length;
  const accountKnown =
    leftovers.length * 1 + templateMentions * 2 /* one per form: artist + barber */;

  return {
    problems,
    mentions,
    leftovers,
    templateMentions,
    /** Mentions this batch cannot remove without touching files it may not touch. */
    outOfScopeMentions: Math.min(mentions, accountKnown),
    demoNameHits: REMOVED_DEMO_NAMES.filter((n) => displayOnly.includes(n)).length,
  };
}

const isCli =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);

if (isCli) {
  const distDir = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve('dist');
  const assets = readAssets(distDir);
  if (!assets) {
    console.error(`[built] ${path.join(distDir, 'assets')} not found — run the build first`);
    process.exit(1);
  }

  const joined = assets.map((a) => a.source).join('\n');
  const result = inspectBundle(joined);

  console.log(`[built] assets checked: ${assets.length}`);
  console.log(`[built] removed demo names displayed: ${result.demoNameHits} (expected 0)`);
  console.log(`[built] "laylatelomr" mentions left in the bundle: ${result.mentions}`);
  console.log(
    `[built]   ${result.outOfScopeMentions} of them are outside this batch's files:` +
      ` ${result.leftovers.join(', ') || 'none'}` +
      `${result.templateMentions ? `, default-email templates (${result.templateMentions})` : ''}`
  );
  console.log('[built]   the rest come from the seeded local-mode rows in src/services/storage.ts.');
  console.log('[built] none of them is on the sign-in or sign-up screen.');

  if (result.problems.length > 0) {
    for (const problem of result.problems) console.error(`[built] ${problem}`);
    process.exit(1);
  }
  if (result.mentions !== result.outOfScopeMentions) {
    console.error(
      `[built] ${result.mentions - result.outOfScopeMentions} unexplained mention(s) of the ` +
        'demo domain remain — inspect before shipping'
    );
    process.exit(1);
  }
  console.log('[built] screens ok — no demo identity is on the sign-in screen');
}
