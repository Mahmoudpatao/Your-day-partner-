/**
 * Are all ERP actions resolvable to a Core capability?
 *
 * Any action the UI asks for that is absent from the map would be permanently
 * false against a real Core session — a silent Access Denied. This lists them.
 */
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { ERP_PERMISSION_MAP } from '../src/core/auth/permissions';

const used = execSync(
  `grep -rhoE "(permission: '|hasPermission\\(')[^']+'" src/ || true`
)
  .toString()
  .split('\n')
  .map((l) => l.replace(/.*'([^']+)'.*/, '$1'))
  .filter(Boolean);

const unique = [...new Set(used)].sort();
const unmapped = unique.filter((a) => !(a in ERP_PERMISSION_MAP));
const closed = unique.filter((a) => ERP_PERMISSION_MAP[a] === null);

console.log(`UI actions used: ${unique.length}`);
console.log(`mapped:          ${unique.length - unmapped.length - closed.length}`);
console.log(`closed (no Core equivalent): ${closed.length}${closed.length ? ' → ' + closed.join(', ') : ''}`);
console.log(`unmapped:        ${unmapped.length}`);
if (unmapped.length) console.log('  ' + unmapped.join('\n  '));

// Not a hard failure: local mode still uses these. Reported so regressions are visible.
process.exit(unmapped.length === 0 ? 0 : 1);
