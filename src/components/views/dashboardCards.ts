/**
 * Which dashboard cards a signed-in staff member may see.
 *
 * The dashboard itself is gated on being signed in (see SESSION_ONLY in
 * src/core/auth/permissions.ts) — Core issues no `view_dashboard`. But the cards
 * are real capabilities, so they are gated one by one: an accountant sees the
 * money, a branch manager sees the bookings, and nobody is told "Access Denied"
 * for the crime of being employed.
 *
 * Each `requires` value is an ERP action resolved through the Core translation
 * map, so a card can never be visible without the Core permission behind it.
 */

import type { PermissionAction } from '../../types';

export interface DashboardCard {
  id: DashboardCardId;
  /** ERP action that must be granted; null = always visible to a session. */
  requires: PermissionAction | null;
}

export type DashboardCardId =
  | 'welcome'
  | 'kpi.revenue'
  | 'kpi.activeBookings'
  | 'kpi.upcomingWeddings'
  | 'kpi.pendingPayments'
  | 'section.upcomingWeddings'
  | 'section.recentBookings'
  | 'action.newBooking'
  | 'action.newInvoice'
  | 'action.messages'
  | 'card.quickActions'
  | 'card.moduleReadiness';

export const DASHBOARD_CARDS: readonly DashboardCard[] = [
  { id: 'welcome', requires: null },
  { id: 'kpi.revenue', requires: 'view_invoices' },
  { id: 'kpi.activeBookings', requires: 'view_bookings' },
  { id: 'kpi.upcomingWeddings', requires: 'view_bookings' },
  { id: 'kpi.pendingPayments', requires: 'view_invoices' },
  { id: 'section.upcomingWeddings', requires: 'view_bookings' },
  { id: 'section.recentBookings', requires: 'view_bookings' },
  { id: 'action.newBooking', requires: 'manage_bookings' },
  { id: 'action.newInvoice', requires: 'manage_invoices' },
  { id: 'action.messages', requires: 'send_messages' },
  // The card that holds the three quick actions: pointless if all are hidden.
  { id: 'card.quickActions', requires: null },
  // Branch and staff counts.
  { id: 'card.moduleReadiness', requires: 'manage_branches' },
];

const QUICK_ACTIONS: readonly DashboardCardId[] = [
  'action.newBooking',
  'action.newInvoice',
  'action.messages',
];

/**
 * @param hasPermission the AuthContext guard (Core-translated in http mode)
 */
export function visibleDashboardCards(
  hasPermission: (action: PermissionAction) => boolean
): (id: DashboardCardId) => boolean {
  // The layout already refuses the dashboard to a session with no capabilities
  // (view_dashboard is session-gated); mirror that here so a caller cannot render
  // the shell for a staff member Core granted nothing.
  if (!hasPermission('view_dashboard')) return () => false;

  const visible = new Set<DashboardCardId>();

  for (const card of DASHBOARD_CARDS) {
    if (card.requires === null) visible.add(card.id);
    else if (hasPermission(card.requires)) visible.add(card.id);
  }

  // A card with no reachable action is not rendered as an empty shell.
  const anyQuickAction = QUICK_ACTIONS.some((id) => visible.has(id));
  if (!anyQuickAction) visible.delete('card.quickActions');

  return (id) => visible.has(id);
}
