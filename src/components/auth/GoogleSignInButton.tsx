import React from 'react';
import { useAuth, useAuthMode } from '../../context/AuthContext';
import {
  shouldShowGoogleButton,
  describeGooglePopupError,
  googleClientId,
  normaliseClientId,
  GOOGLE_MESSAGES_AR,
  GOOGLE_CLIENT_ID_ENV,
} from '../../core/auth/googleAuth';

/**
 * "Continue with Google".
 *
 * Rendered only against real Core: in local mode there is no server to validate
 * a token, and a button that cannot work is worse than no button.
 *
 * The popup returns an `id_token` (implicit flow) which is handed straight to
 * Core. Nothing is decoded here for authorization — Core is the only authority
 * on who the person is.
 */

interface GoogleIdentityServices {
  accounts: {
    id: {
      initialize: (config: {
        client_id: string;
        callback: (r: { credential?: string }) => void;
      }) => void;
      prompt: (cb?: (n: { isNotDisplayed: () => boolean }) => void) => void;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleIdentityServices;
  }
}

const GIS_SRC = 'https://accounts.google.com/gsi/client';

function loadGis(): Promise<GoogleIdentityServices> {
  if (typeof window === 'undefined') return Promise.reject(new Error('no window'));
  if (window.google?.accounts?.id) return Promise.resolve(window.google);

  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GIS_SRC}"]`);
    const script = existing ?? document.createElement('script');
    script.src = GIS_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.google?.accounts?.id) resolve(window.google);
      else reject(new Error('gis_unavailable'));
    };
    script.onerror = () => reject(new Error('gis_load_failed'));
    if (!existing) document.head.appendChild(script);
  });
}

interface GoogleSignInButtonProps {
  onError: (message: string) => void;
  /**
   * Test seam. In the app this is omitted and the value comes from the build's
   * `import.meta.env`, which the test runner cannot substitute per-test.
   */
  clientId?: string | null;
}

export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({
  onError,
  clientId: clientIdProp,
}) => {
  // Only `loginWithGoogle` needs the full context; visibility needs one flag, and
  // the sign-up screen renders this button outside AuthProvider on purpose.
  const { loginWithGoogle } = useAuth();
  const { isCoreHttpMode } = useAuthMode();
  const [busy, setBusy] = React.useState(false);
  const clientId =
    clientIdProp === undefined ? googleClientId() : normaliseClientId(clientIdProp);

  // No client id in this build → no button. A button that can only fail is a
  // control without a path, and the rule here is that such a control must not
  // be shown at all.
  if (!shouldShowGoogleButton(isCoreHttpMode, clientId)) return null;

  const handleClick = async () => {
    if (!clientId) {
      // Unreachable while the guard above stands; kept so the state cannot
      // silently degrade into a click that does nothing.
      // Not a user error: the build is missing the public client id.
      onError(
        `الدخول بجوجل غير مضبوط في هذا البناء: ${GOOGLE_CLIENT_ID_ENV} غير موجود. ` +
          'سجّل الدخول بالبريد وكلمة المرور.'
      );
      return;
    }

    setBusy(true);
    try {
      const gis = await loadGis();
      const idToken = await new Promise<string>((resolve, reject) => {
        gis.accounts.id.initialize({
          client_id: clientId,
          callback: (r) => {
            if (r.credential) resolve(r.credential);
            else reject(new Error('no_credential'));
          },
        });
        gis.accounts.id.prompt((notification) => {
          if (notification.isNotDisplayed()) reject(new Error('popup_failed_to_open'));
        });
      });

      const failure = await loginWithGoogle(idToken);
      if (failure) onError(failure);
    } catch (err) {
      const name = err instanceof Error ? err.message : 'unknown';
      onError(describeGooglePopupError(name));
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      className="w-full h-11 bg-white border border-[#E2E8F0] hover:border-[#582F8E]/40 text-[#1E293B] font-bold text-sm rounded-[12px] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
      aria-label={GOOGLE_MESSAGES_AR.generic}
    >
      {busy ? (
        <span className="w-4 h-4 border-2 border-[#582F8E] border-t-transparent rounded-full animate-spin" />
      ) : (
        <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0 0 12 24Z"
          />
          <path
            fill="#FBBC05"
            d="M5.4 14.4a7.2 7.2 0 0 1 0-4.6V6.7H1.4a12 12 0 0 0 0 10.8l4-3.1Z"
          />
          <path
            fill="#EA4335"
            d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.7l4 3.1C6.3 6.9 8.9 4.8 12 4.8Z"
          />
        </svg>
      )}
      <span>الدخول بجوجل</span>
    </button>
  );
};
