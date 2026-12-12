/**
 * The removed demo panel must stay removed.
 *
 * Reads the real AuthView.tsx — not a fixture — because the point is the file
 * that ships. Then feeds the same rules synthetic sources to prove each rule
 * actually catches the thing it claims to catch (a rule that never fires is
 * indistinguishable from no rule).
 */

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  REMOVED_DEMO_NAMES,
  REMOVED_PANEL_TEXT,
  REMOVED_USER_IDS,
  SUB_HEADER,
  inspectAuthViewSource,
} from './check_auth_view_source.mjs';

const source = readFileSync(path.resolve('src/components/views/AuthView.tsx'), 'utf8');

describe('AuthView.tsx as committed', () => {
  it('has no demo names, panel text or quick-login ids', () => {
    expect(inspectAuthViewSource(source)).toEqual([]);
  });

  it('renders the dictated sub-header', () => {
    expect(source).toContain(`>${SUB_HEADER}</p>`);
    expect(source).not.toContain('أدخل بيانات حسابك أو اختر');
  });

  it('keeps the demo password out of the initial state', () => {
    expect(source).not.toContain('password123');
  });

  it('keeps the fields the task says not to touch', () => {
    expect(source).toContain('handleLoginSubmit');
    expect(source).toContain('type="password"');
    expect(source).toContain('GoogleSignInButton');
    expect(source).toContain('إنشاء حساب جديد');
  });
});

describe('each rule actually fires', () => {
  it('catches a reinstated demo name', () => {
    const bad = `children: '${REMOVED_DEMO_NAMES[0]}'`;
    expect(inspectAuthViewSource(bad).join(' ')).toContain('demo name back');
  });

  it('catches a reinstated panel heading', () => {
    for (const text of REMOVED_PANEL_TEXT) {
      expect(inspectAuthViewSource(text).length, text).toBeGreaterThan(0);
    }
  });

  it('catches a reinstated quick-login id', () => {
    for (const id of REMOVED_USER_IDS) {
      expect(inspectAuthViewSource(`onClick={() => handleQuickLogin('${id}')}`).length).toBeGreaterThan(0);
    }
  });

  it('catches handleQuickLogin and switchUser', () => {
    expect(inspectAuthViewSource('const handleQuickLogin = (id) => switchUser(id);')).toEqual(
      expect.arrayContaining(['handleQuickLogin is back', 'switchUser is being called again'])
    );
  });

  it('catches a demo address or password in the initial state', () => {
    expect(inspectAuthViewSource("useState('ahmed@laylatelomr.eg')").join(' ')).toContain(
      'demo address is pre-filled'
    );
    expect(inspectAuthViewSource("useState('password123')").join(' ')).toContain(
      'demo password is pre-filled'
    );
  });

  it('catches a demo address used as a placeholder', () => {
    expect(inspectAuthViewSource('placeholder="admin@laylatelomr.eg"').join(' ')).toContain(
      'placeholder'
    );
  });

  it('leaves a clean source alone', () => {
    expect(inspectAuthViewSource("const [email, setEmail] = useState('');")).toEqual([]);
  });
});
