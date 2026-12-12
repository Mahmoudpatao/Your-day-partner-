/**
 * "Sign in with Google" — button visibility, endpoint, and refusals.
 *
 * The Google Cloud work (origins for yourdaypartner.com, www, pages.dev) only
 * makes the consent popup possible; the token still has to be exchanged by Core.
 * The failure that matters in production is YD050: the *server* has no Google
 * client id. That must read as a deployment fault, not "try again".
 */

import { describe, expect, it } from 'vitest';
import {
  GOOGLE_AUTH_PATH,
  GOOGLE_NOT_CONFIGURED,
  describeGoogleFailure,
  describeGooglePopupError,
  normaliseClientId,
  shouldShowGoogleButton,
} from './googleAuth';

const CLIENT_ID = '459940717561-u9nfs6jtuo18auc5978fqtask0c89d5h.apps.googleusercontent.com';

describe('the button exists only where it can work', () => {
  it('is shown in http mode with a client id', () => {
    expect(shouldShowGoogleButton(true, CLIENT_ID)).toBe(true);
  });

  it('is hidden in http mode with no client id — a button that can only fail', () => {
    expect(shouldShowGoogleButton(true)).toBe(false);
    expect(shouldShowGoogleButton(true, '')).toBe(false);
    expect(shouldShowGoogleButton(true, '   ')).toBe(false);
    expect(shouldShowGoogleButton(true, null)).toBe(false);
  });

  it('is hidden in local mode — there is no server to verify a token', () => {
    expect(shouldShowGoogleButton(false)).toBe(false);
    expect(shouldShowGoogleButton(false, CLIENT_ID)).toBe(false);
  });
});

describe('the client id is normalised', () => {
  it('trims padding from a pasted value', () => {
    expect(normaliseClientId(`  ${CLIENT_ID}\n`)).toBe(CLIENT_ID);
  });

  it('treats empty, whitespace and non-strings as absent', () => {
    expect(normaliseClientId('')).toBeNull();
    expect(normaliseClientId('  ')).toBeNull();
    expect(normaliseClientId(undefined)).toBeNull();
    expect(normaliseClientId(null)).toBeNull();
  });
});

describe('the token goes to Core’s Google path', () => {
  it('targets /auth/google — Core’s route, not the password login', () => {
    // Verified against docs/core/reference/src/routes.mjs (~line 974).
    expect(GOOGLE_AUTH_PATH).toBe('/auth/google');
    expect(GOOGLE_AUTH_PATH).not.toBe('/auth/staff/login');
  });
});

describe('refusals are explained', () => {
  it('YD050 names the real cause: client id not configured on Core', () => {
    const msg = describeGoogleFailure({ status: 500, code: GOOGLE_NOT_CONFIGURED });
    expect(msg).toContain('YD050');
    expect(msg).toContain('خدمة Core');
    // Not a user mistake — must not blame the person.
    expect(msg).not.toContain('كلمة المرور غير صحيحة');
  });

  it('YD050 wins over the HTTP status', () => {
    // Core may answer 400/422; the code is the specific truth.
    expect(describeGoogleFailure({ status: 400, code: 'YD050' })).toContain('YD050');
  });

  it('401/403 means no staff account for that Google identity', () => {
    expect(describeGoogleFailure({ status: 401 })).toContain('حساب موظف');
    expect(describeGoogleFailure({ status: 403 })).toContain('حساب موظف');
  });

  it('an unknown code still produces text with the code', () => {
    const msg = describeGoogleFailure({ status: 502, code: 'YD777' });
    expect(msg.trim().length).toBeGreaterThan(0);
    expect(msg).toContain('YD777');
  });

  it('prefers Core’s own message when present', () => {
    const msg = describeGoogleFailure({ status: 400, code: 'bad_token', message: 'aud mismatch' });
    expect(msg).toContain('aud mismatch');
    expect(msg).toContain('bad_token');
  });

  it('never returns empty text', () => {
    for (const args of [{}, { status: 500 }, { code: 'x' }]) {
      expect(describeGoogleFailure(args).trim().length).toBeGreaterThan(0);
    }
  });
});

describe('popup failures are not silent', () => {
  it('a closed or denied popup says so', () => {
    expect(describeGooglePopupError('popup_closed')).toContain('أُلغي');
    expect(describeGooglePopupError('access_denied')).toContain('أُلغي');
  });

  it('a blocked popup explains the browser setting', () => {
    expect(describeGooglePopupError('popup_failed_to_open')).toContain('النوافذ المنبثقة');
  });

  it('an unknown popup error still returns a sentence', () => {
    expect(describeGooglePopupError('whatever').trim().length).toBeGreaterThan(0);
  });
});
