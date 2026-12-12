/**
 * Deployment guard.
 *
 * The failure this prevents: a Pages build with no Core origin succeeds and
 * ships a site running in local mode — showing seeded demo rows as if they were
 * the provider's real bookings. Nothing looks broken, which is the danger.
 */

import { describe, expect, it } from 'vitest';
import { assertDeployableConfig, buildCoreConfig, GOOGLE_CLIENT_ID_PATTERN } from './config';

const GOOGLE_CLIENT_ID = '459940717561-u9nfs6jtuo18auc5978fqtask0c89d5h.apps.googleusercontent.com';

describe('assertDeployableConfig', () => {
  it('does nothing outside a deployment build', () => {
    // A developer's local `vite build` must stay untouched.
    expect(() =>
      assertDeployableConfig({ isDeploy: false, mode: 'local', baseUrl: '' })
    ).not.toThrow();
  });

  it('fails when deploying in local mode', () => {
    expect(() => assertDeployableConfig({ isDeploy: true, mode: 'local' })).toThrow(
      /VITE_CORE_MODE=http/
    );
  });

  it('fails when mode is unset at all', () => {
    expect(() => assertDeployableConfig({ isDeploy: true })).toThrow();
  });

  it('fails when the origin is missing', () => {
    expect(() =>
      assertDeployableConfig({ isDeploy: true, mode: 'http', baseUrl: '' })
    ).toThrow(/VITE_CORE_BASE_URL/);
  });

  it('fails when the Google client id is missing', () => {
    // Without it the login screen renders no Google button at all, so the
    // feature the deploy was meant to ship is silently absent.
    expect(() =>
      assertDeployableConfig({
        isDeploy: true,
        mode: 'http',
        baseUrl: 'https://api.yourdaypartner.com',
      })
    ).toThrow(/VITE_GOOGLE_CLIENT_ID/);
  });

  it('fails on an empty or whitespace-only client id', () => {
    for (const googleClientId of ['', '   ']) {
      expect(() =>
        assertDeployableConfig({
          isDeploy: true,
          mode: 'http',
          baseUrl: 'https://api.yourdaypartner.com',
          googleClientId,
        })
      ).toThrow(/VITE_GOOGLE_CLIENT_ID/);
    }
  });

  it('fails on a client id of the wrong shape', () => {
    // A copy mistake would otherwise only surface as an opaque 400 from Google
    // after deploy.
    expect(() =>
      assertDeployableConfig({
        isDeploy: true,
        mode: 'http',
        baseUrl: 'https://api.yourdaypartner.com',
        googleClientId: 'not-a-client-id',
      })
    ).toThrow(/apps\.googleusercontent\.com/);
  });

  it('passes when everything is configured', () => {
    expect(() =>
      assertDeployableConfig({
        isDeploy: true,
        mode: 'http',
        baseUrl: 'https://api.yourdaypartner.com',
        googleClientId: GOOGLE_CLIENT_ID,
      })
    ).not.toThrow();
  });

  it('does not demand a client id outside a deployment build', () => {
    expect(() =>
      assertDeployableConfig({ isDeploy: false, mode: 'http', baseUrl: 'https://x' })
    ).not.toThrow();
  });
});

describe('the client id pattern', () => {
  it('accepts a real Google web client id', () => {
    expect(GOOGLE_CLIENT_ID_PATTERN.test(GOOGLE_CLIENT_ID)).toBe(true);
  });

  it('rejects things that are not one', () => {
    for (const bad of ['', 'abc', '459940717561.apps.googleusercontent.com', 'x@y.com']) {
      expect(GOOGLE_CLIENT_ID_PATTERN.test(bad), bad).toBe(false);
    }
  });
});

describe('buildCoreConfig stays pure and consistent', () => {
  it('defaults to local with no input', () => {
    expect(buildCoreConfig({}).mode).toBe('local');
  });
  it('normalises the base URL', () => {
    expect(
      buildCoreConfig({ mode: 'http', baseUrl: 'https://api.yourdaypartner.com/' }).baseUrl
    ).toBe('https://api.yourdaypartner.com');
  });
  it('still rejects http without an origin', () => {
    expect(() => buildCoreConfig({ mode: 'http' })).toThrow();
  });
});
