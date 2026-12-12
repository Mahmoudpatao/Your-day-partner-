import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { defineConfig } from 'vite';
import { assertDeployableConfig as assertDeployableRules } from './src/core/http/deployRules.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Read a key from the dotenv files Vite will load, before Vite loads them.
 *
 * Why this exists: `defineConfig` is evaluated *before* Vite reads `.env*`, so
 * `process.env` inside this file only sees variables the host exported. On
 * Cloudflare Pages the host exports none — its build-environment panel is not
 * read when `wrangler.toml` is present — so a correct `.env.production` in the
 * repo was invisible to the guard and the build still failed.
 *
 * Precedence follows Vite: an exported variable wins, then `.env.production.local`,
 * `.env.production`, `.env.local`, `.env`. Only non-secret build values are read
 * here (the Core origin and the public OAuth client id); nothing secret belongs
 * in these files.
 */
function readDotenvValue(key: string, mode: string): string | undefined {
  const files = [
    `.env.${mode}.local`,
    `.env.${mode}`,
    '.env.local',
    '.env',
  ];
  for (const file of files) {
    const full = path.join(__dirname, file);
    if (!fs.existsSync(full)) continue;
    for (const line of fs.readFileSync(full, 'utf8').split(/\r?\n/)) {
      const match = /^\s*(?:export\s+)?([A-Za-z0-9_]+)\s*=\s*(.*)$/.exec(line);
      if (!match || match[1] !== key) continue;
      return match[2].trim().replace(/^['"]|['"]$/g, '');
    }
  }
  return undefined;
}

function deployValue(key: string, mode: string): string {
  const fromHost = (process.env[key] ?? '').trim();
  if (fromHost) return fromHost;
  return (readDotenvValue(key, mode) ?? '').trim();
}

/**
 * Deployment guard.
 *
 * Cloudflare Pages runs `npm run build` with CF_PAGES=1. If the Core origin is
 * not configured, the bundle silently ships in local mode and presents seeded
 * demo data as real provider data — the site looks fine and is wrong. Failing
 * the build is the only honest outcome.
 *
 * The Google client id is held to the same standard: without it the login screen
 * renders no Google button at all, so the feature the deployment was meant to
 * ship is silently absent. Same class of failure, same answer — stop the build.
 *
 * The rules themselves live in src/core/http/config.ts so they are unit-tested;
 * this file only reads the environment (exported value first, then `.env*`) and
 * applies them.
 */
function assertDeployableConfig(configMode: string): void {
  if (!process.env.CF_PAGES && !process.env.REQUIRE_CORE_URL) return;

  assertDeployableRules({
    isDeploy: true,
    mode: deployValue('VITE_CORE_MODE', configMode),
    baseUrl: deployValue('VITE_CORE_BASE_URL', configMode),
    googleClientId: deployValue('VITE_GOOGLE_CLIENT_ID', configMode),
  });
}

export default defineConfig(({ mode }) => {
  assertDeployableConfig(mode);

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});

