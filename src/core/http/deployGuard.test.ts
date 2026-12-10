/**
 * Deployment guard.
 *
 * The failure this prevents: a Pages build with no Core origin succeeds and
 * ships a site running in local mode — showing seeded demo rows as if they were
 * the provider's real bookings. Nothing looks broken, which is the danger.
 */

import { describe, expect, it } from 'vitest';
import { assertDeployableConfig, buildCoreConfig } from './config';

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

  it('passes when both are configured', () => {
    expect(() =>
      assertDeployableConfig({
        isDeploy: true,
        mode: 'http',
        baseUrl: 'https://api.yourdaypartner.com',
      })
    ).not.toThrow();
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
