/**
 * Permission translation.
 *
 * The bug this closes: on real Core, a successful owner login landed on
 * "غير مصرح بالوصول (Access Denied)" asking for `view_dashboard` — a name Core
 * has never issued. Every screen gated behind an invented name was unreachable.
 */

import { describe, expect, it } from 'vitest';
import {
  CORE_PERMISSIONS,
  CORE_ROLE_PERMISSIONS,
  ERP_PERMISSION_MAP,
  translateCorePermissions,
  corePermissionFor,
} from './permissions';
import { SESSION_PROFILE } from '../http/__fixtures__/coreResponses';

const OWNER = CORE_ROLE_PERMISSIONS.owner;

describe('Core\'s vocabulary is fixed', () => {
  it('contains exactly the nine names from fn_permissions', () => {
    expect([...CORE_PERMISSIONS].sort()).toEqual(
      [
        'bookings.read',
        'bookings.write',
        'listings.write',
        'employees.write',
        'branches.write',
        'invoices.write',
        'ledger.read',
        'messages.write',
        'subscriptions.read',
      ].sort()
    );
  });

  it('never contains an ERP-invented name', () => {
    const invented = ['view_dashboard', 'manage_employees', 'dress.edit', 'hall.view'];
    for (const name of invented) {
      expect(CORE_PERMISSIONS).not.toContain(name as never);
    }
  });

  it('branch_manager and accountant match fn_permissions', () => {
    expect([...CORE_ROLE_PERMISSIONS.branch_manager].sort()).toEqual(
      ['bookings.read', 'bookings.write', 'listings.write', 'invoices.write', 'messages.write'].sort()
    );
    expect([...CORE_ROLE_PERMISSIONS.accountant].sort()).toEqual(
      ['invoices.write', 'ledger.read', 'messages.write'].sort()
    );
  });
});

describe('acceptance: an owner session opens the dashboard', () => {
  it('grants view_dashboard from an owner permission set', () => {
    const set = translateCorePermissions(OWNER);
    expect(set.has('view_dashboard')).toBe(true);
    // This is the exact check ProviderWorkspaceLayout makes for currentView
    // 'dashboard'; false here is the Access Denied screen.
  });

  it('works from the recorded session profile too', () => {
    const set = translateCorePermissions(SESSION_PROFILE.permissions);
    expect(set.has('view_dashboard')).toBe(true);
  });

  it('an owner is not blocked anywhere in the general screens', () => {
    const set = translateCorePermissions(OWNER);
    for (const action of [
      'view_dashboard',
      'manage_bookings',
      'manage_invoices',
      'record_payments',
      'manage_catalog',
      'manage_employees',
      'manage_branches',
      'view_reports',
      'send_messages',
      'view_subscriptions',
    ]) {
      expect(set.has(action)).toBe(true);
    }
  });

  it('an owner can open every sector screen', () => {
    const set = translateCorePermissions(OWNER);
    for (const action of [
      'hall.view',
      'hall.manage_bookings',
      'dress.edit',
      'dress.manage_fittings',
      'suit.manage_alterations',
      'dj.manage_packages',
      'cars.manage_vehicles',
      'flower.manage_services',
      'makeup.manage_kits',
      'barber.manage_chairs',
      'accessory.manage_inventory',
    ]) {
      expect(set.has(action)).toBe(true);
    }
  });
});

describe('the translation cannot over-grant', () => {
  it('an empty permission set grants nothing', () => {
    expect(translateCorePermissions([]).size).toBe(0);
  });

  it('an accountant gets no bookings or catalogue access', () => {
    const set = translateCorePermissions(CORE_ROLE_PERMISSIONS.accountant);
    // Invoices and ledger only — Core did not grant bookings.
    expect(set.has('manage_invoices')).toBe(true);
    expect(set.has('view_reports')).toBe(true);
    expect(set.has('manage_bookings')).toBe(false);
    expect(set.has('manage_catalog')).toBe(false);
    expect(set.has('manage_employees')).toBe(false);
    // The dashboard is a session gate, not bookings.read: the accountant signs in
    // to a real app. What stays closed is every card they have no capability for.
    expect(set.has('view_dashboard')).toBe(true);
  });

  it('a branch_manager cannot manage employees or branches', () => {
    const set = translateCorePermissions(CORE_ROLE_PERMISSIONS.branch_manager);
    expect(set.has('manage_employees')).toBe(false);
    expect(set.has('manage_branches')).toBe(false);
    expect(set.has('manage_subscriptions')).toBe(false);
    expect(set.has('manage_bookings')).toBe(true);
  });

  it('an unknown Core permission grants nothing extra', () => {
    const set = translateCorePermissions(['something.unheard.of']);
    expect(set.size).toBe(0);
  });

  it('a client cannot elevate by injecting an ERP name', () => {
    // A response claiming an ERP name directly must not be honoured: only Core's
    // own names, read through the map, produce grants. Not even the dashboard
    // opens, since Core recognised nothing in the array.
    const set = translateCorePermissions(['view_dashboard', 'manage_settings']);
    expect(set.size).toBe(0);
  });

  it('the dashboard opens for any role Core granted something', () => {
    for (const role of ['owner', 'branch_manager', 'accountant']) {
      const set = translateCorePermissions(CORE_ROLE_PERMISSIONS[role]);
      expect(set.has('view_dashboard'), role).toBe(true);
    }
    expect(translateCorePermissions([]).has('view_dashboard')).toBe(false);
  });
});

describe('map completeness', () => {
  it('every mapped target is a real Core permission', () => {
    for (const [action, core] of Object.entries(ERP_PERMISSION_MAP)) {
      if (core === null || typeof core === 'symbol') continue;
      expect(CORE_PERMISSIONS, `${action} → ${String(core)}`).toContain(core);
    }
  });

  it('only the two documented actions have no Core equivalent', () => {
    const unbacked = Object.entries(ERP_PERMISSION_MAP)
      .filter(([, core]) => core === null)
      .map(([action]) => action);
    expect(unbacked.sort()).toEqual(['manage_businesses', 'manage_settings']);
  });

  it('only view_dashboard is session-gated, and it needs no Core capability', () => {
    const sessionGated = Object.entries(ERP_PERMISSION_MAP)
      .filter(([, req]) => typeof req === 'symbol')
      .map(([action]) => action);
    expect(sessionGated).toEqual(['view_dashboard']);
    expect(corePermissionFor('view_dashboard')).toBeNull();
  });

  it('corePermissionFor explains a denial', () => {
    expect(corePermissionFor('dress.edit')).toBe('listings.write');
    expect(corePermissionFor('manage_settings')).toBeNull();
  });
});
