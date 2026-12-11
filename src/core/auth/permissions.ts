/**
 * Core ⇄ ERP permission translation — the single place the two vocabularies meet.
 *
 * Core issues nine permission names, and only these (fn_permissions in the Core
 * schema):
 *
 *   owner / manager   bookings.read  bookings.write  listings.write
 *                     employees.write  branches.write  invoices.write
 *                     ledger.read  messages.write  subscriptions.read
 *   branch_manager    bookings.read  bookings.write  listings.write
 *                     invoices.write  messages.write
 *   accountant        invoices.write  ledger.read  messages.write
 *   anything else     [] (empty)
 *
 * The ERP asks for 143 invented names (`view_dashboard`, `dress.manage_fittings`,
 * `hall.manage_pricing`, …). Core never issues any of them, so before this layer
 * `hasPermission('view_dashboard')` was always **false** on a real session and
 * every screen gated behind an invented name showed "Access Denied" — starting
 * with the dashboard, the first screen after login.
 *
 * The direction is deliberately one-way:
 *
 *     Core permission  --ERP_PERMISSION_MAP-->  ERP action
 *
 * Nothing here grants a Core permission the server did not issue, and no new
 * name is added to Core. `hasPermission(action)` therefore means "does the set
 * Core issued, read through this map, cover this ERP action?".
 *
 * Sector names reduce to general capabilities because Core's vocabulary has no
 * per-sector granularity: `dress.edit` and `hall.edit` both need
 * `listings.write`, the only catalogue-write capability Core exposes. If Core
 * grows finer names later, only this map changes — call sites stay untouched.
 */

import type { PermissionAction } from '../../types';

/** The complete set of names Core can issue. Nothing else exists. */
export const CORE_PERMISSIONS = [
  'bookings.read',
  'bookings.write',
  'listings.write',
  'employees.write',
  'branches.write',
  'invoices.write',
  'ledger.read',
  'messages.write',
  'subscriptions.read',
] as const;

export type CorePermission = (typeof CORE_PERMISSIONS)[number];

/** Role → issued permissions, exactly as fn_permissions computes them. */
export const CORE_ROLE_PERMISSIONS: Record<string, CorePermission[]> = {
  owner: [
    'bookings.read',
    'bookings.write',
    'listings.write',
    'employees.write',
    'branches.write',
    'invoices.write',
    'ledger.read',
    'messages.write',
    'subscriptions.read',
  ],
  manager: [
    'bookings.read',
    'bookings.write',
    'listings.write',
    'employees.write',
    'branches.write',
    'invoices.write',
    'ledger.read',
    'messages.write',
    'subscriptions.read',
  ],
  branch_manager: [
    'bookings.read',
    'bookings.write',
    'listings.write',
    'invoices.write',
    'messages.write',
  ],
  accountant: ['invoices.write', 'ledger.read', 'messages.write'],
};

const SECTORS = [
  'hall',
  'dress',
  'suit',
  'dj',
  'cars',
  'flower',
  'makeup',
  'barber',
  'accessory',
] as const;

/**
 * General ERP actions → the Core capability that satisfies them.
 *
 * `null` means the ERP action has **no** Core equivalent. Those stay closed:
 * Core never granted them, and inferring a grant would show a screen the server
 * would refuse on its first request.
 */
/**
 * Marker for ERP actions that are not capabilities at all, only a signed-in
 * session. The dashboard is the one: Core has no `view_dashboard`, and the
 * correct meaning of "may open the dashboard" is "Core issued at least one
 * permission to this staff member". An empty array is a staff member Core
 * granted nothing — they get Access Denied, correctly.
 */
export const SESSION_ONLY = Symbol('session-only');

const GENERAL_MAP: Record<string, CorePermission | typeof SESSION_ONLY | null> = {
  // Read is implied by write throughout Core: an accountant holds invoices.write
  // and must be able to see the invoice list, though Core has no invoices.read.
  // The dashboard is not a server permission: it is the "signed-in staff member"
  // screen, and every card on it is gated by a real capability. Gating the shell
  // on bookings.read locked the accountant (invoices.write, ledger.read,
  // messages.write) out of the app one second after login. SESSION_ONLY marks it
  // as satisfied by any non-empty issued set; see translateCorePermissions.
  view_dashboard: SESSION_ONLY,
  view_bookings: 'bookings.read',
  manage_bookings: 'bookings.write',
  manage_customers: 'bookings.write',
  view_customers: 'bookings.read',
  view_invoices: 'invoices.write',
  manage_invoices: 'invoices.write',
  record_payments: 'invoices.write',
  view_payments: 'invoices.write',
  view_reports: 'ledger.read',
  manage_catalog: 'listings.write',
  manage_employees: 'employees.write',
  view_employees: 'employees.write',
  manage_branches: 'branches.write',
  send_messages: 'messages.write',
  view_subscriptions: 'subscriptions.read',
  manage_subscriptions: 'subscriptions.read',

  // No Core capability exists for these. Documented rather than papered over.
  manage_businesses: null, // provider-level entity; Core has no business-write
  manage_settings: null, // Core exposes no settings permission
};

