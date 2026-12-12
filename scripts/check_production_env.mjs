/**
 * The production env file, checked as a fact rather than trusted.
 *
 * Cloudflare Pages does not read the dashboard's build variables here: the repo
 * has a `wrangler.toml`, and the build log says `Build environment variables:
 * (none found)`. `.env.production` is therefore the only source of
 * `VITE_GOOGLE_CLIENT_ID` in production — and vite.config.ts reads the same file
 * for its guard. If this file drifted, the site would ship with no Google button
 * and nothing would look broken.
 *
 * Lives in scripts/ because it reads the filesystem and needs Node types, which
 * the app's tsconfig (src only, vite/client types) deliberately does not include.
 *
 * Run: node scripts/check_production_env.mjs
 */

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const envPath = path.join(root, '.env.production');
const CLIENT_ID = /^\d+-[a-z0-9]+\.apps\.googleusercontent\.com$/i;

/** Parse KEY=VALUE, ignoring comments and blank lines. */
export function parseEnv(text) {
  const out = {};
  for (const line of text.split(/\r?\n/)) {
    const match = /^\s*([A-Za-z0-9_]+)\s*=\s*(.*)$/.exec(line);
    if (!match) continue;
    out[match[1]] = match[2].trim().replace(/^['"]|['"]$/g, '');
  }
  return out;
}

/** Pure rule set, so the CLI below and any test can share it. */
export function checkProductionEnv(env) {
  const problems = [];

  if ((env.VITE_CORE_MODE ?? '').trim().toLowerCase() !== 'http') {
    problems.push('VITE_CORE_MODE must be http');
  }
  if (!(env.VITE_CORE_BASE_URL ?? '').trim()) {
    problems.push('VITE_CORE_BASE_URL must not be empty');
  }

  const clientId = (env.VITE_GOOGLE_CLIENT_ID ?? '').trim();
  if (!clientId) {
    problems.push('VITE_GOOGLE_CLIENT_ID must not be empty — the Google button would vanish');
  } else if (!CLIENT_ID.test(clientId)) {
    problems.push(`VITE_GOOGLE_CLIENT_ID does not look like a Google client id: ${clientId}`);
  }

  for (const [key, value] of Object.entries(env)) {
    if (/[[\]]/.test(value)) problems.push(`${key} still contains a bracketed placeholder`);
  }

  return problems;
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isCli) {
  if (!existsSync(envPath)) {
    console.error('[env] .env.production is missing — Pages reads this file, not the dashboard.');
    process.exit(1);
  }
  const env = parseEnv(readFileSync(envPath, 'utf8'));
  const problems = checkProductionEnv(env);
  if (problems.length > 0) {
    for (const problem of problems) console.error(`[env] ${problem}`);
    process.exit(1);
  }
  const id = env.VITE_GOOGLE_CLIENT_ID;
  console.log(`[env] .env.production ok — VITE_GOOGLE_CLIENT_ID = ${id.slice(0, 12)}…`);
}
