/**
 * "Sign in with Google" — the client half.
 *
 * The domain registration (Google Cloud origins) only makes the consent popup
 * work; the token still has to be exchanged by Core, and Core alone decides
 * whether the caller is a known staff member. This module is the whole client
 * contract:
 *
 *   1. ask Google for an `id_token` (implicit flow, no server secret in a SPA)
 *   2. POST it to Core: `/auth/google` (routes.mjs ~line 974)
 *   3. the response is the same shape as `/auth/staff/login`, so the existing
 *      session path handles it unchanged
 *
 * Nothing is stored, nothing is decoded client-side for authorization, and a
 * refusal is always translated into a sentence — including `YD050`, which means
 * the *server* has no Google client id configured. That is a deployment fault,
 * not a user error, and saying "try again" would waste their time.
 */

export const GOOGLE_AUTH_PATH = '/auth/google';

/** Core's code for "client id missing on the server". */
export const GOOGLE_NOT_CONFIGURED = 'YD050';

export const GOOGLE_MESSAGES_AR = {
  notConfigured:
    'الدخول بجوجل غير مضبوط على الخدمة بعد (YD050): معرّف عميل جوجل غير مسجَّل على خدمة Core. ' +
    'سجّل الدخول بالبريد وكلمة المرور، أو اطلب من مسؤول الخدمة إضافة المعرّف.',
  unknownAccount:
    'لا يوجد حساب موظف بهذا البريد على جوجل. تأكد أنك تستخدم البريد المسجَّل في المنشأة.',
  cancelled: 'أُلغي الدخول بجوجل. يمكنك المحاولة مرة أخرى أو الدخول بالبريد.',
  popupBlocked: 'المتصفح منع نافذة جوجل. اسمح بالنوافذ المنبثقة لهذا الموقع ثم أعد المحاولة.',
  network: 'تعذّر الوصول إلى جوجل. تحقّق من الشبكة ثم أعد المحاولة.',
  generic: 'تعذّر إكمال الدخول بجوجل. يمكنك الدخول بالبريد وكلمة المرور.',
} as const;

/**
 * True when the Google button should exist: only against real Core. In local
 * mode there is no server to validate a token, so offering the button would be
 * a control that cannot work.
 */
export function shouldShowGoogleButton(isCoreHttpMode: boolean): boolean {
  return isCoreHttpMode;
}

/**
 * Translate a refusal from Core's Google endpoint into a sentence.
 *
 * @param status HTTP status, when known
 * @param code   Core's verbatim machine code (`serverCode`)
 */
export function describeGoogleFailure(args: {
  status?: number;
  code?: string;
  message?: string;
}): string {
  if (args.code === GOOGLE_NOT_CONFIGURED) return GOOGLE_MESSAGES_AR.notConfigured;
  if (args.status === 401 || args.status === 403) {
    return GOOGLE_MESSAGES_AR.unknownAccount;
  }
  if (args.message?.trim()) {
    const suffix = args.code ? ` (${args.code})` : '';
    return `${args.message.trim()}${suffix}`;
  }
  if (args.code) return `${GOOGLE_MESSAGES_AR.generic} (${args.code})`;
  return GOOGLE_MESSAGES_AR.generic;
}

/** Google's own failure reasons, mapped to Arabic. */
export function describeGooglePopupError(error: string): string {
  if (error === 'access_denied' || error === 'user_cancel') return GOOGLE_MESSAGES_AR.cancelled;
  if (error === 'popup_closed') return GOOGLE_MESSAGES_AR.cancelled;
  if (error === 'popup_failed_to_open') return GOOGLE_MESSAGES_AR.popupBlocked;
  if (error === 'idpiframe_initialization_failed') return GOOGLE_MESSAGES_AR.network;
  return GOOGLE_MESSAGES_AR.generic;
}

export const GOOGLE_CLIENT_ID_ENV = 'VITE_GOOGLE_CLIENT_ID';

/**
 * The client id, or null when the build has none.
 *
 * Read literally: Vite replaces `import.meta.env.VITE_GOOGLE_CLIENT_ID` textually,
 * so an indirection would survive into the bundle as `undefined`.
 */
export function googleClientId(): string | null {
  try {
    const raw = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (typeof raw !== 'string') return null;
    const trimmed = raw.trim();
    return trimmed.length > 0 ? trimmed : null;
  } catch {
    return null;
  }
}
