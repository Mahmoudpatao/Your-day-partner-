/**
 * The sign-up screen must reach Core's registration endpoint — never login.
 *
 * Reported symptom: the button did nothing and the console showed
 * POST /auth/staff/login. This test drives the real HttpCoreGateway and asserts
 * on the URL that leaves the client, because that is exactly the evidence the
 * browser gave us.
 */

import { describe, expect, it } from 'vitest';
import { HttpCoreGateway } from './HttpCoreGateway';
import { CoreHttpClient } from '../http/CoreHttpClient';
import { SessionStore } from '../http/sessionStore';
import { resolveCoreConfig } from '../http/config';
import { CoreError } from '../http/errors';
import { createFakeFetch, jsonResponse, TEST_BASE_URL } from '../http/testUtils';
import type { ProviderSignupRequest } from '../contracts/registration';
import { describeSignupFailure } from '../contracts/registration';

function build(response: { status?: number; body: unknown }) {
  const { fetchImpl, requests } = createFakeFetch([
    () => jsonResponse({ status: response.status ?? 200, body: response.body }),
  ]);
  const session = new SessionStore();
  const client = new CoreHttpClient({
    config: resolveCoreConfig({ mode: 'http', baseUrl: TEST_BASE_URL }),
    session,
    fetchImpl,
  });
  return { gw: new HttpCoreGateway({ http: client, session }), requests };
}

const payload: ProviderSignupRequest = {
  providerName: 'مجموعة ليلة العمر',
  ownerName: 'أحمد محمود',
  email: 'Owner@Example.COM',
  phone: '+20 100 000 0001',
  password: 'Secret#12345',
  businessName: 'مجموعة ليلة العمر',
  businessType: 'wedding_hall',
};

describe('registration routing', () => {
  it('posts to /providers, not /auth/staff/login', async () => {
    const { gw, requests } = build({
      status: 201,
      body: { provider: { id: 'prov-1', name: 'مجموعة ليلة العمر' } },
    });

    const result = await gw.signupProvider(payload);

    expect(requests).toHaveLength(1);
    expect(requests[0].url).toBe(`${TEST_BASE_URL}/providers`);
    expect(requests[0].url).not.toContain('/auth/staff/login');
    expect(result.providerId).toBe('prov-1');
  });

  it('sends the password as ownerPassword — the name Core destructures', async () => {
    // Core does `const { ownerPassword, ...rest } = body`, so `password` would
    // leave ownerPassword undefined and the owner would exist with no credential.
    const { gw, requests } = build({ status: 201, body: { provider: { id: 'prov-1' } } });

    await gw.signupProvider(payload);

    const body = requests[0].body as Record<string, unknown>;
    expect(body.ownerPassword).toBe('Secret#12345');
    expect(body).not.toHaveProperty('password');
  });

  it('normalises the email and the phone before sending', async () => {
    const { gw, requests } = build({ status: 201, body: { provider: { id: 'prov-1' } } });

    await gw.signupProvider(payload);

    const body = requests[0].body as Record<string, string>;
    expect(body.email).toBe('owner@example.com');
    expect(body.phone).toBe('+201000000001');
  });

  it('a 409 surfaces as a CoreError carrying the server code and status', async () => {
    const { gw } = build({
      status: 409,
      body: { code: 'email_already_registered', message: 'an account uses this email' },
    });

    await expect(gw.signupProvider(payload)).rejects.toMatchObject({
      status: 409,
      serverCode: 'email_already_registered',
    });
  });

  it('a 201 without a provider id is a failure, not a fake success', async () => {
    const { gw } = build({ status: 201, body: {} });

    await expect(gw.signupProvider(payload)).rejects.toBeInstanceOf(CoreError);
  });

  it('does not sign anyone in: Core sends no token and no session is written', async () => {
    const { gw } = build({ status: 201, body: { provider: { id: 'prov-1' } } });

    await gw.signupProvider(payload);

    // 201 { provider } deliberately carries no access token.
    expect(await gw.getCurrentSession()).toBeNull();
  });
});

describe('a 409 is shown as Core wrote it', () => {
  it('keeps the server sentence verbatim, with its code', async () => {
    const { gw } = build({
      status: 409,
      body: {
        code: 'provider_exists',
        message: 'يوجد مزود بنفس السجل التجاري',
      },
    });

    const err = await gw.signupProvider(payload).catch((e) => e);

    expect(err).toBeInstanceOf(CoreError);
    const shown = describeSignupFailure({
      status: err.status,
      serverCode: err.serverCode,
      serverMessage: err.serverMessage,
    });
    expect(shown).toContain('يوجد مزود بنفس السجل التجاري');
    expect(shown).toContain('provider_exists');
  });

  it('falls back to the account-exists sentence when Core sends no prose', () => {
    expect(describeSignupFailure({ status: 409 })).toContain('الحساب موجود بالفعل');
  });
});
