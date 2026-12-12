/**
 * The built bundle must not carry the demo identity panel.
 *
 * Skips when dist/ is absent (vitest can run without a build); the PR's gate
 * runs the build first, so the check does run there.
 */

import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import path from 'node:path';
import {
  REMOVED_DEMO_NAMES,
  REMOVED_PANEL_TEXT,
  inspectBundle,
  readAssets,
  stripRecordLiterals,
} from './check_built_screens.mjs';

const distDir = path.resolve(process.cwd(), 'dist');
const assets = existsSync(path.join(distDir, 'assets')) ? readAssets(distDir) : null;

describe.skipIf(!assets)('the shipped bundle', () => {
  const joined = (assets ?? []).map((a) => a.source).join('\n');
  const result = inspectBundle(joined);

  it('shows none of the six demo names', () => {
    expect(result.demoNameHits).toBe(0);
  });

  it('has none of the removed panel text or its handler', () => {
    expect(result.problems).toEqual([]);
  });

  it('accounts for every remaining mention of the demo domain', () => {
    // No unexplained mention: the rest are known, out-of-scope call sites.
    expect(result.mentions).toBe(result.outOfScopeMentions);
  });
});

describe('the rules, on synthetic input', () => {
  it('catches a demo name rendered as text', () => {
    const source = `jsx(\`span\`,{children:\`${REMOVED_DEMO_NAMES[0]}\`})`;
    expect(inspectBundle(source).problems).toContain(
      `demo name still displayed: ${REMOVED_DEMO_NAMES[0]}`
    );
  });

  it('ignores the same name inside a seed record', () => {
    const source = `{id:\`usr_owner_1\`,name:\`${REMOVED_DEMO_NAMES[0]} الشريف\`}`;
    expect(inspectBundle(source).demoNameHits).toBe(0);
  });

  it('catches each removed piece of panel text', () => {
    for (const text of REMOVED_PANEL_TEXT) {
      expect(inspectBundle(`children:\`${text}\``).problems.length).toBeGreaterThan(0);
    }
  });

  it('catches the removed handler', () => {
    expect(inspectBundle('const handleQuickLogin=()=>{}').problems.join(' ')).toContain(
      'handleQuickLogin'
    );
  });

  it('catches a reinstated demo address in the form', () => {
    const source = 'placeholder:`ahmed@laylatelomr.eg`';
    expect(inspectBundle(source).problems.join(' ')).toContain('ahmed@laylatelomr.eg');
  });

  it('does not mistake a seed row for a displayed address', () => {
    const source = '{id:`usr_owner_1`,name:`x`,email:`ahmed@laylatelomr.eg`}';
    expect(inspectBundle(source).problems).toEqual([]);
  });

  it('strips single, double and backtick record literals', () => {
    const stripped = stripRecordLiterals(
      "name:`a`,email:'b',nameEn:\"c\",legalName:`d`"
    );
    expect(stripped).toBe('name:`…`,email:\'…\',nameEn:"…",legalName:`…`');
  });
});
