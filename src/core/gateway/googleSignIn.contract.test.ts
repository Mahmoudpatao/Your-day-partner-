/**
 * Pressing «الدخول بجوجل» must reach Core’s /auth/google with the idToken.
 *
 * The button's own tests prove visibility; the Google popup itself cannot open
 * in a test. What *can* be proven end to end is the contract behind the click:
 * `loginWithGoogle` posts the idToken Google issued to POST /auth/google — no
 * password, not the password login path — and the session Core answers with is
 * installed, so the caller really is signed in afterwards.
 *
 * Fake fetch, real client and gateway, asserted request body.
 */

import { describe, expect, it, vi } from 'vitest';
import { createCoreRuntime } from '../index';
import { GOOGLE_AUTH_PATH } from '../auth/googleAuth';

const OK_BODY = {
  accessToken: 'access-1',
  refreshToken: 'refresh-1',
  expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
  user: {
    userId: 'u1',
    userType: 'provider_staff',
    primaryRole: 'owner',
    displayName: 'Sara',
    phone: '01126264183',
    providerId: 'p1',
    permissions: ['booking.view'],
  },
};

interface Recorded {
  url: string;
  body: unknown;
}

function runtimeWith(body: unknown = OK_BODY) {
  const recorded: Recorded[] = [];
  const fetchImpl = vi.fn(async (input: unknown, init?: { body?: string }) => {
    recorded.push({
      url: String(input),
      body: init?.body ? JSON.parse(String(init.body)) : undefined,
    });
    return new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  });

  const runtime = createCoreRuntime({
    config: {
      mode: 'http',
      baseUrl: 'https://api.yourdaypartner.com',
      timeoutMs: 15_000,
      refreshMarginMs: 60_000,
    },
    fetchImpl: fetchImpl as unknown as typeof fetch,
    persistSession: false,
  });

  return { runtime, recorded };
}

describe('the idToken goes to Core’s /auth/google', () => {
  it('posts exactly { idToken } to the Google route', async () => {
    const { runtime, recorded } = runtimeWith();

    await runtime.httpGateway!.loginStaffWithGoogle('token-from-google');

    expect(recorded).toHaveLength(1);
    expect(recorded[0].url).toContain(GOOGLE_AUTH_PATH);
    expect(recorded[0].url).toContain('/auth/google');
    expect(recorded[0].body).toEqual({ idToken: 'token-from-google' });
  });

  it('never sends a password, and never uses the password login path', async () => {
    const { runtime, recorded } = runtimeWith();

    await runtime.httpGateway!.loginStaffWithGoogle('token-from-google');

    const sent = JSON.stringify(recorded[0].body);
    expect(sent).not.toContain('password');
    expect(recorded[0].url).not.toContain('/auth/staff/login');
  });

  it('passes the token through verbatim, not re-derived', async () => {
    const { runtime, recorded } = runtimeWith();
    const token = 'eyJhbGciOiJSUzI1NiJ9.payload.signature';

    await runtime.httpGateway!.loginStaffWithGoogle(token);

    expect((recorded[0].body as { idToken: string }).idToken).toBe(token);
  });

  it('installs the session Core returns, so the caller is signed in', async () => {
    const { runtime } = runtimeWith();

    const user = await runtime.httpGateway!.loginStaffWithGoogle('token-from-google');

    expect(user.displayName).toBe('Sara');
    expect(runtime.session!.getUser()?.displayName).toBe('Sara');
  });
});
