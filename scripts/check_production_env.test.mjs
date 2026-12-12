/**
 * The production env must carry a usable Google client id.
 *
 * This is the test that would have caught the state the site was in: everything
 * looked fine, and the login screen simply had no Google button because
 * `.env.production` shipped `VITE_GOOGLE_CLIENT_ID=` (empty).
 *
 * It reads the real file — not a copy — because the value that ships is the
 * point of the whole check.
 */

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { checkProductionEnv, parseEnv } from './check_production_env.mjs';

const envPath = path.resolve(process.cwd(), '.env.production');
const realEnv = parseEnv(readFileSync(envPath, 'utf8'));

const GOOGLE_CLIENT_ID = /^\d+-[a-z0-9]+\.apps\.googleusercontent\.com$/i;

describe('.env.production as committed', () => {
  it('passes every rule', () => {
    expect(checkProductionEnv(realEnv)).toEqual([]);
  });

  it('sets a non-empty, well-formed VITE_GOOGLE_CLIENT_ID', () => {
    expect(Object.keys(realEnv)).toContain('VITE_GOOGLE_CLIENT_ID');
    const value = (realEnv.VITE_GOOGLE_CLIENT_ID ?? '').trim();
    expect(value.length).toBeGreaterThan(0);
    expect(value).toMatch(GOOGLE_CLIENT_ID);
  });

  it('fails loudly if the client id is emptied', () => {
    // The exact regression this whole batch exists to prevent.
    const broken = { ...realEnv, VITE_GOOGLE_CLIENT_ID: '' };
    const problems = checkProductionEnv(broken);
    expect(problems.join(' ')).toContain('VITE_GOOGLE_CLIENT_ID');
    expect(problems.join(' ')).toContain('Google button');
  });

  it('rejects a whitespace-only or malformed id', () => {
    for (const bad of ['   ', 'my-client-id', '123.apps.googleusercontent.com']) {
      const problems = checkProductionEnv({ ...realEnv, VITE_GOOGLE_CLIENT_ID: bad });
      expect(problems.length, bad).toBeGreaterThan(0);
    }
  });

  it('keeps the deploy on real Core', () => {
    expect(realEnv.VITE_CORE_MODE).toBe('http');
    expect(realEnv.VITE_CORE_BASE_URL).toBe('https://api.yourdaypartner.com');
  });

  it('ships no bracketed placeholder in any value', () => {
    for (const [key, value] of Object.entries(realEnv)) {
      expect(value, key).not.toMatch(/[[\]]/);
    }
  });
});

describe('the parser', () => {
  it('ignores comments and blank lines', () => {
    const env = parseEnv('# a comment\n\nVITE_X=1\n  # indented comment\nVITE_Y = two \n');
    expect(env).toEqual({ VITE_X: '1', VITE_Y: 'two' });
  });

  it('keeps "=" inside a value', () => {
    expect(parseEnv('VITE_URL=https://x.test/?a=b').VITE_URL).toBe('https://x.test/?a=b');
  });

  it('strips one layer of matching quotes', () => {
    expect(parseEnv('A="quoted"\nB=\'single\'').A).toBe('quoted');
    expect(parseEnv('A="quoted"\nB=\'single\'').B).toBe('single');
  });
});
