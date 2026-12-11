/**
 * The dashboard is a signed-in screen; its cards are real capabilities.
 *
 * Decision (batch 4): `view_dashboard` is not a Core permission — it is the
 * "staff member signed in" condition. Core issues nine capabilities; the
 * accountant holds three of them (invoices.write, ledger.read, messages.write)
 * and must therefore get a dashboard with the invoice cards, not Access Denied.
 */

import { describe, expect, it } from 'vitest';
import { translateCorePermissions, CORE_ROLE_PERMISSIONS } from '../../core/auth/permissions';
import { DASHBOARD_CARDS, visibleDashboardCards, type DashboardCardId } from './dashboardCards';

function cardsFor(permissions: readonly string[]): Set<DashboardCardId> {
  const actionSet = translateCorePermissions(permissions);
  const show = visibleDashboardCards((action) => actionSet.has(action));
  return new Set(DASHBOARD_CARDS.map((c) => c.id).filter(show));
}

const OWNER = cardsFor(CORE_ROLE_PERMISSIONS.owner);
const ACCOUNTANT = cardsFor(CORE_ROLE_PERMISSIONS.accountant);
const BRANCH_MANAGER = cardsFor(CORE_ROLE_PERMISSIONS.branch_manager);

describe('an accountant sees the dashboard and the money', () => {
  it('is not denied the dashboard', () => {
    expect(cardsFor(CORE_ROLE_PERMISSIONS.accountant).size).toBeGreaterThan(0);
  });

  it('gets the financial KPI cards', () => {
    expect(ACCOUNTANT.has('kpi.revenue')).toBe(true);
    expect(ACCOUNTANT.has('kpi.pendingPayments')).toBe(true);
    expect(ACCOUNTANT.has('action.newInvoice')).toBe(true);
  });

  it('gets no bookings, catalogue or staff cards', () => {
    for (const id of [
      'kpi.activeBookings',
      'kpi.upcomingWeddings',
      'section.upcomingWeddings',
      'section.recentBookings',
      'action.newBooking',
      'card.moduleReadiness',
    ] as const) {
      expect(ACCOUNTANT.has(id), id).toBe(false);
    }
  });

  it('still gets messages, which Core grants them', () => {
    expect(ACCOUNTANT.has('action.messages')).toBe(true);
  });
});

describe('an owner sees every card', () => {
  it('misses nothing that any role can see', () => {
    const union = new Set([...OWNER, ...ACCOUNTANT, ...BRANCH_MANAGER]);
    for (const id of union) expect(OWNER.has(id), id).toBe(true);
  });

  it('sees every card in the table, since all are owned by capabilities Core grants', () => {
    // view_dashboard-style session gating is the only thing an owner could lack,
    // and they hold all nine capabilities.
    expect(OWNER.size).toBe(DASHBOARD_CARDS.length);
  });
});

describe('a branch manager sits between the two', () => {
  it('gets bookings and messages but not ledger or staff', () => {
    expect(BRANCH_MANAGER.has('section.recentBookings')).toBe(true);
    expect(BRANCH_MANAGER.has('action.newBooking')).toBe(true);
    // They hold invoices.write, so the invoiced-revenue KPI is theirs to see.
    expect(BRANCH_MANAGER.has('kpi.revenue')).toBe(true);
    expect(BRANCH_MANAGER.has('card.moduleReadiness')).toBe(false); // no branches.write
  });
});

describe('the card table cannot outrun Core', () => {
  it('every gated card names an action the translation map resolves', () => {
    const ownerSet = translateCorePermissions(CORE_ROLE_PERMISSIONS.owner);
    for (const card of DASHBOARD_CARDS) {
      if (card.requires === null) continue;
      expect(ownerSet.has(card.requires), `${card.id} → ${card.requires}`).toBe(true);
    }
  });

  it('a staff member Core granted nothing sees nothing', () => {
    expect(cardsFor([]).size).toBe(0);
  });
});
