/**
 * Guard tests for Core client configuration.
 *
 * These exist because of a real defect found during implementation: Vite
 * replaces `import.meta.env.NAME` by literal text substitution. A dynamic read
 * (`import.meta.env[key]`) compiles fine, passes Node tests, and then silently
 * yields `undefined` in the production bundle — leaving the ERP in local mode
 * with a base URL configured. Configuration must fail loudly, never silently.
 */

import { describe, it, expect } from 'vitest';
import { resolveCoreConfig, CORE_CLIENT_DEFAULTS } from './config';
import { CoreConfigError } from './errors';

describe('resolveCoreConfig', () => {
  it('defaults to local mode', () => {
    expect(resolveCoreConfig().mode).toBe('local');
  });

  it('throws when http mode has no base URL', () => {
    expect(() => resolveCoreConfig({ mode: 'http' })).toThrow(CoreConfigError);
    expect(() => resolveCoreConfig({ mode: 'http' })).toThrow(/VITE_CORE_BASE_URL/);
  });

  it('throws on a base URL without a scheme', () => {
    expect(() => resolveCoreConfig({ mode: 'http', baseUrl: 'core.local' })).toThrow(/http/);
  });

  it('throws on an unknown mode', () => {
    expect(() => resolveCoreConfig({ mode: 'cloud' })).toThrow(/غير صالحة/);
  });

  it('normalises trailing slashes so paths concatenate correctly', () => {
    const cfg = resolveCoreConfig({ mode: 'http', baseUrl: 'http://core.test///' });
    expect(cfg.baseUrl).toBe('http://core.test');
  });

  it('is case-insensitive about the mode', () => {
    const cfg = resolveCoreConfig({ mode: ' HTTP ', baseUrl: 'http://core.test' });
    expect(cfg.mode).toBe('http');
  });

  it('applies the specified defaults: 15s timeout, 60s refresh margin', () => {
    const cfg = resolveCoreConfig({ mode: 'local' });
    expect(cfg.timeoutMs).toBe(15_000);
    expect(cfg.refreshMarginMs).toBe(60_000);
    expect(CORE_CLIENT_DEFAULTS.timeoutMs).toBe(15_000);
  });
});
