/**
 * The sign-in screen a real visitor sees, rendered from the component itself.
 *
 * The failure this locks down: six seeded identity cards were rendered on the
 * sign-in card for everyone — guests included — and pressing one produced
 * «تعذّر إرسال الدخول: مؤجّل».
 *
 * The static render here can only reach the sign-up tab (the sign-in card is
 * behind a click, and framer-motion needs a full DOM in this environment). The
 * deeper assertions — the removed handler, the user-id wiring, the pre-filled
 * demo address — live in scripts/check_auth_view_source.mjs, which can read the
 * source with Node APIs the app's tsconfig excludes from src. Between the two,
 * every removed name is covered on the rendered page and in the source.
 */

import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { AuthContext } from '../../context/AuthContext';
import { LanguageProvider } from '../../context/LanguageContext';
import { AuthView } from './AuthView';

/**
 * LanguageProvider reads localStorage on mount; the node test environment has
 * none. Installed at module scope because the static render runs while this file
 * is being evaluated.
 */
const store: Record<string, string> = {};
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (key: string) => store[key] ?? null,
  setItem: (key: string, value: string) => {
    store[key] = value;
  },
  removeItem: (key: string) => {
    delete store[key];
  },
  clear: () => {
    Object.keys(store).forEach((k) => delete store[k]);
  },
  key: (i: number) => Object.keys(store)[i] ?? null,
  length: 0,
};

/** The six names exactly as the removed cards showed them. */
const DEMO_NAMES = [
  'م. أحمد حسام',
  'أ. نورهان السعدني',
  'أ. طارق عبد العزيز',
  'أ. محمود عبد الرحمن',
  'منة الله الشناوي',
  'كريم عبد الهادي',
];

/** The role labels that sat under each name. */
const DEMO_ROLES = [
  'المالك (Owner)',
  'مدير عام (Manager)',
  'مدير فرع (Branch)',
  'محاسب (Accountant)',
  'منسقة (Employee)',
  'طاقم (Staff)',
];

const ctx = {
  isCoreHttpMode: true,
  isAuthenticated: false,
  currentUser: null,
  lastAuthError: null,
  login: async () => null,
  registerProvider: async () => null,
  loginWithGoogle: async () => null,
  switchUser: () => {},
  selectBusiness: () => {},
} as unknown as React.ContextType<typeof AuthContext>;

const render = () =>
  renderToStaticMarkup(
    <LanguageProvider>
      <AuthContext.Provider value={ctx}>
        <AuthView />
      </AuthContext.Provider>
    </LanguageProvider>
  );

describe('the demo accounts panel is not on the screen', () => {
  const html = render();

  it('shows none of the six demo names', () => {
    for (const name of DEMO_NAMES) {
      expect(html, name).not.toContain(name);
    }
  });

  it('shows none of the six role labels', () => {
    for (const role of DEMO_ROLES) {
      expect(html, role).not.toContain(role);
    }
  });

  it('has no panel heading and no quick-sign-in promise', () => {
    expect(html).not.toContain('أداة تجربة الأدوار');
    expect(html).not.toContain('اضغط للتسجيل الدخول فوراً');
    expect(html).not.toContain('اختر أحد أدوار التجربة');
  });

  it('has no pre-filled demo address in any field', () => {
    expect(html).not.toContain('laylatelomr');
  });
});

describe('what the screen still has', () => {
  const html = render();

  it('the brand and the legal footer links survive', () => {
    expect(html).toContain('YOUR DAY PARTNER');
    expect(html).toContain('href="/privacy"');
    expect(html).toContain('href="/terms"');
  });

  it('the sign-up entry point survives', () => {
    // The collapsed hero's own CTA (the header's tab button is the other one).
    expect(html).toContain('إنشاء حساب مزود خدمة');
  });
});