/** Sector action suffix → Core capability. */
const SECTOR_SUFFIX_MAP: Record<string, CorePermission> = {
  view: 'bookings.read',
  view_reports: 'ledger.read',
  view_analytics: 'ledger.read',

  create: 'listings.write',
  edit: 'listings.write',
  delete: 'listings.write',

  manage_services: 'listings.write',
  manage_products: 'listings.write',
  manage_packages: 'listings.write',
  manage_bundles: 'listings.write',
  manage_addons: 'listings.write',
  manage_pricing: 'listings.write',
  manage_collections: 'listings.write',
  manage_garments: 'listings.write',
  manage_vehicles: 'listings.write',
  manage_chairs: 'listings.write',
  manage_designs: 'listings.write',
  manage_arrangements: 'listings.write',
  manage_inventory: 'listings.write',
  manage_supplies: 'listings.write',
  manage_equipment: 'listings.write',
  manage_kits: 'listings.write',
  manage_procurement: 'listings.write',
  manage_production: 'listings.write',
  manage_recipes: 'listings.write',
  manage_menus: 'listings.write',
  manage_cleaning: 'listings.write',
  manage_maintenance: 'listings.write',
  manage_purchasing: 'listings.write',
  manage_ai: 'listings.write',
  manage_settings: 'listings.write',

  manage_bookings: 'bookings.write',
  manage_contracts: 'bookings.write',
  manage_operations: 'bookings.write',
  manage_leads: 'bookings.write',
  manage_quotations: 'bookings.write',
  manage_events: 'bookings.write',
  manage_custom_orders: 'bookings.write',
  manage_workflows: 'bookings.write',
  manage_waybills: 'bookings.write',
  manage_dispatch: 'bookings.write',
  manage_handover: 'bookings.write',
  manage_returns: 'bookings.write',
  manage_alterations: 'bookings.write',
  manage_fittings: 'bookings.write',
  manage_trials: 'bookings.write',
  manage_bridal_party: 'bookings.write',
  manage_profiles: 'bookings.write',
  manage_portfolio: 'bookings.write',
  manage_availability: 'bookings.write',
  manage_song_requests: 'bookings.write',
  manage_crew: 'bookings.write',
  manage_drivers: 'bookings.write',
  manage_squad: 'bookings.write',
  manage_briefs: 'bookings.write',

  manage_analytics: 'ledger.read',
  manage_reports: 'ledger.read',
  manage_expenses: 'ledger.read',
  manage_settlements: 'ledger.read',
  manage_radar: 'ledger.read',
};

function buildMap(): Record<string, CorePermission | typeof SESSION_ONLY | null> {
  const map: Record<string, CorePermission | typeof SESSION_ONLY | null> = { ...GENERAL_MAP };
  for (const sector of SECTORS) {
    for (const [suffix, core] of Object.entries(SECTOR_SUFFIX_MAP)) {
      map[`${sector}.${suffix}`] = core;
    }
  }
  return map;
}

/** ERP action → the Core permission that grants it (null = never granted). */
export const ERP_PERMISSION_MAP: Record<
  string,
  CorePermission | typeof SESSION_ONLY | null
> = buildMap();

/**
 * Translate the permissions Core issued into the set the UI checks against.
 *
 * @param corePermissions the `permissions` array from GET /auth/session or login
 */
export function translateCorePermissions(corePermissions: readonly string[]): Set<string> {
  const issued = new Set(corePermissions.filter((p): p is string => typeof p === 'string'));
  const recognised = new Set(
    [...issued].filter((p) => (CORE_PERMISSIONS as readonly string[]).includes(p))
  );
  const granted = new Set<string>();

  for (const [erpAction, requirement] of Object.entries(ERP_PERMISSION_MAP)) {
    if (requirement === SESSION_ONLY) {
      // Signed in and trusted by Core to do *something it recognises*. A response
      // carrying only ERP-invented names is malformed and opens nothing.
      if (recognised.size > 0) granted.add(erpAction);
    } else if (requirement && issued.has(requirement)) {
      granted.add(erpAction);
    }
  }
  return granted;
}

/** The permission set for a local-mode role — the ERP's own matrix, unchanged. */
export function permissionsForLocalRole(rolePermissions: readonly string[]): Set<string> {
  return new Set(rolePermissions);
}

/** Which Core permission an ERP action requires, for an explanatory message. */
export function corePermissionFor(action: string): CorePermission | null {
  const requirement = ERP_PERMISSION_MAP[action];
  return requirement && requirement !== SESSION_ONLY ? requirement : null;
}
