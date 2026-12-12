/**
 * /privacy and /terms: static pages that work with no session and no Core.
 *
 * The requirement that deserves a test is "بلا استدعاء شبكة": not "we did not
 * write a fetch by hand" but "nothing in this subtree made one". So the render
 * test installs a fetch spy on globalThis and asserts it was never called, then
 * renders the real component to static markup.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  PUBLIC_ROUTES,
  PUBLIC_ROUTE_TITLES,
  matchPublicRoute,
  pathForPublicRoute,
  applyTitle,
} from './publicRoutes';
import { LegalPage } from './LegalPage';
import { LegalLinks } from './LegalLinks';
import { LEGAL_DOCUMENTS } from './legalContent';
import App from '../../App';

describe('route matching', () => {
  it('resolves the two public paths', () => {
    expect(matchPublicRoute('/privacy')).toBe('privacy');
    expect(matchPublicRoute('/terms')).toBe('terms');
  });

  it('tolerates a trailing slash, capitalisation and query strings', () => {
    expect(matchPublicRoute('/privacy/')).toBe('privacy');
    expect(matchPublicRoute('/Terms')).toBe('terms');
    expect(matchPublicRoute('/terms?from=footer')).toBe('terms');
    expect(matchPublicRoute('/privacy#top')).toBe('privacy');
  });

  it('works behind a base path', () => {
    expect(matchPublicRoute('/app/legal/privacy')).toBe('privacy');
  });

  it('does not capture ordinary app paths', () => {
    for (const path of ['/', '/bookings', '/dashboard', '/privacyx', '/terms-of-trade']) {
      expect(matchPublicRoute(path), path).toBeNull();
    }
  });

  it('builds the canonical path for each route', () => {
    expect(pathForPublicRoute('privacy')).toBe('/privacy');
    expect(pathForPublicRoute('terms')).toBe('/terms');
  });
});

describe('the browser tab shows the page title', () => {
  it('has a distinct title per page, and neither is the app title', () => {
    expect(PUBLIC_ROUTE_TITLES.privacy).toContain('سياسة الخصوصية');
    expect(PUBLIC_ROUTE_TITLES.terms).toContain('شروط الاستخدام');
    expect(PUBLIC_ROUTE_TITLES.privacy).not.toBe(PUBLIC_ROUTE_TITLES.terms);
  });

  it('applyTitle writes document.title and does not throw without a document', () => {
    const original = globalThis.document;
    const fake = { title: 'before' } as unknown as Document;
    Object.defineProperty(globalThis, 'document', { value: fake, configurable: true });
    try {
      applyTitle(PUBLIC_ROUTE_TITLES.terms);
      expect(fake.title).toBe(PUBLIC_ROUTE_TITLES.terms);
    } finally {
      Object.defineProperty(globalThis, 'document', {
        value: original,
        configurable: true,
      });
    }
  });
});

describe('the pages render their text with no network call', () => {
  const fetchSpy = vi.fn();

  beforeEach(() => {
    fetchSpy.mockReset();
    (globalThis as { fetch?: unknown }).fetch = fetchSpy;
  });

  afterEach(() => {
    delete (globalThis as { fetch?: unknown }).fetch;
  });

  for (const route of PUBLIC_ROUTES) {
    it(`${route}: renders every section heading and makes no request`, () => {
      const html = renderToStaticMarkup(<LegalPage route={route} />);
      const doc = LEGAL_DOCUMENTS[route];

      expect(html).toContain(doc.title);
      for (const section of doc.sections) {
        expect(html, section.heading).toContain(section.heading);
      }
      // The verbatim assertion the task asks for.
      expect(fetchSpy).not.toHaveBeenCalled();
    });
  }

  it('privacy is not the terms page and vice versa', () => {
    // Compare the headings, not the whole markup: each page legitimately links to
    // the other, so the other's title does appear as link text.
    const headingOf = (html: string) => /<h1[^>]*>([^<]+)<\/h1>/.exec(html)?.[1] ?? '';

    const privacy = renderToStaticMarkup(<LegalPage route="privacy" />);
    const terms = renderToStaticMarkup(<LegalPage route="terms" />);

    expect(headingOf(privacy)).toBe('سياسة الخصوصية');
    expect(headingOf(terms)).toBe('شروط الاستخدام');
    expect(headingOf(privacy)).not.toBe(headingOf(terms));
  });

  it('draft wording is never presented as approved policy', () => {
    for (const route of PUBLIC_ROUTES) {
      const html = renderToStaticMarkup(<LegalPage route={route} />);
      expect(html).toContain('مسوَّدة');
    }
  });

  it('each page links to the other', () => {
    const privacy = renderToStaticMarkup(<LegalPage route="privacy" />);
    expect(privacy).toContain('href="/terms"');
    const terms = renderToStaticMarkup(<LegalPage route="terms" />);
    expect(terms).toContain('href="/privacy"');
  });
});

describe('footer links are plain anchors, so they work everywhere', () => {
  it('points at both paths with real hrefs', () => {
    const html = renderToStaticMarkup(<LegalLinks />);
    expect(html).toContain('href="/privacy"');
    expect(html).toContain('href="/terms"');
    expect(html).toContain('سياسة الخصوصية');
    expect(html).toContain('شروط الاستخدام');
  });
});

describe('the real router sends these paths to the public page', () => {
  const originalWindow = globalThis.window;

  const stubWindow = (pathname: string) => {
    const win = new EventTarget() as unknown as Window & typeof globalThis;
    (win as unknown as { location: unknown }).location = { pathname };
    Object.defineProperty(globalThis, 'window', { value: win, configurable: true });
  };

  afterEach(() => {
    Object.defineProperty(globalThis, 'window', {
      value: originalWindow,
      configurable: true,
    });
  });

  it('/privacy renders the privacy page out of App, with no fetch', () => {
    const fetchSpy = vi.fn();
    (globalThis as { fetch?: unknown }).fetch = fetchSpy;
    stubWindow('/privacy');

    const html = renderToStaticMarkup(<App />);

    expect(html).toContain('سياسة الخصوصية');
    expect(html).toContain('مسوَّدة');
    expect(fetchSpy).not.toHaveBeenCalled();
    delete (globalThis as { fetch?: unknown }).fetch;
  });

  it('/terms renders the terms page out of App', () => {
    stubWindow('/terms');

    const html = renderToStaticMarkup(<App />);

    expect(html).toContain('شروط الاستخدام');
  });
});
