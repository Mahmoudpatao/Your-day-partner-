/**
 * Deployment rules — what a production build must know to be honest.
 *
 * Deliberately dependency-free (no imports at all): `vite.config.ts` is loaded by
 * Vite's own config loader, and pulling the app's module graph in there drags in
 * extensionless relative imports it may not resolve. The rules live here once,
 * are imported by the config and re-exported from `config.ts`, and are unit-
 * tested — so the config cannot disagree with the tests.
 */

/** Shape of a Google OAuth *web* client id, e.g. 123456-abc.apps.googleusercontent.com */
export const GOOGLE_CLIENT_ID_PATTERN = /^\d+-[a-z0-9]+\.apps\.googleusercontent\.com$/i;

/**
 * Refuse to build a site that cannot reach Core, and refuse to build one whose
 * Google sign-in would silently be missing.
 *
 * A production build without the Core origin boots in `local` mode and serves
 * the **seeded demo data** as if it were real provider data — a silent,
 * plausible-looking failure. A production build without the Google client id
 * renders no Google button at all: the feature is absent and nothing looks
 * broken. Both are failures of the same kind, and both stop the build.
 *
 * Cloudflare Pages sets CF_PAGES=1 during its build, so this fires there and in
 * CI, while a developer's local `vite build` stays untouched.
 *
 * @throws Error with an actionable message when the build would ship unconfigured.
 */
export function assertDeployableConfig(input: {
  isDeploy: boolean;
  mode?: string;
  baseUrl?: string;
  googleClientId?: string;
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

  const googleClientId = (input.googleClientId ?? '').trim();
  if (!googleClientId) {
    throw new Error(
      'VITE_GOOGLE_CLIENT_ID مطلوب عند النشر: بدونه لا يظهر زر «الدخول بجوجل» ' +
        'ويسقط الدخول بجوجل بصمت. اضبطه في .env.production (معرّف عميل عام، ليس سرًّا).'
    );
  }
  // A pasted client id is usually right; a wrong shape is a copy/edit mistake
  // that would only surface as an opaque 400 from Google after deploy.
  if (!GOOGLE_CLIENT_ID_PATTERN.test(googleClientId)) {
    throw new Error(
      'قيمة VITE_GOOGLE_CLIENT_ID لا تشبه معرّف عميل جوجل. ' +
        'الصيغة المتوقعة: <number>-<random>.apps.googleusercontent.com'
    );
  }
}
