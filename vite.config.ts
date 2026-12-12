import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { defineConfig } from 'vite';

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
 * `.env.production`, `.env.local`, `.env`. Only the two non-secret VITE_CORE_*
 * values are read here; nothing secret belongs in these files.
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
      const match = /^\s*([A-Za-z0-9_]+)\s*=\s*(.*)$/.exec(line);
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
 * The rule itself lives in src/core/http/config.ts so it is unit-tested; this
 * file only reads the environment and applies it.
 */
function assertDeployableConfig(configMode: string): void {
  if (!process.env.CF_PAGES && !process.env.REQUIRE_CORE_URL) return;

  const mode = deployValue('VITE_CORE_MODE', configMode).toLowerCase();
  const baseUrl = deployValue('VITE_CORE_BASE_URL', configMode);

  if (mode !== 'http') {
    throw new Error(
      'بناء النشر بلا VITE_CORE_MODE=http: سيعمل الموقع في الوضع المحلي ويعرض ' +
        'بيانات تجريبية كأنها بيانات المنشأة. اضبط VITE_CORE_MODE=http و' +
        'VITE_CORE_BASE_URL في .env.production (أو في متغيّرات البناء).'
    );
  }
  if (!baseUrl) {
    throw new Error(
      'VITE_CORE_BASE_URL مطلوب عند النشر. بدونه سيتصل الموقع بـlocalhost ويبدو معطلًا.'
    );
  }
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

