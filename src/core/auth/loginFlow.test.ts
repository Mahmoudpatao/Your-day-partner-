/**
 * End-to-end: a real Core login response must open the dashboard.
 *
 * Simulates what AuthContext does — loginStaff, applyCoreSession, hasPermission —
 * against the recorded Core profile, and asserts the exact gate
 * ProviderWorkspaceLayout applies for `currentView === 'dashboard'`.
 */

import { describe, expect, it } from 'vitest';
import { HttpCoreGateway } from '../gateway/HttpCoreGateway';
import { CoreHttpClient } from '../http/CoreHttpClient';
import { SessionStore } from '../http/sessionStore';
import { resolveCoreConfig } from '../http/config';
import { createFakeFetch, jsonResponse, TEST_BASE_URL } from '../http/testUtils';
import { LOGIN_RESPONSE, SESSION_PROFILE } from '../http/__fixtures__/coreResponses';
import { translateCorePermissions, CORE_ROLE_PERMISSIONS } from './permissions';

function build() {
  const { fetchImpl } = createFakeFetch([() => jsonResponse({ body: LOGIN_RESPONSE })]);
  const session = new SessionStore();
  const client = new CoreHttpClient({
    config: resolveCoreConfig({ mode: 'http', baseUrl: TEST_BASE_URL }),
    session,
    fetchImpl,
  });
  return { gw: new HttpCoreGateway({ http: client, session }), session };
}

describe('owner login opens the dashboard', () => {
  it('loginStaff returns the profile, and its permissions open the dashboard gate', async () => {
    const { gw } = build();

    const user = await gw.loginStaff('owner@example.com', 'secret');

    // What AuthContext.applyCoreSession stores, then what hasPermission reads.
    const actionSet = translateCorePermissions(user.permissions);
    const requiredPermission = 'view_dashboard'; // VIEW_REQUIRED_PERMISSIONS.dashboard
    const accessDenied = !actionSet.has(requiredPermission);

    expect(accessDenied).toBe(false);
  });

  it('the same holds for the flat session profile after a refresh', () => {
    const actionSet = translateCorePermissions(SESSION_PROFILE.permissions);
    expect(actionSet.has('view_dashboard')).toBe(true);
  });

  it('an owner reaches every view the layout can render', () => {
    // The full owner set from fn_permissions. (The recorded fixture carries only
    // bookings.* — it was captured from a narrower session, so it cannot exercise
    // the invoice/ledger gates; see docs/audit/permissions.md.)
    const actionSet = translateCorePermissions(CORE_ROLE_PERMISSIONS.owner);

    // A representative slice of VIEW_REQUIRED_PERMISSIONS across sectors.
    const gates = [
      'view_dashboard',
      'hall.view',
      'dress.view',
      'suit.view',
      'dj.view',
      'cars.view',
      'flower.view',
      'makeup.view',
      'barber.view',
      'accessory.view',
      'manage_bookings',
      'view_invoices',
      'record_payments',
      'manage_catalog',
      'manage_employees',
      'manage_branches',
      'view_reports',
      'send_messages',
      'view_subscriptions',
    ];
    const denied = gates.filter((g) => !actionSet.has(g));
    expect(denied).toEqual([]);
  });
});
