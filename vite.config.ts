import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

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
function assertDeployableConfig(): void {
  if (!process.env.CF_PAGES && !process.env.REQUIRE_CORE_URL) return;

  const mode = (process.env.VITE_CORE_MODE ?? '').trim().toLowerCase();
  const baseUrl = (process.env.VITE_CORE_BASE_URL ?? '').trim();

  if (mode !== 'http') {
    throw new Error(
      'بناء النشر بلا VITE_CORE_MODE=http: سيعمل الموقع في الوضع المحلي ويعرض ' +
        'بيانات تجريبية كأنها بيانات المنشأة. اضبط VITE_CORE_MODE=http وVITE_CORE_BASE_URL.'
    );
  }
  if (!baseUrl) {
    throw new Error(
      'VITE_CORE_BASE_URL مطلوب عند النشر. بدونه سيتصل الموقع بـlocalhost ويبدو معطلًا.'
    );
  }
}

export default defineConfig(() => {
  assertDeployableConfig();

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

