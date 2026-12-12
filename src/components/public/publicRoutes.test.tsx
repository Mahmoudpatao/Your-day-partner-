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

  it('the final copy is live: no draft marker anywhere', () => {
    for (const route of PUBLIC_ROUTES) {
      const html = renderToStaticMarkup(<LegalPage route={route} />);
      // Both spellings, so the assertion cannot be dodged by a diacritic.
      expect(html, route).not.toContain('مسوَّدة');
      expect(html, route).not.toContain('مسودة');
      expect(html, route).not.toContain('نسخة مسوَّدة');
    }
  });

  it('shows the owner’s text and the update date', () => {
    const privacy = renderToStaticMarkup(<LegalPage route="privacy" />);
    expect(privacy).toContain('آخر تحديث: ١٢ ديسمبر ٢٠٢٦');
    expect(privacy).toContain('بيانات الدخول');

    const terms = renderToStaticMarkup(<LegalPage route="terms" />);
    expect(terms).toContain('آخر تحديث: ١٢ ديسمبر ٢٠٢٦');
    expect(terms).toContain('١٢. التعديلات');
    expect(terms).toContain('جمهورية مصر العربية');
  });

  it('renders the bullets as list items, not as one run-on paragraph', () => {
    const terms = renderToStaticMarkup(<LegalPage route="terms" />);
    expect(terms).toContain('<ul');
    expect(terms).toContain('<li');
    expect(terms).toContain('تعطيل الخدمة أو إجراء اختبارات تحميل دون موافقة مكتوبة.');
  });

  it('uses H1 for the page name and H2 for sections', () => {
    const privacy = renderToStaticMarkup(<LegalPage route="privacy" />);
    expect(privacy.match(/<h1/g)?.length).toBe(1);
    expect(privacy).toMatch(/<h1[^>]*>سياسة الخصوصية<\/h1>/);
    expect(privacy).toMatch(/<h2[^>]*>من نحن<\/h2>/);
    expect(privacy).toMatch(/<h2[^>]*>مدة الاحتفاظ<\/h2>/);
  });

  it('the app-level /privacy render carries the final text too', () => {
    const fetchSpy = vi.fn();
    (globalThis as { fetch?: unknown }).fetch = fetchSpy;
    stubWindow('/privacy');

    const html = renderToStaticMarkup(<App />);

    expect(html).toContain('من نحن');
    expect(html).not.toContain('مسوَّدة');
    expect(fetchSpy).not.toHaveBeenCalled();
    delete (globalThis as { fetch?: unknown }).fetch;
  });

  it('each page links to the other', () => {
    const privacy = renderToStaticMarkup(<LegalPage route="privacy" />);
    expect(privacy).toContain('href="/terms"');
    const terms = renderToStaticMarkup(<LegalPage route="terms" />);
    expect(terms).toContain('href="/privacy"');
  });
});

