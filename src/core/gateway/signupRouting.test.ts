/**
 * Provider registration — contract pinned to fn_register_provider.
 *
 * Verified against Core: POST /providers (routes.mjs ~1533), body = the jsonb
 * that fn_register_provider(p_payload, p_password_hash) reads
 * (schema-halls-v1.sql ~2232), plus `ownerPassword`, which the route splits off
 * before the function sees it.
 *
 * The reporting symptom was a button that did nothing, with POST
 * /auth/staff/login in the console. This test asserts on the URL and body that
 * actually leave the client.
 */

import { describe, expect, it } from 'vitest';
import { HttpCoreGateway } from './HttpCoreGateway';
import { CoreHttpClient } from '../http/CoreHttpClient';
import { SessionStore } from '../http/sessionStore';
import { resolveCoreConfig } from '../http/config';
import { CoreError } from '../http/errors';
import { createFakeFetch, jsonResponse, TEST_BASE_URL } from '../http/testUtils';
import {
  describeSignupFailure,
  SIGNUP_SUCCESS_MESSAGE_AR,
  type ProviderSignupRequest,
} from '../contracts/registration';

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
  legalName: 'ليلة العمر للخدمات',
  email: 'Owner@Example.COM',
  phone: '+20 100 000 0001',
  city: 'القاهرة',
  password: 'Secret#12345',
};

describe('registration routing', () => {
  it('posts to /providers, not /auth/staff/login', async () => {
    const { gw, requests } = build({ status: 201, body: { provider: { id: 'prov-1' } } });

    const result = await gw.signupProvider(payload);

    expect(requests).toHaveLength(1);
    expect(requests[0].url).toBe(`${TEST_BASE_URL}/providers`);
    expect(requests[0].url).not.toContain('/auth/staff/login');
    expect(result.providerId).toBe('prov-1');
  });

  it('sends the password as ownerPassword — the name Core destructures', async () => {
    // Core does `const { ownerPassword, ...rest } = body`. `password` would leave
    // ownerPassword undefined and the provider would exist with no credential.
    const { gw, requests } = build({ status: 201, body: { provider: { id: 'prov-1' } } });

    await gw.signupProvider(payload);

    const body = requests[0].body as Record<string, unknown>;
    expect(body.ownerPassword).toBe('Secret#12345');
    expect(body).not.toHaveProperty('password');
  });

  it('sends only the keys fn_register_provider reads', async () => {
    const { gw, requests } = build({ status: 201, body: { provider: { id: 'prov-1' } } });

    await gw.signupProvider(payload);

    const body = requests[0].body as Record<string, unknown>;
    expect(Object.keys(body).sort()).toEqual(
      [
        'city',
        'email',
        'legalName',
        'ownerPassword',
        'phone',
        'providerName',
      ].sort()
    );
  });

  it('never sends ownerName, businessName or businessType — they are not in the contract', async () => {
    const { gw, requests } = build({ status: 201, body: { provider: { id: 'prov-1' } } });

    await gw.signupProvider(payload);

    const body = requests[0].body as Record<string, unknown>;
    expect(body).not.toHaveProperty('ownerName');
    expect(body).not.toHaveProperty('businessName');
    expect(body).not.toHaveProperty('businessType');
  });

  it('normalises email to lowercase and strips phone spaces', async () => {
    const { gw, requests } = build({ status: 201, body: { provider: { id: 'prov-1' } } });

    await gw.signupProvider(payload);

    const body = requests[0].body as Record<string, string>;
    expect(body.email).toBe('owner@example.com');
    expect(body.phone).toBe('+201000000001');
  });

  it('omits optional fields instead of sending empty strings', async () => {
    const { gw, requests } = build({ status: 201, body: { provider: { id: 'prov-1' } } });

    await gw.signupProvider({ providerName: 'مزود', password: 'Secret#12345' });

    const body = requests[0].body as Record<string, unknown>;
    expect(Object.keys(body).sort()).toEqual(['ownerPassword', 'providerName']);
  });

  it('a 201 without a provider id is a failure, not a fake success', async () => {
    const { gw } = build({ status: 201, body: {} });

    await expect(gw.signupProvider(payload)).rejects.toBeInstanceOf(CoreError);
  });

  it('does not sign anyone in: 201 { provider } carries no token', async () => {
    const { gw } = build({ status: 201, body: { provider: { id: 'prov-1' } } });

    await gw.signupProvider(payload);

    // 201 { provider } deliberately carries no access token.
    expect(await gw.getCurrentSession()).toBeNull();
  });

  it('a 409 surfaces Core’s status and code on the error', async () => {
    const { gw } = build({
      status: 409,
      body: { code: 'provider_exists', message: 'an account uses this email' },
    });

    await expect(gw.signupProvider(payload)).rejects.toMatchObject({
      status: 409,
      serverCode: 'provider_exists',
    });
  });
});

describe('a 409 or 400 is shown in Core’s own words', () => {
  it('keeps the server sentence verbatim, with its code', async () => {
    const { gw } = build({
      status: 409,
      body: { code: 'provider_exists', message: 'يوجد مزود بنفس السجل التجاري' },
    });

    const err = await gw.signupProvider(payload).catch((e) => e);

    const shown = describeSignupFailure({
      status: err.status,
      serverCode: err.serverCode,
      serverMessage: err.serverMessage,
    });
    expect(shown).toContain('يوجد مزود بنفس السجل التجاري');
    expect(shown).toContain('provider_exists');
  });

  it('keeps a 400 validation sentence too', () => {
    const shown = describeSignupFailure({
      status: 400,
      serverCode: 'validation_failed',
      serverMessage: 'p_payload: providerName is required',
    });
    expect(shown).toContain('providerName is required');
  });

  it('falls back to the account-exists sentence when Core sends no prose', () => {
    expect(describeSignupFailure({ status: 409 })).toContain('الحساب موجود بالفعل');
  });

  it('YD043 says no trial plan exists', () => {
    expect(describeSignupFailure({ status: 400, serverCode: 'YD043' })).toContain('YD043');
  });
});

describe('success copy promises only what Core created', () => {
  it('says provider, and sends the person to finish the business', () => {
    expect(SIGNUP_SUCCESS_MESSAGE_AR).toContain('المزوّد');
    expect(SIGNUP_SUCCESS_MESSAGE_AR).toContain('بيانات المنشأة');
    // Core creates no business, so the screen must not claim one.
    expect(SIGNUP_SUCCESS_MESSAGE_AR).not.toContain('تم إنشاء المنشأة');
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
