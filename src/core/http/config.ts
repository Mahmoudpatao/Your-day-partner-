/**
 * Your Day Core — Client Configuration
 *
 * Two modes:
 *   local (default) — the in-browser LocalFakeCore. Behaviour unchanged.
 *   http            — the real Core service. Requires VITE_CORE_BASE_URL.
 *
 * Fail-fast rule from the integration spec: selecting `http` without a base URL
 * must throw at startup. Silently falling back to local data would let the ERP
 * present fabricated state as if it came from Core, which is explicitly
 * forbidden.
 */

import { CoreConfigError } from './errors';

export type CoreMode = 'local' | 'http';

export interface CoreClientConfig {
  mode: CoreMode;
  /** Normalised, no trailing slash. Empty string only when mode === 'local'. */
  baseUrl: string;
  /** Request timeout; spec mandates 15s. */
  timeoutMs: number;
  /** Renew this many ms before token expiry (spec: one minute). */
  refreshMarginMs: number;
}

const DEFAULT_TIMEOUT_MS = 15_000;
const DEFAULT_REFRESH_MARGIN_MS = 60_000;

/**
 * Read a Vite env value.
 *
 * IMPORTANT: `import.meta.env.NAME` must be written **literally**. Vite
 * performs a textual replacement of that exact expression at build time. Any
 * indirection — `env[key]`, `const e = import.meta.env; e.NAME` — survives into
 * the bundle as a runtime property read and silently yields `undefined` in
 * production. That failure mode is dangerous here: the ERP would quietly boot
 * in local mode with a base URL configured, violating the spec's "must not work
 * silently" rule. Hence the explicit branches and the `try` for Node runners
 * where `import.meta.env` does not exist.
 */
function readEnv(key: 'VITE_CORE_MODE' | 'VITE_CORE_BASE_URL'): string | undefined {
  try {
    const raw =
      key === 'VITE_CORE_MODE'
        ? import.meta.env.VITE_CORE_MODE
        : import.meta.env.VITE_CORE_BASE_URL;

    if (typeof raw !== 'string') return undefined;
    const trimmed = raw.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  } catch {
    // `import.meta.env` is undefined outside bundlers (plain Node/seam tests).
    return undefined;
  }
}

/** Strip trailing slashes so paths concatenate predictably. */
function normaliseBaseUrl(raw: string): string {
  return raw.replace(/\/+$/, '');
}

/**
 * Resolve configuration.
 *
 * @param overrides test seam — lets unit tests inject env without touching
 *                  real import.meta.env.
 * @throws CoreConfigError when mode is 'http' and no base URL is provided.
 */
export function resolveCoreConfig(
  overrides?: Partial<{
    mode: string;
    baseUrl: string;
    timeoutMs: number;
    refreshMarginMs: number;
  }>
): CoreClientConfig {
  return buildCoreConfig({
    mode: overrides?.mode ?? readEnv('VITE_CORE_MODE'),
    baseUrl: overrides?.baseUrl ?? readEnv('VITE_CORE_BASE_URL'),
    timeoutMs: overrides?.timeoutMs,
    refreshMarginMs: overrides?.refreshMarginMs,
  });
}

/**
 * Pure configuration builder.
 *
 * Takes already-read values so the same logic can be exercised by the build-time
 * deployment check without touching `import.meta.env`.
 */
export function buildCoreConfig(input: {
  mode?: string;
  baseUrl?: string;
  timeoutMs?: number;
  refreshMarginMs?: number;
}): CoreClientConfig {
  const rawMode = (input.mode ?? 'local').trim().toLowerCase();

  if (rawMode !== 'local' && rawMode !== 'http') {
    throw new CoreConfigError(
      `قيمة VITE_CORE_MODE غير صالحة ("${rawMode}"). القيم المسموحة: local أو http.`
    );
  }
  const mode = rawMode as CoreMode;

  const rawBase = input.baseUrl;

  if (mode === 'http') {
    if (!rawBase) {
      throw new CoreConfigError(
        'تم اختيار وضع الاتصال بخدمة Core (VITE_CORE_MODE=http) دون تحديد عنوان الخدمة ' +
          '(VITE_CORE_BASE_URL). أوقف التشغيل واضبط العنوان، أو استخدم الوضع المحلي.'
      );
    }
    // Only http(s) is meaningful for a browser client; reject typos loudly.
    if (!/^https?:\/\//i.test(rawBase)) {
      throw new CoreConfigError(
        `عنوان خدمة Core غير صالح ("${rawBase}"). يجب أن يبدأ بـ http:// أو https://.`
      );
    }
  }

  return {
    mode,
    baseUrl: rawBase ? normaliseBaseUrl(rawBase) : '',
    timeoutMs: input.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    refreshMarginMs: input.refreshMarginMs ?? DEFAULT_REFRESH_MARGIN_MS,
  };
}

export const CORE_CLIENT_DEFAULTS = {
  timeoutMs: DEFAULT_TIMEOUT_MS,
  refreshMarginMs: DEFAULT_REFRESH_MARGIN_MS,
} as const;

/**
 * Is the ERP configured as a client of the real Core service?
 *
 * Exposed as a **function** on purpose. A module-level boolean invites
 * `if (isHttpMode)` to be written where `if (isHttpMode())` was meant — which is
 * always truthy and silently runs Core-only code in local mode. Calling it makes
 * the check explicit and testable.
 */
let modeCache: boolean | null = null;
export function isHttpMode(): boolean {
  if (modeCache === null) {
    try {
      modeCache = resolveCoreConfig().mode === 'http';
    } catch {
      // A broken http configuration must not be mistaken for local mode at the
      // guard; treat it as http so no local data is presented as Core's.
      modeCache = true;
    }
  }
  return modeCache;
}

/** Test seam: forget the resolved mode. */
export function resetHttpModeCache(): void {
  modeCache = null;
}


/**
 * Deployment guard: refuse to build a site that cannot reach Core.
 *
 * A production build must name the Core origin. Without it the bundle boots in
 * `local` mode and serves the **seeded demo data** as if it were real provider
 * data — a silent, plausible-looking failure. (The spec's premise is a site
 * "looking for localhost"; the actual default is local mode, which is worse
 * because nothing looks broken.)
 *
 * Cloudflare Pages sets CF_PAGES=1 during its build, so this fires there and
 * also in CI (the workflow sets it), while a developer's local `vite build`
 * stays untouched.
 *
 * @throws Error with an actionable message when the build would ship unconfigured.
 */
export function assertDeployableConfig(input: {
  isDeploy: boolean;
  mode?: string;
  baseUrl?: string;
}): void {
  if (!input.isDeploy) return;

  const mode = (input.mode ?? 'local').trim().toLowerCase();
  const baseUrl = (input.baseUrl ?? '').trim();

  if (mode === 'local') {
    throw new Error(
      'بناء النشر بلا عنوان Core: الموقع سيعمل في الوضع المحلي ويعرض بيانات تجريبية ' +
        'كأنها بيانات المنشأة الحقيقية. اضبط VITE_CORE_MODE=http وVITE_CORE_BASE_URL.'
    );
  }
  if (!baseUrl) {
    throw new Error(
      'VITE_CORE_BASE_URL مطلوب عند النشر. بدونه سيتصل الموقع بـlocalhost ويبدو معطلًا.'
    );
  }
}
