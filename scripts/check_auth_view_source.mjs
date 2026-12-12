/**
 * Source-level checks on the sign-in screen.
 *
 * The regression: six seeded identity cards were rendered on the sign-in card for
 * every visitor, and pressing one answered «تعذّر إرسال الدخول: مؤجّل». Deleting
 * them is not enough — the handler, the user-id wiring and the demo pre-fill all
 * have to stay gone, or the panel grows back.
 *
 * Lives in scripts/ because it reads files and needs Node APIs, which the app's
 * tsconfig (src only, vite/client types) deliberately does not include.
 *
 * Run: node scripts/check_auth_view_source.mjs
 */

import { readFileSync } from 'node:fs';
import path from 'node:path';

/** The six names exactly as the removed cards showed them. */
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
  'اختر أحد أدوار التجربة',
  'الحسابات التجريبية أدناه',
];

/** The seeded user ids the six cards passed to switchUser. */
export const REMOVED_USER_IDS = [
  'usr_owner_1',
  'usr_manager_1',
  'usr_branch_mgr_1',
  'usr_accountant_1',
  'usr_employee_1',
  'usr_staff_1',
];

/** Pure rule set, shared with the test. */
export function inspectAuthViewSource(source) {
  const problems = [];

  for (const name of REMOVED_DEMO_NAMES) {
    if (source.includes(name)) problems.push(`demo name back on the screen: ${name}`);
  }
  for (const text of REMOVED_PANEL_TEXT) {
    if (source.includes(text)) problems.push(`removed panel text is back: ${text}`);
  }
  for (const id of REMOVED_USER_IDS) {
    if (source.includes(id)) problems.push(`quick-login user id is back: ${id}`);
  }

  if (source.includes('handleQuickLogin')) problems.push('handleQuickLogin is back');
  if (/switchUser\s*\(/.test(source)) problems.push('switchUser is being called again');

  // No demo identity pre-filled into either credential field.
  if (/useState\(\s*'[^']*@laylatelomr\.eg'\s*\)/.test(source)) {
    problems.push('a demo address is pre-filled in a state initialiser');
  }
  if (/useState\(\s*'password123'\s*\)/.test(source)) {
    problems.push('the demo password is pre-filled in a state initialiser');
  }
  // No demo address as an input hint either.
  if (/placeholder="[^"]*@laylatelomr\.eg"/.test(source)) {
    problems.push('a demo address is used as an input placeholder');
  }

  return problems;
}

/** The exact sub-header the task dictates. */
export const SUB_HEADER = 'أدخل بيانات حسابك';

const isCli =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);

if (isCli) {
  const file = path.resolve('src/components/views/AuthView.tsx');
  const source = readFileSync(file, 'utf8');
  const problems = inspectAuthViewSource(source);

  console.log(`[authview] checked ${path.relative(process.cwd(), file)} (${source.length} chars)`);
  console.log(`[authview] demo names: ${REMOVED_DEMO_NAMES.filter((n) => source.includes(n)).length} (expected 0)`);
  console.log(`[authview] quick-login ids: ${REMOVED_USER_IDS.filter((i) => source.includes(i)).length} (expected 0)`);
  console.log(`[authview] sub-header «${SUB_HEADER}»: ${source.includes(`>${SUB_HEADER}</p>`) ? 'yes' : 'NO'}`);

  if (!source.includes(`>${SUB_HEADER}</p>`)) problems.push('the dictated sub-header is missing');
  if (!source.includes('GoogleSignInButton')) problems.push('the Google button was removed by mistake');

  if (problems.length > 0) {
    for (const problem of problems) console.error(`[authview] ${problem}`);
    process.exit(1);
  }
  console.log('[authview] ok — the sign-in screen is the form, «أو» and the Google button');
}
