/**
 * Cloudflare Pages SPA fallback via 404.html.
 *
 * The repository used to ship `public/_redirects` with `/*  /index.html  200`.
 * Pages rejected it at deploy time:
 *
 *   Found invalid redirect lines: /*  /index.html  200
 *   Infinite loop detected in this rule and has been ignored.
 *
 * An ignored rule is worse than none: the deploy "succeeds", and any deep link
 * or F5 on /bookings returns Cloudflare's 404. Pages' documented SPA behaviour is
 * to serve `404.html` with a 404 status for unmatched paths — the router still
 * renders the right screen, and the status stays honest.
 *
 * This runs after `vite build`, so `404.html` is byte-identical to the built
 * `index.html` (same hashed asset URLs).
 */

import { copyFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const dist = path.resolve(process.cwd(), 'dist');
const index = path.join(dist, 'index.html');

if (!existsSync(index)) {
  console.error('[spa-fallback] dist/index.html غير موجود — نفّذ vite build أولًا.');
  process.exit(1);
}

const target = path.join(dist, '404.html');
copyFileSync(index, target);
console.log('[spa-fallback] dist/404.html ready (deep links + F5).');
