/**
 * The Google button on screen.
 *
 * Three distinct failures are covered, and they fail differently:
 *
 *   1. a build with no client id  → the button must not exist at all (not
 *      "exists and errors when pressed");
 *   2. the «أو» divider must not outlive the button it separates — an orphan
 *      separator above nothing is the visual version of a no-op control;
 *   3. neither decision may cost a network request.
 *
 * `.env.production` — the file that actually feeds the value on Cloudflare Pages
 * — is checked in scripts/envProduction.test.ts, because reading it needs Node
 * types this app's tsconfig deliberately excludes from src.
 */

import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { AuthContext } from '../../context/AuthContext';
import { GoogleSignInButton } from './GoogleSignInButton';
import { GoogleOrDivider } from './GoogleOrDivider';

const CLIENT_ID = '459940717561-u9nfs6jtuo18auc5978fqtask0c89d5h.apps.googleusercontent.com';

/** Minimal context: only the fields these components touch. */
const contextWith = (isCoreHttpMode: boolean) =>
  ({
    isCoreHttpMode,
    loginWithGoogle: vi.fn(async () => null),
  }) as unknown as React.ContextType<typeof AuthContext>;

const renderButton = (isCoreHttpMode: boolean, clientId: string | null) =>
  renderToStaticMarkup(
    <AuthContext.Provider value={contextWith(isCoreHttpMode)}>
      <GoogleSignInButton onError={() => {}} clientId={clientId} />
    </AuthContext.Provider>
  );

const renderBlock = (isCoreHttpMode: boolean, clientId: string | null) =>
  renderToStaticMarkup(
    <AuthContext.Provider value={contextWith(isCoreHttpMode)}>
      <GoogleOrDivider clientId={clientId}>
        <span>child-marker</span>
      </GoogleOrDivider>
    </AuthContext.Provider>
  );

describe('no client id → no Google control, and no stray divider', () => {
  it('renders no button at all', () => {
    for (const clientId of [null, '', '   ']) {
      expect(renderButton(true, clientId)).toBe('');
    }
  });

  it('renders no «أو» divider above nothing', () => {
    for (const clientId of [null, '', '   ']) {
      const html = renderBlock(true, clientId);
      expect(html).toBe('');
      expect(html).not.toContain('أو');
      expect(html).not.toContain('child-marker');
    }
  });

  it('in local mode the whole block is absent even with a client id', () => {
    expect(renderButton(false, CLIENT_ID)).toBe('');
    expect(renderBlock(false, CLIENT_ID)).toBe('');
  });
});

describe('with a client id in http mode the control appears', () => {
  it('renders the button with its label', () => {
    const html = renderButton(true, CLIENT_ID);
    expect(html).toContain('الدخول بجوجل');
    expect(html).toContain('<button');
  });

  it('tolerates a client id pasted with whitespace', () => {
    expect(renderButton(true, `  ${CLIENT_ID}\n`)).toContain('الدخول بجوجل');
  });

  it('renders the divider together with its child, in that order', () => {
    const html = renderBlock(true, CLIENT_ID);
    expect(html).toContain('أو');
    expect(html).toContain('child-marker');
    expect(html.indexOf('أو')).toBeLessThan(html.indexOf('child-marker'));
  });
});

describe('deciding costs no network call', () => {
  it('never touches fetch', () => {
    const spy = vi.fn();
    const original = (globalThis as { fetch?: unknown }).fetch;
    (globalThis as { fetch?: unknown }).fetch = spy;
    try {
      renderButton(true, CLIENT_ID);
      renderButton(true, null);
      renderButton(false, CLIENT_ID);
      renderBlock(true, CLIENT_ID);
      renderBlock(true, null);
      expect(spy).not.toHaveBeenCalled();
    } finally {
      (globalThis as { fetch?: unknown }).fetch = original;
    }
  });
});
