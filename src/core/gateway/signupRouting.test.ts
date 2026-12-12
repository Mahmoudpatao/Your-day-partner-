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
  it('posts to /auth/providers/register, not /auth/staff/login', async () => {
    const { gw, requests } = build({
      status: 201,
      body: { providerId: 'prov-1', businessId: 'biz-1', status: 'active' },
    });

    const result = await gw.signupProvider(payload);

    expect(requests).toHaveLength(1);
    expect(requests[0].url).toBe(`${TEST_BASE_URL}/auth/providers/register`);
    expect(requests[0].url).not.toContain('/auth/staff/login');
    expect(result.providerId).toBe('prov-1');
  });

  it('normalises the email and the phone before sending', async () => {
    const { gw, requests } = build({
      status: 201,
      body: { providerId: 'prov-1', businessId: 'biz-1' },
    });

    await gw.signupProvider(payload);

    const body = requests[0].body as Record<string, string>;
    expect(body.email).toBe('owner@example.com');
    expect(body.phone).toBe('+201000000001');
    expect(body.password).toBe('Secret#12345');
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

  it('a 201 without a providerId is a failure, not a fake success', async () => {
    const { gw } = build({ status: 201, body: { status: 'active' } });

    await expect(gw.signupProvider(payload)).rejects.toBeInstanceOf(CoreError);
  });

  it('does not sign anyone in: no session is written on success', async () => {
    const { gw } = build({
      status: 201,
      body: { providerId: 'prov-1', businessId: 'biz-1' },
    });

    await gw.signupProvider(payload);

    expect(await gw.getCurrentSession()).toBeNull();
  });
});