describe('the final copy is complete: no bracketed placeholder survives', () => {
  const COMPANY = 'محمود مصطفي عبد العال للبرمجيات';
  const REGISTRATION = '105300100313096';
  const EMAIL = 'support@yourdaypartner.com';
  const PHONE = '01126264183';

  /** Visible text only: Tailwind class names such as bg-[#F8FAFC] contain "[". */
  const textOf = (html: string) => html.replace(/<[^>]*>/g, ' ');

  /** Every string the documents can render, headings included. */
  const allText = (): string[] => {
    const out: string[] = [];
    for (const doc of Object.values(LEGAL_DOCUMENTS)) {
      out.push(doc.title, doc.updatedOn, ...(doc.ownerLines ?? []));
      for (const section of doc.sections) {
        out.push(section.heading, ...section.paragraphs, ...(section.bullets ?? []));
      }
    }
    return out;
  };

  it('no "[" anywhere in legalContent', () => {
    const offenders = allText().filter((text) => text.includes('['));
    expect(offenders).toEqual([]);
  });

  it('no "]" either — a stray closer would mean a half-filled value', () => {
    expect(allText().filter((text) => text.includes(']'))).toEqual([]);
  });

  it('every one of the seven values was filled in', () => {
    const text = allText().join('\n');
    expect(text).toContain(COMPANY);
    expect(text).toContain(REGISTRATION);
    expect(text).toContain(EMAIL);
    expect(text).toContain(PHONE);
    expect(text).toContain('خلال ٣٠ يومًا');
    expect(text).toContain('نرد خلال ١٥ يوم عمل');
    expect(text).toContain('آخر ٣ أشهر');
    expect(text).toContain('محاكم القاهرة');
  });

  for (const route of PUBLIC_ROUTES) {
    it(`${route}: the rendered page has no "[" and shows the registration number`, () => {
      const html = renderToStaticMarkup(<LegalPage route={route} />);
      const text = textOf(html);
      expect(text).not.toContain('[');
      expect(text).not.toContain(']');
      expect(text).toContain(REGISTRATION);
      expect(text).toContain(COMPANY);
    });
  }

  it('the internal draft notice is absent from both pages', () => {
    for (const route of PUBLIC_ROUTES) {
      const html = renderToStaticMarkup(<LegalPage route={route} />);
      expect(html, route).not.toContain('نسخة مسوَّدة');
      expect(html, route).not.toContain('يُستبدل النص');
      expect(html, route).not.toContain('استشارة قانونية');
    }
  });

  it('privacy opens with the "من نحن" paragraph the owner dictated', () => {
    const html = renderToStaticMarkup(<LegalPage route="privacy" />);
    expect(html).toContain(
      'مؤسسة محمود مصطفي عبد العال للبرمجيات — سجل تجاري رقم 105300100313096 — القاهرة («نحن»)',
    );
    expect(html).toContain(
      'تشغّل منصة Your Day Partner لإدارة خدمات الأفراح، وتتيح لمزوّدي الخدمات إدارة منشآتهم وحجوزاتهم وعملائهم.',
    );
    expect(html).toContain('للتواصل: support@yourdaypartner.com — 01126264183.');
  });

  it('terms carries the two owner lines under the update date', () => {
    const html = renderToStaticMarkup(<LegalPage route="terms" />);
    const dateAt = html.indexOf('آخر تحديث');
    const nameAt = html.indexOf('مؤسسة محمود مصطفي عبد العال للبرمجيات');
    const registrationAt = html.indexOf(
      'سجل تجاري رقم 105300100313096 — القاهرة — مؤسسة فردية مسجلة بجمهورية مصر العربية',
    );

    expect(dateAt).toBeGreaterThan(-1);
    expect(nameAt).toBeGreaterThan(dateAt);
    expect(registrationAt).toBeGreaterThan(nameAt);
    // Both lines sit above the first section heading.
    expect(nameAt).toBeLessThan(html.indexOf('١. قبول الشروط'));
  });

  it('sections 10 and 11 read exactly as dictated', () => {
    const html = renderToStaticMarkup(<LegalPage route="terms" />);
    expect(html).toContain('الاسم والتصميم والكود ملك مؤسسة محمود مصطفي عبد العال للبرمجيات. لا يجوز استخدامها دون إذن.');
    expect(html).toContain('تخضع هذه الشروط لقوانين جمهورية مصر العربية، وتختص محاكم القاهرة بأي نزاع.');
  });

  it('the name is the triple form, never a shortened one', () => {
    const text = allText().join('\n');
    // "محمود مصطفي عبد العال" without the "للبرمجيات" suffix must not appear.
    expect(text).not.toMatch(/عبد العال(?! للبرمجيات)/);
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

const originalWindow = globalThis.window;

function stubWindow(pathname: string) {
  const win = new EventTarget() as unknown as Window & typeof globalThis;
  (win as unknown as { location: unknown }).location = { pathname };
  Object.defineProperty(globalThis, 'window', { value: win, configurable: true });
}

describe('the real router sends these paths to the public page', () => {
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
    expect(html).not.toContain('مسوَّدة');
    expect(fetchSpy).not.toHaveBeenCalled();
    delete (globalThis as { fetch?: unknown }).fetch;
  });

  it('/terms renders the terms page out of App', () => {
    stubWindow('/terms');

    const html = renderToStaticMarkup(<App />);

    expect(html).toContain('شروط الاستخدام');
  });
});
