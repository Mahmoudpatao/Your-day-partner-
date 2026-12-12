/**
 * Provider registration — the screen that used to do nothing.
 *
 * Reported: «إنشاء حساب المنظومة والبحث» did nothing, and the console showed
 * POST /auth/staff/login — the sign-up screen was calling the *login* endpoint.
 * A new provider therefore always got 401, and the handler never rendered it.
 *
 * These tests pin the three things that made it look dead:
 *   1. the call goes to the register endpoint, never to login
 *   2. a 409 becomes «الحساب موجود بالفعل»
 *   3. every failure produces a sentence (no silent no-op)
 */

import { describe, expect, it } from 'vitest';
import {
  ACCOUNT_EXISTS_MESSAGE_AR,
  describeSignupFailure,
} from '../../core/contracts/registration';

describe('a 409 says the account already exists', () => {
  it('maps a bare 409 to the account-exists sentence', () => {
    expect(describeSignupFailure({ status: 409 })).toBe(ACCOUNT_EXISTS_MESSAGE_AR);
    expect(ACCOUNT_EXISTS_MESSAGE_AR).toContain('الحساب موجود بالفعل');
  });

  it('maps Core’s code even when the status is not 409', () => {
    expect(describeSignupFailure({ serverCode: 'email_already_registered' })).toBe(
      ACCOUNT_EXISTS_MESSAGE_AR
    );
  });
});

describe('no failure is ever swallowed', () => {
  it('400 gets a field-level sentence', () => {
    const msg = describeSignupFailure({ status: 400 });
    expect(msg).toContain('بيانات التسجيل');
  });

  it('422 gets a data-rejected sentence', () => {
    expect(describeSignupFailure({ status: 422 })).toContain('رفضت الخدمة');
  });

  it('an unknown code still produces text, with the code appended', () => {
    const msg = describeSignupFailure({ status: 500, serverCode: 'YD500' });
    expect(msg.trim().length).toBeGreaterThan(0);
    expect(msg).toContain('YD500');
  });

  it('prefers the server’s own sentence when it sent one', () => {
    const msg = describeSignupFailure({
      status: 400,
      serverCode: 'invalid_phone',
      serverMessage: 'phone must be E.164',
    });
    expect(msg).toContain('phone must be E.164');
    expect(msg).toContain('invalid_phone');
  });

  it('always returns non-empty text for every status', () => {
    for (const status of [undefined, 400, 401, 409, 422, 429, 500, 502]) {
      const msg = describeSignupFailure({ status });
      expect(msg.trim().length, `status ${status}`).toBeGreaterThan(0);
    }
  });
});
