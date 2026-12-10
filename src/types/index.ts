import type { DressBookingDetails } from '../modules/dresses/types';
import type { SuitBookingDetails } from '../modules/suits/types';
import type { DJBookingDetails } from '../modules/dj/types';
import type { CarBookingDetails } from '../modules/cars/types';
import type { MakeupBookingDetails } from '../modules/makeup/types';
import type { BarberBookingDetails } from '../modules/barber/types';
import type { FlowerBookingDetails } from '../modules/flowers/types';
import type { AccessoryBookingDetails } from '../modules/accessories/types';

export * from './subscription';

export type BusinessType =
  | 'wedding_hall'
  | 'dresses'
  | 'wedding_dresses'
  | 'suits'
  | 'groom_suits'
  | 'dj'
  | 'cars'
  | 'wedding_cars'
  | 'makeup'
  | 'barber'
  | 'flowers'
  | 'accessories';

export type PlatformRole =
  | 'platform_super_admin'
  | 'platform_admin'
  | 'platform_operations'
  | 'platform_finance'
  | 'platform_support'
  | 'platform_security_auditor'
  | 'platform_read_only_auditor';

export type UserRole =
  | PlatformRole
  | 'owner'
  | 'manager'
  | 'branch_manager'
  | 'accountant'
  | 'employee'
  | 'staff';

export const PLATFORM_ROLES: PlatformRole[] = [
  'platform_super_admin',
  'platform_admin',
  'platform_operations',
  'platform_finance',
  'platform_support',
  'platform_security_auditor',
  'platform_read_only_auditor',
];

export const isPlatformRole = (role?: string | null): boolean => {
  if (!role) return false;
  return PLATFORM_ROLES.includes(role as PlatformRole);
};


export type PermissionAction =
  | 'view_dashboard'
  | 'manage_businesses'
  | 'manage_branches'
  | 'manage_employees'
  | 'view_employees'
  | 'manage_customers'
  | 'view_customers'
  | 'manage_bookings'
  | 'view_bookings'
  | 'manage_invoices'
  | 'view_invoices'
  | 'record_payments'
  | 'view_payments'
  | 'view_reports'
  | 'manage_settings'
  | 'manage_catalog'
  | 'send_messages'
  // Hall Specific Permissions
  | 'hall.view'
  | 'hall.create'
  | 'hall.edit'
  | 'hall.delete'
  | 'hall.manage_availability'
  | 'hall.manage_packages'
  | 'hall.manage_services'
  | 'hall.manage_pricing'
  | 'hall.manage_bookings'
  | 'hall.view_reports'
  // Dress Specific Permissions
  | 'dress.view'
  | 'dress.create'
  | 'dress.edit'
  | 'dress.delete'
  | 'dress.manage_inventory'
  | 'dress.manage_availability'
  | 'dress.manage_pricing'
  | 'dress.manage_fittings'
  | 'dress.manage_alterations'
  | 'dress.manage_bookings'
  | 'dress.manage_returns'
  | 'dress.view_reports'
  // Suit Specific Permissions
  | 'suit.view'
  | 'suit.create'
  | 'suit.edit'
  | 'suit.delete'
  | 'suit.manage_availability'
  | 'suit.manage_fittings'
  | 'suit.manage_alterations'
  | 'suit.manage_pricing'
  | 'suit.manage_bookings'
  | 'suit.manage_returns'
  | 'suit.manage_collections'
  | 'suit.view_reports'
  | 'suit.manage_garments'
  | 'suit.manage_measurements'
  | 'suit.manage_cleaning'
  | 'suit.manage_handover'
  | 'suit.manage_inventory'
  | 'suit.manage_analytics'
  | 'suit.manage_ai'
  // DJ Specific Permissions
  | 'dj.view'
  | 'dj.create'
  | 'dj.edit'
  | 'dj.delete'
  | 'dj.manage_packages'
  | 'dj.manage_addons'
  | 'dj.manage_services'
  | 'dj.manage_equipment'
  | 'dj.manage_availability'
  | 'dj.manage_pricing'
  | 'dj.manage_bookings'
  | 'dj.manage_events'
  | 'dj.dispatch'
  | 'dj.manage_crew'
  | 'dj.manage_maintenance'
  | 'dj.manage_inspections'
  | 'dj.manage_expenses'
  | 'dj.manage_song_requests'
  | 'dj.view_reports'
  | 'dj.view_financials'
  // Cars / Wedding Transportation Specific Permissions
  | 'cars.view'
  | 'cars.create'
  | 'cars.edit'
  | 'cars.delete'
  | 'cars.manage_vehicles'
  | 'cars.manage_drivers'
  | 'cars.manage_packages'
  | 'cars.manage_addons'
  | 'cars.manage_availability'
  | 'cars.manage_pricing'
  | 'cars.manage_bookings'
  | 'cars.view_reports'
  // Makeup Artist & Beauty Studio Specific Permissions
  | 'makeup.view'
  | 'makeup.create'
  | 'makeup.edit'
  | 'makeup.delete'
  | 'makeup.manage_artists'
  | 'makeup.manage_services'
  | 'makeup.manage_packages'
  | 'makeup.manage_availability'
  | 'makeup.manage_pricing'
  | 'makeup.manage_bookings'
  | 'makeup.manage_portfolio'
  | 'makeup.manage_supplies'
  | 'makeup.view_reports'
  | 'makeup.manage_bridal_party'
  | 'makeup.manage_trials'
  | 'makeup.manage_profiles'
  | 'makeup.manage_inventory'
  | 'makeup.manage_kits'
  | 'makeup.manage_dispatch'
  | 'makeup.manage_analytics'
  | 'makeup.manage_ai'
  // Barber & Groom Care Specific Permissions
  | 'barber.view'
  | 'barber.create'
  | 'barber.edit'
  | 'barber.delete'
  | 'barber.manage_barbers'
  | 'barber.manage_services'
  | 'barber.manage_packages'
  | 'barber.manage_availability'
  | 'barber.manage_pricing'
  | 'barber.manage_bookings'
  | 'barber.manage_supplies'
  | 'barber.view_reports'
  | 'barber.manage_squad'
  | 'barber.manage_chairs'
  | 'barber.manage_recipes'
  | 'barber.manage_workflows'
  | 'barber.manage_waybills'
  | 'barber.manage_analytics'
  | 'barber.manage_ai'
  | 'barber.manage_radar'
  // Flowers & Floral Design Specific Permissions
  | 'flower.view'
  | 'flower.create'
  | 'flower.edit'
  | 'flower.delete'
  | 'flower.manage_products'
  | 'flower.manage_arrangements'
  | 'flower.manage_services'
  | 'flower.manage_packages'
  | 'flower.manage_orders'
  | 'flower.manage_availability'
  | 'flower.manage_inventory'
  | 'flower.manage_pricing'
  | 'flower.record_payments'
  | 'flower.view_reports'
  | 'flower.manage_briefs'
  | 'flower.manage_designs'
  | 'flower.manage_bom'
  | 'flower.manage_procurement'
  | 'flower.manage_production'
  | 'flower.manage_dispatch'
  | 'flower.manage_analytics'
  | 'flower.manage_ai'
  // Accessories & Jewelry Specific Permissions
  | 'accessory.view'
  | 'accessory.create'
  | 'accessory.edit'
  | 'accessory.delete'
  | 'accessory.manage_inventory'
  | 'accessory.manage_variants'
  | 'accessory.manage_pricing'
  | 'accessory.manage_services'
  | 'accessory.manage_bookings'
  | 'accessory.manage_returns'
  | 'accessory.manage_custom_orders'
  | 'accessory.view_reports'
  | 'accessory.manage_purchasing'
  | 'accessory.manage_suppliers'
  | 'accessory.manage_analytics'
  | 'accessory.manage_ai'
  // SaaS Subscription Permissions
  | 'manage_subscriptions'
  | 'view_subscriptions'
  // Platform Command Center Permissions
  | 'platform.dashboard.view'
  | 'platform.users.view'
  | 'platform.users.create'
  | 'platform.users.edit'
  | 'platform.users.suspend'
  | 'platform.users.restore'
  | 'platform.users.force_logout'
  | 'platform.providers.view'
  | 'platform.providers.create'
  | 'platform.providers.edit'
  | 'platform.providers.suspend'
  | 'platform.providers.restore'
  | 'platform.businesses.view'
  | 'platform.businesses.create'
  | 'platform.businesses.edit'
  | 'platform.businesses.suspend'
  | 'platform.businesses.restore'
  | 'platform.branches.view'
  | 'platform.branches.create'
  | 'platform.branches.edit'
  | 'platform.branches.suspend'
  | 'platform.employees.view'
  | 'platform.employees.manage'
  | 'platform.roles.view'
  | 'platform.roles.manage'
  | 'platform.permissions.view'
  | 'platform.permissions.manage'
  | 'platform.subscriptions.view'
  | 'platform.subscriptions.manage'
  | 'platform.subscriptions.override'
  | 'platform.modules.view'
  | 'platform.modules.manage'
  | 'platform.feature_flags.view'
  | 'platform.feature_flags.manage'
  | 'platform.bookings.view'
  | 'platform.bookings.manage'
  | 'platform.customers.view'
  | 'platform.customers.manage'
  | 'platform.invoices.view'
  | 'platform.invoices.manage'
  | 'platform.payments.view'
  | 'platform.payments.manage'
  | 'platform.inventory.view'
  | 'platform.inventory.manage'
  | 'platform.reports.view'
  | 'platform.reports.export'
  | 'platform.notifications.view'
  | 'platform.notifications.send'
  | 'platform.audit.view'
  | 'platform.audit.export'
  | 'platform.security.view'
  | 'platform.security.manage'
  | 'platform.settings.view'
  | 'platform.settings.manage'
  | 'platform.system_health.view'
  | 'platform.system_health.manage'
  | 'platform.support.view'
  | 'platform.support.manage'
  | 'platform.impersonation.request'
  | 'platform.impersonation.execute'
  | 'platform.data.export'
  | 'platform.data.import'
  | 'platform.maintenance.manage'
  | 'platform.emergency.manage';

export const ROLE_PERMISSIONS: Record<UserRole, PermissionAction[]> = {
  platform_admin: [
    'view_dashboard',
    'manage_businesses',
    'manage_branches',
    'manage_employees',
    'view_employees',
    'manage_customers',
    'view_customers',
    'manage_bookings',
    'view_bookings',
    'manage_invoices',
    'view_invoices',
    'record_payments',
    'view_payments',
    'view_reports',
    'manage_settings',
    'manage_subscriptions',
    'view_subscriptions',
    'manage_catalog',
    'send_messages',
    'hall.view',
    'hall.create',
    'hall.edit',
    'hall.delete',
    'hall.manage_availability',
    'hall.manage_packages',
    'hall.manage_services',
    'hall.manage_pricing',
    'hall.manage_bookings',
    'hall.view_reports',
    'dress.view',
    'dress.create',
    'dress.edit',
    'dress.delete',
    'dress.manage_inventory',
    'dress.manage_availability',
    'dress.manage_pricing',
    'dress.manage_fittings',
    'dress.manage_alterations',
    'dress.manage_bookings',
    'dress.manage_returns',
    'dress.view_reports',
    'suit.view',
    'suit.create',
    'suit.edit',
    'suit.delete',
    'suit.manage_availability',
    'suit.manage_fittings',
    'suit.manage_alterations',
    'suit.manage_pricing',
    'suit.manage_bookings',
    'suit.manage_returns',
    'suit.manage_collections',
    'suit.view_reports',
    'suit.manage_garments',
    'suit.manage_measurements',
    'suit.manage_cleaning',
    'suit.manage_handover',
    'suit.manage_inventory',
    'suit.manage_analytics',
    'suit.manage_ai',
    'dj.view',
    'dj.create',
    'dj.edit',
    'dj.delete',
    'dj.manage_packages',
    'dj.manage_addons',
    'dj.manage_services',
    'dj.manage_equipment',
    'dj.manage_availability',
    'dj.manage_pricing',
    'dj.manage_bookings',
    'dj.manage_events',
    'dj.dispatch',
    'dj.manage_crew',
    'dj.manage_maintenance',
    'dj.manage_inspections',
    'dj.manage_expenses',
    'dj.manage_song_requests',
    'dj.view_reports',
    'dj.view_financials',
    'cars.view',
    'cars.create',
    'cars.edit',
    'cars.delete',
    'cars.manage_vehicles',
    'cars.manage_drivers',
    'cars.manage_packages',
    'cars.manage_addons',
    'cars.manage_availability',
    'cars.manage_pricing',
    'cars.manage_bookings',
    'cars.view_reports',
    'makeup.view',
    'makeup.create',
    'makeup.edit',
    'makeup.delete',
    'makeup.manage_artists',
    'makeup.manage_services',
    'makeup.manage_packages',
    'makeup.manage_availability',
    'makeup.manage_pricing',
    'makeup.manage_bookings',
    'makeup.manage_portfolio',
    'makeup.manage_supplies',
    'makeup.view_reports',
    'makeup.manage_bridal_party',
    'makeup.manage_trials',
    'makeup.manage_profiles',
    'makeup.manage_inventory',
    'makeup.manage_kits',
    'makeup.manage_dispatch',
    'makeup.manage_analytics',
    'makeup.manage_ai',
    'barber.view',
    'barber.create',
    'barber.edit',
    'barber.delete',
    'barber.manage_barbers',
    'barber.manage_services',
    'barber.manage_packages',
    'barber.manage_availability',
    'barber.manage_pricing',
    'barber.manage_bookings',
    'barber.manage_supplies',
    'barber.view_reports',
    'barber.manage_squad',
    'barber.manage_chairs',
    'barber.manage_recipes',
    'barber.manage_workflows',
    'barber.manage_waybills',
    'barber.manage_analytics',
    'barber.manage_ai',
    'barber.manage_radar',
    'flower.view',
    'flower.create',
    'flower.edit',
    'flower.delete',
    'flower.manage_products',
    'flower.manage_arrangements',
    'flower.manage_services',
    'flower.manage_packages',
    'flower.manage_orders',
    'flower.manage_availability',
    'flower.manage_inventory',
    'flower.manage_pricing',
    'flower.record_payments',
    'flower.view_reports',
    'flower.manage_briefs',
    'flower.manage_designs',
    'flower.manage_bom',
    'flower.manage_procurement',
    'flower.manage_production',
    'flower.manage_dispatch',
    'flower.manage_analytics',
    'flower.manage_ai',
    'accessory.view',
    'accessory.create',
    'accessory.edit',
    'accessory.delete',
    'accessory.manage_inventory',
    'accessory.manage_variants',
    'accessory.manage_pricing',
    'accessory.manage_services',
    'accessory.manage_bookings',
    'accessory.manage_returns',
    'accessory.manage_custom_orders',
    'accessory.view_reports',
    'accessory.manage_purchasing',
    'accessory.manage_suppliers',
    'accessory.manage_analytics',
    'accessory.manage_ai',
    'platform.dashboard.view',
    'platform.users.view',
    'platform.users.create',
    'platform.users.edit',
    'platform.users.suspend',
    'platform.users.restore',
    'platform.users.force_logout',
    'platform.providers.view',
    'platform.providers.create',
    'platform.providers.edit',
    'platform.providers.suspend',
    'platform.providers.restore',
    'platform.businesses.view',
    'platform.businesses.create',
    'platform.businesses.edit',
    'platform.businesses.suspend',
    'platform.businesses.restore',
    'platform.branches.view',
    'platform.branches.create',
    'platform.branches.edit',
    'platform.branches.suspend',
    'platform.employees.view',
    'platform.employees.manage',
    'platform.roles.view',
    'platform.roles.manage',
    'platform.permissions.view',
    'platform.permissions.manage',
    'platform.subscriptions.view',
    'platform.subscriptions.manage',
    'platform.subscriptions.override',
    'platform.modules.view',
    'platform.modules.manage',
    'platform.feature_flags.view',
    'platform.feature_flags.manage',
    'platform.bookings.view',
    'platform.bookings.manage',
    'platform.customers.view',
    'platform.customers.manage',
    'platform.invoices.view',
    'platform.invoices.manage',
    'platform.payments.view',
    'platform.payments.manage',
    'platform.inventory.view',
    'platform.inventory.manage',
    'platform.reports.view',
    'platform.reports.export',
    'platform.notifications.view',
    'platform.notifications.send',
    'platform.audit.view',
    'platform.audit.export',
    'platform.security.view',
    'platform.security.manage',
    'platform.settings.view',
    'platform.settings.manage',
    'platform.system_health.view',
    'platform.system_health.manage',
    'platform.support.view',
    'platform.support.manage',
    'platform.impersonation.request',
    'platform.impersonation.execute',
    'platform.data.export',
    'platform.data.import',
    'platform.maintenance.manage',
  ],
  platform_super_admin: [
    'view_dashboard',
    'manage_businesses',
    'manage_branches',
    'manage_employees',
    'view_employees',
    'manage_customers',
    'view_customers',
    'manage_bookings',
    'view_bookings',
    'manage_invoices',
    'view_invoices',
    'record_payments',
    'view_payments',
    'view_reports',
    'manage_settings',
    'manage_subscriptions',
    'view_subscriptions',
    'manage_catalog',
    'send_messages',
    'hall.view',
    'hall.create',
    'hall.edit',
    'hall.delete',
    'hall.manage_availability',
    'hall.manage_packages',
    'hall.manage_services',
    'hall.manage_pricing',
    'hall.manage_bookings',
    'hall.view_reports',
    'dress.view',
    'dress.create',
    'dress.edit',
    'dress.delete',
    'dress.manage_inventory',
    'dress.manage_availability',
    'dress.manage_pricing',
    'dress.manage_fittings',
    'dress.manage_alterations',
    'dress.manage_bookings',
    'dress.manage_returns',
    'dress.view_reports',
    'suit.view',
    'suit.create',
    'suit.edit',
    'suit.delete',
    'suit.manage_availability',
    'suit.manage_fittings',
    'suit.manage_alterations',
    'suit.manage_pricing',
    'suit.manage_bookings',
    'suit.manage_returns',
    'suit.manage_collections',
    'suit.view_reports',
    'suit.manage_garments',
    'suit.manage_measurements',
    'suit.manage_cleaning',
    'suit.manage_handover',
    'suit.manage_inventory',
    'suit.manage_analytics',
    'suit.manage_ai',
    'dj.view',
    'dj.create',
    'dj.edit',
    'dj.delete',
    'dj.manage_packages',
    'dj.manage_addons',
    'dj.manage_services',
    'dj.manage_equipment',
    'dj.manage_availability',
    'dj.manage_pricing',
    'dj.manage_bookings',
    'dj.manage_events',
    'dj.dispatch',
    'dj.manage_crew',
    'dj.manage_maintenance',
    'dj.manage_inspections',
    'dj.manage_expenses',
    'dj.manage_song_requests',
    'dj.view_reports',
    'dj.view_financials',
    'cars.view',
    'cars.create',
    'cars.edit',
    'cars.delete',
    'cars.manage_vehicles',
    'cars.manage_drivers',
    'cars.manage_packages',
    'cars.manage_addons',
    'cars.manage_availability',
    'cars.manage_pricing',
    'cars.manage_bookings',
    'cars.view_reports',
    'makeup.view',
    'makeup.create',
    'makeup.edit',
    'makeup.delete',
    'makeup.manage_artists',
    'makeup.manage_services',
    'makeup.manage_packages',
    'makeup.manage_availability',
    'makeup.manage_pricing',
    'makeup.manage_bookings',
    'makeup.manage_portfolio',
    'makeup.manage_supplies',
    'makeup.view_reports',
    'makeup.manage_bridal_party',
    'makeup.manage_trials',
    'makeup.manage_profiles',
    'makeup.manage_inventory',
    'makeup.manage_kits',
    'makeup.manage_dispatch',
    'makeup.manage_analytics',
    'makeup.manage_ai',
    'barber.view',
    'barber.create',
    'barber.edit',
    'barber.delete',
    'barber.manage_barbers',
    'barber.manage_services',
    'barber.manage_packages',
    'barber.manage_availability',
    'barber.manage_pricing',
    'barber.manage_bookings',
    'barber.manage_supplies',
    'barber.view_reports',
    'barber.manage_squad',
    'barber.manage_chairs',
    'barber.manage_recipes',
    'barber.manage_workflows',
    'barber.manage_waybills',
    'barber.manage_analytics',
    'barber.manage_ai',
    'barber.manage_radar',
    'flower.view',
    'flower.create',
    'flower.edit',
    'flower.delete',
    'flower.manage_products',
    'flower.manage_arrangements',
    'flower.manage_services',
    'flower.manage_packages',
    'flower.manage_orders',
    'flower.manage_availability',
    'flower.manage_inventory',
    'flower.manage_pricing',
    'flower.record_payments',
    'flower.view_reports',
    'flower.manage_briefs',
    'flower.manage_designs',
    'flower.manage_bom',
    'flower.manage_procurement',
    'flower.manage_production',
    'flower.manage_dispatch',
    'flower.manage_analytics',
    'flower.manage_ai',
    'accessory.view',
    'accessory.create',
    'accessory.edit',
    'accessory.delete',
    'accessory.manage_inventory',
    'accessory.manage_variants',
    'accessory.manage_pricing',
    'accessory.manage_services',
    'accessory.manage_bookings',
    'accessory.manage_returns',
    'accessory.manage_custom_orders',
    'accessory.view_reports',
    'accessory.manage_purchasing',
    'accessory.manage_suppliers',
    'accessory.manage_analytics',
    'accessory.manage_ai',
    // Full platform permissions including emergency.manage
    'platform.dashboard.view',
    'platform.users.view',
    'platform.users.create',
    'platform.users.edit',
    'platform.users.suspend',
    'platform.users.restore',
    'platform.users.force_logout',
    'platform.providers.view',
    'platform.providers.create',
    'platform.providers.edit',
    'platform.providers.suspend',
    'platform.providers.restore',
    'platform.businesses.view',
    'platform.businesses.create',
    'platform.businesses.edit',
    'platform.businesses.suspend',
    'platform.businesses.restore',
    'platform.branches.view',
    'platform.branches.create',
    'platform.branches.edit',
    'platform.branches.suspend',
    'platform.employees.view',
    'platform.employees.manage',
    'platform.roles.view',
    'platform.roles.manage',
    'platform.permissions.view',
    'platform.permissions.manage',
    'platform.subscriptions.view',
    'platform.subscriptions.manage',
    'platform.subscriptions.override',
    'platform.modules.view',
    'platform.modules.manage',
    'platform.feature_flags.view',
    'platform.feature_flags.manage',
    'platform.bookings.view',
    'platform.bookings.manage',
    'platform.customers.view',
    'platform.customers.manage',
    'platform.invoices.view',
    'platform.invoices.manage',
    'platform.payments.view',
    'platform.payments.manage',
    'platform.inventory.view',
    'platform.inventory.manage',
    'platform.reports.view',
    'platform.reports.export',
    'platform.notifications.view',
    'platform.notifications.send',
    'platform.audit.view',
    'platform.audit.export',
    'platform.security.view',
    'platform.security.manage',
    'platform.settings.view',
    'platform.settings.manage',
    'platform.system_health.view',
    'platform.system_health.manage',
    'platform.support.view',
    'platform.support.manage',
    'platform.impersonation.request',
    'platform.impersonation.execute',
    'platform.data.export',
    'platform.data.import',
    'platform.maintenance.manage',
    'platform.emergency.manage',
  ],
  platform_operations: [
    'platform.dashboard.view',
    'platform.providers.view',
    'platform.providers.create',
    'platform.providers.edit',
    'platform.providers.suspend',
    'platform.providers.restore',
    'platform.businesses.view',
    'platform.businesses.create',
    'platform.businesses.edit',
    'platform.businesses.suspend',
    'platform.businesses.restore',
    'platform.branches.view',
    'platform.branches.create',
    'platform.branches.edit',
    'platform.branches.suspend',
    'platform.employees.view',
    'platform.employees.manage',
    'platform.modules.view',
    'platform.modules.manage',
    'platform.feature_flags.view',
    'platform.feature_flags.manage',
    'platform.bookings.view',
    'platform.bookings.manage',
    'platform.customers.view',
    'platform.customers.manage',
    'platform.inventory.view',
    'platform.inventory.manage',
    'platform.notifications.view',
    'platform.notifications.send',
    'platform.system_health.view',
  ],
  platform_finance: [
    'platform.dashboard.view',
    'platform.invoices.view',
    'platform.invoices.manage',
    'platform.payments.view',
    'platform.payments.manage',
    'platform.subscriptions.view',
    'platform.subscriptions.manage',
    'platform.subscriptions.override',
    'platform.reports.view',
    'platform.reports.export',
    'platform.bookings.view',
    'platform.customers.view',
  ],
  platform_support: [
    'platform.dashboard.view',
    'platform.support.view',
    'platform.support.manage',
    'platform.impersonation.request',
    'platform.impersonation.execute',
    'platform.users.view',
    'platform.providers.view',
    'platform.businesses.view',
    'platform.branches.view',
    'platform.bookings.view',
    'platform.customers.view',
    'platform.notifications.view',
    'platform.notifications.send',
  ],
  platform_security_auditor: [
    'platform.dashboard.view',
    'platform.security.view',
    'platform.audit.view',
    'platform.audit.export',
    'platform.roles.view',
    'platform.permissions.view',
    'platform.users.view',
    'platform.system_health.view',
  ],
  platform_read_only_auditor: [
    'platform.dashboard.view',
    'platform.users.view',
    'platform.providers.view',
    'platform.businesses.view',
    'platform.branches.view',
    'platform.employees.view',
    'platform.roles.view',
    'platform.permissions.view',
    'platform.subscriptions.view',
    'platform.modules.view',
    'platform.feature_flags.view',
    'platform.bookings.view',
    'platform.customers.view',
    'platform.invoices.view',
    'platform.payments.view',
    'platform.inventory.view',
    'platform.reports.view',
    'platform.notifications.view',
    'platform.audit.view',
    'platform.security.view',
    'platform.settings.view',
    'platform.system_health.view',
    'platform.support.view',
  ],
  owner: [
    'view_dashboard',
    'manage_businesses',
    'manage_branches',
    'manage_employees',
    'view_employees',
    'manage_customers',
    'view_customers',
    'manage_bookings',
    'view_bookings',
    'manage_invoices',
    'view_invoices',
    'record_payments',
    'view_payments',
    'view_reports',
    'manage_settings',
    'view_subscriptions',
    'manage_catalog',
    'send_messages',
    'hall.view',
    'hall.create',
    'hall.edit',
    'hall.delete',
    'hall.manage_availability',
    'hall.manage_packages',
    'hall.manage_services',
    'hall.manage_pricing',
    'hall.manage_bookings',
    'hall.view_reports',
    'dress.view',
    'dress.create',
    'dress.edit',
    'dress.delete',
    'dress.manage_inventory',
    'dress.manage_availability',
    'dress.manage_pricing',
    'dress.manage_fittings',
    'dress.manage_alterations',
    'dress.manage_bookings',
    'dress.manage_returns',
    'dress.view_reports',
    'suit.view',
    'suit.create',
    'suit.edit',
    'suit.delete',
    'suit.manage_availability',
    'suit.manage_fittings',
    'suit.manage_alterations',
    'suit.manage_pricing',
    'suit.manage_bookings',
    'suit.manage_returns',
    'suit.manage_collections',
    'suit.view_reports',
    'suit.manage_garments',
    'suit.manage_measurements',
    'suit.manage_cleaning',
    'suit.manage_handover',
    'suit.manage_inventory',
    'suit.manage_analytics',
    'suit.manage_ai',
    'dj.view',
    'dj.create',
    'dj.edit',
    'dj.delete',
    'dj.manage_packages',
    'dj.manage_addons',
    'dj.manage_services',
    'dj.manage_equipment',
    'dj.manage_availability',
    'dj.manage_pricing',
    'dj.manage_bookings',
    'dj.manage_events',
    'dj.dispatch',
    'dj.manage_crew',
    'dj.manage_maintenance',
    'dj.manage_inspections',
    'dj.manage_expenses',
    'dj.manage_song_requests',
    'dj.view_reports',
    'dj.view_financials',
    'cars.view',
    'cars.create',
    'cars.edit',
    'cars.delete',
    'cars.manage_vehicles',
    'cars.manage_drivers',
    'cars.manage_packages',
    'cars.manage_addons',
    'cars.manage_availability',
    'cars.manage_pricing',
    'cars.manage_bookings',
    'cars.view_reports',
    'makeup.view',
    'makeup.create',
    'makeup.edit',
    'makeup.delete',
    'makeup.manage_artists',
    'makeup.manage_services',
    'makeup.manage_packages',
    'makeup.manage_availability',
    'makeup.manage_pricing',
    'makeup.manage_bookings',
    'makeup.manage_portfolio',
    'makeup.manage_supplies',
    'makeup.view_reports',
    'makeup.manage_bridal_party',
    'makeup.manage_trials',
    'makeup.manage_profiles',
    'makeup.manage_inventory',
    'makeup.manage_kits',
    'makeup.manage_dispatch',
    'makeup.manage_analytics',
    'makeup.manage_ai',
    'barber.view',
    'barber.create',
    'barber.edit',
    'barber.delete',
    'barber.manage_barbers',
    'barber.manage_services',
    'barber.manage_packages',
    'barber.manage_availability',
    'barber.manage_pricing',
    'barber.manage_bookings',
    'barber.manage_supplies',
    'barber.view_reports',
    'barber.manage_squad',
    'barber.manage_chairs',
    'barber.manage_recipes',
    'barber.manage_workflows',
    'barber.manage_waybills',
    'barber.manage_analytics',
    'barber.manage_ai',
    'barber.manage_radar',
    'flower.view',
    'flower.create',
    'flower.edit',
    'flower.delete',
    'flower.manage_products',
    'flower.manage_arrangements',
    'flower.manage_services',
    'flower.manage_packages',
    'flower.manage_orders',
    'flower.manage_availability',
    'flower.manage_inventory',
    'flower.manage_pricing',
    'flower.record_payments',
    'flower.view_reports',
    'flower.manage_briefs',
    'flower.manage_designs',
    'flower.manage_bom',
    'flower.manage_procurement',
    'flower.manage_production',
    'flower.manage_dispatch',
    'flower.manage_analytics',
    'flower.manage_ai',
    'accessory.view',
    'accessory.create',
    'accessory.edit',
    'accessory.delete',
    'accessory.manage_inventory',
    'accessory.manage_variants',
    'accessory.manage_pricing',
    'accessory.manage_services',
    'accessory.manage_bookings',
    'accessory.manage_returns',
    'accessory.manage_custom_orders',
    'accessory.view_reports',
    'accessory.manage_purchasing',
    'accessory.manage_suppliers',
    'accessory.manage_analytics',
    'accessory.manage_ai',
  ],
  manager: [
    'view_dashboard',
    'manage_branches',
    'manage_employees',
    'view_employees',
    'manage_customers',
    'view_customers',
    'manage_bookings',
    'view_bookings',
    'manage_invoices',
    'view_invoices',
    'record_payments',
    'view_payments',
    'view_reports',
    'manage_settings',
    'view_subscriptions',
    'manage_catalog',
    'send_messages',
    'hall.view',
    'hall.create',
    'hall.edit',
    'hall.delete',
    'hall.manage_availability',
    'hall.manage_packages',
    'hall.manage_services',
    'hall.manage_pricing',
    'hall.manage_bookings',
    'hall.view_reports',
    'dress.view',
    'dress.create',
    'dress.edit',
    'dress.delete',
    'dress.manage_inventory',
    'dress.manage_availability',
    'dress.manage_pricing',
    'dress.manage_fittings',
    'dress.manage_alterations',
    'dress.manage_bookings',
    'dress.manage_returns',
    'dress.view_reports',
    'suit.view',
    'suit.create',
    'suit.edit',
    'suit.delete',
    'suit.manage_availability',
    'suit.manage_fittings',
    'suit.manage_alterations',
    'suit.manage_pricing',
    'suit.manage_bookings',
    'suit.manage_returns',
    'suit.manage_collections',
    'suit.view_reports',
    'suit.manage_garments',
    'suit.manage_measurements',
    'suit.manage_cleaning',
    'suit.manage_handover',
    'suit.manage_inventory',
    'suit.manage_analytics',
    'suit.manage_ai',
    'dj.view',
    'dj.create',
    'dj.edit',
    'dj.delete',
    'dj.manage_packages',
    'dj.manage_addons',
    'dj.manage_services',
    'dj.manage_equipment',
    'dj.manage_availability',
    'dj.manage_pricing',
    'dj.manage_bookings',
    'dj.manage_events',
    'dj.dispatch',
    'dj.manage_crew',
    'dj.manage_maintenance',
    'dj.manage_inspections',
    'dj.manage_expenses',
    'dj.manage_song_requests',
    'dj.view_reports',
    'dj.view_financials',
    'cars.view',
    'cars.create',
    'cars.edit',
    'cars.delete',
    'cars.manage_vehicles',
    'cars.manage_drivers',
    'cars.manage_packages',
    'cars.manage_addons',
    'cars.manage_availability',
    'cars.manage_pricing',
    'cars.manage_bookings',
    'cars.view_reports',
    'makeup.view',
    'makeup.create',
    'makeup.edit',
    'makeup.delete',
    'makeup.manage_artists',
    'makeup.manage_services',
    'makeup.manage_packages',
    'makeup.manage_availability',
    'makeup.manage_pricing',
    'makeup.manage_bookings',
    'makeup.manage_portfolio',
    'makeup.manage_supplies',
    'makeup.view_reports',
    'makeup.manage_bridal_party',
    'makeup.manage_trials',
    'makeup.manage_profiles',
    'makeup.manage_inventory',
    'makeup.manage_kits',
    'makeup.manage_dispatch',
    'makeup.manage_analytics',
    'makeup.manage_ai',
    'barber.view',
    'barber.create',
    'barber.edit',
    'barber.delete',
    'barber.manage_barbers',
    'barber.manage_services',
    'barber.manage_packages',
    'barber.manage_availability',
    'barber.manage_pricing',
    'barber.manage_bookings',
    'barber.manage_supplies',
    'barber.view_reports',
    'barber.manage_squad',
    'barber.manage_chairs',
    'barber.manage_recipes',
    'barber.manage_workflows',
    'barber.manage_waybills',
    'barber.manage_analytics',
    'barber.manage_ai',
    'barber.manage_radar',
    'flower.view',
    'flower.create',
    'flower.edit',
    'flower.delete',
    'flower.manage_products',
    'flower.manage_arrangements',
    'flower.manage_services',
    'flower.manage_packages',
    'flower.manage_orders',
    'flower.manage_availability',
    'flower.manage_inventory',
    'flower.manage_pricing',
    'flower.record_payments',
    'flower.view_reports',
    'flower.manage_briefs',
    'flower.manage_designs',
    'flower.manage_bom',
    'flower.manage_procurement',
    'flower.manage_production',
    'flower.manage_dispatch',
    'flower.manage_analytics',
    'flower.manage_ai',
    'accessory.view',
    'accessory.create',
    'accessory.edit',
    'accessory.delete',
    'accessory.manage_inventory',
    'accessory.manage_variants',
    'accessory.manage_pricing',
    'accessory.manage_services',
    'accessory.manage_bookings',
    'accessory.manage_returns',
    'accessory.manage_custom_orders',
    'accessory.view_reports',
    'accessory.manage_purchasing',
    'accessory.manage_suppliers',
    'accessory.manage_analytics',
    'accessory.manage_ai',
  ],
  branch_manager: [
    'view_dashboard',
    'view_subscriptions',
    'view_employees',
    'manage_customers',
    'view_customers',
    'manage_bookings',
    'view_bookings',
    'manage_invoices',
    'view_invoices',
    'record_payments',
    'view_payments',
    'manage_catalog',
    'send_messages',
    'hall.view',
    'hall.edit',
    'hall.manage_availability',
    'hall.manage_packages',
    'hall.manage_services',
    'hall.manage_bookings',
    'dress.view',
    'dress.create',
    'dress.edit',
    'dress.manage_inventory',
    'dress.manage_availability',
    'dress.manage_fittings',
    'dress.manage_alterations',
    'dress.manage_bookings',
    'dress.manage_returns',
    'suit.view',
    'suit.create',
    'suit.edit',
    'suit.manage_availability',
    'suit.manage_fittings',
    'suit.manage_alterations',
    'suit.manage_bookings',
    'suit.manage_returns',
    'suit.manage_collections',
    'suit.manage_garments',
    'suit.manage_measurements',
    'suit.manage_cleaning',
    'suit.manage_handover',
    'suit.manage_inventory',
    'suit.manage_analytics',
    'suit.manage_ai',
    'suit.view_reports',
    'dj.view',
    'dj.create',
    'dj.edit',
    'dj.manage_packages',
    'dj.manage_addons',
    'dj.manage_services',
    'dj.manage_equipment',
    'dj.manage_availability',
    'dj.manage_pricing',
    'dj.manage_bookings',
    'dj.manage_events',
    'dj.dispatch',
    'dj.manage_crew',
    'dj.manage_maintenance',
    'dj.manage_inspections',
    'dj.manage_expenses',
    'dj.manage_song_requests',
    'dj.view_reports',
    'dj.view_financials',
    'cars.view',
    'cars.create',
    'cars.edit',
    'cars.manage_vehicles',
    'cars.manage_drivers',
    'cars.manage_availability',
    'cars.manage_bookings',
    'makeup.view',
    'makeup.create',
    'makeup.edit',
    'makeup.manage_artists',
    'makeup.manage_services',
    'makeup.manage_availability',
    'makeup.manage_bookings',
    'makeup.manage_portfolio',
    'makeup.manage_supplies',
    'makeup.manage_bridal_party',
    'makeup.manage_trials',
    'makeup.manage_profiles',
    'makeup.manage_inventory',
    'makeup.manage_kits',
    'makeup.manage_dispatch',
    'barber.view',
    'barber.create',
    'barber.edit',
    'barber.manage_barbers',
    'barber.manage_services',
    'barber.manage_availability',
    'barber.manage_bookings',
    'barber.manage_supplies',
    'barber.manage_squad',
    'barber.manage_chairs',
    'barber.manage_recipes',
    'barber.manage_workflows',
    'barber.manage_waybills',
    'barber.manage_radar',
    'flower.view',
    'flower.create',
    'flower.edit',
    'flower.manage_products',
    'flower.manage_arrangements',
    'flower.manage_services',
    'flower.manage_packages',
    'flower.manage_orders',
    'flower.manage_availability',
    'flower.manage_inventory',
    'flower.record_payments',
    'accessory.view',
    'accessory.create',
    'accessory.edit',
    'accessory.manage_inventory',
    'accessory.manage_variants',
    'accessory.manage_services',
    'accessory.manage_bookings',
    'accessory.manage_returns',
    'accessory.manage_custom_orders',
    'accessory.manage_purchasing',
    'accessory.manage_suppliers',
    'accessory.manage_analytics',
    'accessory.manage_ai',
  ],
  accountant: [
    'view_dashboard',
    'view_subscriptions',
    'view_customers',
    'view_bookings',
    'manage_invoices',
    'view_invoices',
    'record_payments',
    'view_payments',
    'view_reports',
    'send_messages',
    'hall.view',
    'hall.manage_pricing',
    'hall.view_reports',
    'dress.view',
    'dress.manage_pricing',
    'dress.view_reports',
    'suit.view',
    'suit.manage_pricing',
    'suit.view_reports',
    'suit.manage_analytics',
    'dj.view',
    'dj.manage_pricing',
    'dj.manage_expenses',
    'dj.view_reports',
    'dj.view_financials',
    'cars.view',
    'cars.manage_pricing',
    'cars.view_reports',
    'makeup.view',
    'makeup.manage_pricing',
    'makeup.view_reports',
    'makeup.manage_analytics',
    'barber.view',
    'barber.manage_pricing',
    'barber.view_reports',
    'barber.manage_analytics',
    'flower.view',
    'flower.manage_pricing',
    'flower.record_payments',
    'flower.view_reports',
    'flower.manage_analytics',
    'flower.manage_procurement',
    'accessory.view',
    'accessory.manage_pricing',
    'accessory.view_reports',
    'accessory.manage_purchasing',
    'accessory.manage_analytics',
  ],
  employee: [
    'view_dashboard',
    'view_subscriptions',
    'manage_customers',
    'view_customers',
    'manage_bookings',
    'view_bookings',
    'view_invoices',
    'manage_catalog',
    'send_messages',
    'hall.view',
    'hall.manage_availability',
    'hall.manage_bookings',
    'dress.view',
    'dress.manage_availability',
    'dress.manage_fittings',
    'dress.manage_alterations',
    'dress.manage_bookings',
    'dress.manage_returns',
    'suit.view',
    'suit.manage_availability',
    'suit.manage_fittings',
    'suit.manage_alterations',
    'suit.manage_bookings',
    'suit.manage_returns',
    'suit.manage_measurements',
    'suit.manage_handover',
    'suit.manage_cleaning',
    'dj.view',
    'dj.manage_services',
    'dj.manage_equipment',
    'dj.manage_availability',
    'dj.manage_bookings',
    'dj.manage_events',
    'dj.dispatch',
    'dj.manage_inspections',
    'dj.manage_song_requests',
    'cars.view',
    'cars.manage_availability',
    'cars.manage_bookings',
    'makeup.view',
    'makeup.manage_services',
    'makeup.manage_availability',
    'makeup.manage_bookings',
    'makeup.manage_portfolio',
    'makeup.manage_supplies',
    'makeup.manage_trials',
    'makeup.manage_profiles',
    'makeup.manage_kits',
    'makeup.manage_dispatch',
    'barber.view',
    'barber.manage_services',
    'barber.manage_availability',
    'barber.manage_bookings',
    'barber.manage_supplies',
    'barber.manage_squad',
    'barber.manage_chairs',
    'barber.manage_workflows',
    'barber.manage_waybills',
    'barber.manage_ai',
    'flower.view',
    'flower.manage_arrangements',
    'flower.manage_orders',
    'flower.manage_availability',
    'flower.manage_inventory',
    'flower.manage_briefs',
    'flower.manage_designs',
    'flower.manage_bom',
    'flower.manage_production',
    'flower.manage_dispatch',
    'accessory.view',
    'accessory.manage_inventory',
    'accessory.manage_bookings',
    'accessory.manage_returns',
    'accessory.manage_custom_orders',
  ],
  staff: [
    'view_dashboard',
    'view_subscriptions',
    'view_customers',
    'view_bookings',
    'send_messages',
    'hall.view',
    'dress.view',
    'suit.view',
    'dj.view',
    'cars.view',
    'makeup.view',
    'barber.view',
    'flower.view',
    'accessory.view',
  ],
};

export interface User {
  id: string;
  name: string;
  nameEn?: string;
  email: string;
  phone: string;
  avatar?: string;
  role: UserRole;
  providerId: string;
  accessibleBusinessIds: string[]; // Businesses this user can access
  accessibleBranchIds: string[];   // 'all' or specific branch IDs
  createdAt: string;
}

export interface InvoiceSettings {
  prefix: string;
  footerNotes: string;
  paymentTermsDays: number;
  showTaxBreakdown: boolean;
}

export interface Provider {
  id: string;
  name: string;
  legalName: string;
  commercialRegistrationNumber: string; // رقم السجل التجاري
  taxRegistrationNumber: string;        // رقم التسجيل الضريبي (مصلحة الضرائب المصرية)
  country: string;                      // 'EG'
  currency: string;                     // default: 'EGP' / 'ج.م'
  taxRate: number;                      // Configurable tax percentage, e.g. 14 for Egyptian VAT or 0
  isTaxEnabled: boolean;                // Toggle tax application
  invoiceSettings: InvoiceSettings;
  email: string;
  phone: string;
  logo?: string;
  website?: string;
  city: string;
  address: string;
  status: 'active' | 'pending' | 'suspended';
  createdAt: string;
}

export interface Business {
  id: string;
  providerId: string;
  name: string;
  nameEn: string;
  type: BusinessType;
  licenseNumber: string;
  phone: string;
  email: string;
  logo?: string;
  coverImage?: string;
  status: 'active' | 'inactive';
  description?: string;
  branchesCount: number;
  createdAt: string;
}

export interface Branch {
  id: string;
  businessId: string;
  providerId: string;
  name: string;
  nameEn: string;
  code: string;
  city: string;
  address: string;
  phone: string;
  managerEmployeeId?: string;
  isActive: boolean;
  capacity?: number;
  createdAt: string;
}

export interface Employee {
  id: string;
  providerId: string;
  businessId: string;
  branchId: string;
  name: string;
  role: UserRole;
  email: string;
  phone: string;
  nationalId?: string; // الرقم القومي
  joinDate: string;
  salary?: number;
  status: 'active' | 'on_leave' | 'inactive';
  avatar?: string;
}

export interface Customer {
  id: string;
  providerId: string;
  name: string;
  phone: string;
  email?: string;
  nationalId?: string; // الرقم القومي للعميل / العريس
  city: string;
  address?: string;
  totalBookings: number;
  totalSpent: number;
  notes?: string;
  weddingDate?: string;
  groomName?: string;
  brideName?: string;
  createdAt: string;
}

export interface Wedding {
  id: string;
  providerId: string;
  customerId: string;
  groomName: string;
  brideName: string;
  weddingDate: string; // YYYY-MM-DD
  weddingTime?: string;
  venueName?: string;
  city: string;
  guestCount?: number;
  budget?: number;
  notes?: string;
  status: 'upcoming' | 'in_progress' | 'completed' | 'cancelled';
  createdAt: string;
}

export interface Service {
  id: string;
  businessId: string;
  branchId?: string; // empty means all branches
  name: string;
  category: string;
  durationMinutes?: number;
  price: number;
  description: string;
  isAvailable: boolean;
  businessType: BusinessType;
}

export interface Product {
  id: string;
  businessId: string;
  branchId?: string;
  sku: string;
  name: string;
  category: string;
  costPrice: number;
  rentalPrice?: number;
  salePrice?: number;
  stockQuantity: number;
  availableQuantity: number;
  condition: 'new' | 'excellent' | 'good' | 'maintenance';
  status: 'available' | 'rented' | 'reserved' | 'out_of_stock';
  businessType: BusinessType;
}

export type CanonicalOrderStatus =
  | 'SUBMITTED'
  | 'ACCEPTED'
  | 'IN_PROGRESS'
  | 'REJECTED'
  | 'COMPLETED'
  | 'CANCELLED';

export type CanonicalPaymentStatus =
  | 'UNPAID'
  | 'AUTHORIZED'
  | 'PARTIALLY_PAID'
  | 'FULLY_PAID'
  | 'REFUND_PENDING'
  | 'REFUNDED'
  | 'FAILED';

export type BookingStatus =
  | CanonicalOrderStatus
  | 'pending'
  | 'confirmed'
  | 'in_progress'
  | 'rejected'
  | 'completed'
  | 'cancelled';

export type PaymentStatus =
  | CanonicalPaymentStatus
  | 'unpaid'
  | 'partial'
  | 'partially_paid'
  | 'paid'
  | 'authorized'
  | 'refund_pending'
  | 'refunded'
  | 'failed';

export type OrderSource = 'MARKETPLACE' | 'PRIVATE';

export interface AppCustomerOrderProjection {
  orderId: string;
  weddingId?: string;
  displayName: string;
  phone: string; // MASKED until order is ACCEPTED
  isPhoneMasked: boolean;
  eventDate: string;
  city: string;
  governorate?: string;
}

export interface PrivateCustomer {
  id: string; // UUID
  providerId: string; // UUID
  name: string;
  phone: string;
  email?: string;
  nationalId?: string;
  city: string;
  address?: string;
  totalBookings: number;
  totalSpent: number;
  totalSpentMinor?: number;
  notes?: string;
  weddingDate?: string;
  groomName?: string;
  brideName?: string;
  createdAt: string;
}

export function toCanonicalOrderStatus(status: BookingStatus): CanonicalOrderStatus {
  switch (status) {
    case 'pending':
    case 'SUBMITTED':
      return 'SUBMITTED';
    case 'confirmed':
    case 'ACCEPTED':
      return 'ACCEPTED';
    case 'in_progress':
    case 'IN_PROGRESS':
      return 'IN_PROGRESS';
    case 'rejected':
    case 'REJECTED':
      return 'REJECTED';
    case 'completed':
    case 'COMPLETED':
      return 'COMPLETED';
    case 'cancelled':
    case 'CANCELLED':
      return 'CANCELLED';
    default:
      return 'SUBMITTED';
  }
}

export function toCanonicalPaymentStatus(status: PaymentStatus): CanonicalPaymentStatus {
  switch (status) {
    case 'unpaid':
    case 'UNPAID':
      return 'UNPAID';
    case 'partial':
    case 'partially_paid':
    case 'PARTIALLY_PAID':
      return 'PARTIALLY_PAID';
    case 'paid':
    case 'FULLY_PAID':
      return 'FULLY_PAID';
    case 'refunded':
    case 'REFUNDED':
      return 'REFUNDED';
    case 'authorized':
    case 'AUTHORIZED':
      return 'AUTHORIZED';
    case 'failed':
    case 'FAILED':
      return 'FAILED';
    case 'refund_pending':
    case 'REFUND_PENDING':
      return 'REFUND_PENDING';
    default:
      return 'UNPAID';
  }
}

export interface HallBookingDetails {
  hallId?: string;
  hallName?: string;
  packageId?: string;
  packageName?: string;
  guestCount?: number;
  menuId?: string;
  menuName?: string;
  cakeId?: string;
  cakeName?: string;
  decorationId?: string;
  decorationName?: string;
  entertainmentIds?: string[];
  entertainmentNames?: string[];
  songRequests?: {
    entranceSong?: string;
    firstDanceSong?: string;
    cakeSong?: string;
    specialNotes?: string;
    playlistItems?: string[];
  };
  baseHallPrice?: number;
  packagePrice?: number;
  menuPerPersonPrice?: number;
  additionalServicesPrice?: number;
  discountAmount?: number;
}

export type RejectionReasonCode =
  | 'DATE_UNAVAILABLE'
  | 'PRICE_MISMATCH'
  | 'OUT_OF_CAPACITY'
  | 'LOGISTICAL_CONFLICT'
  | 'CUSTOMER_REQUEST'
  | 'OTHER';

export interface Booking {
  id: string;
  bookingNumber: string;
  providerId: string;
  businessId: string;
  branchId: string;
  customerId: string;
  weddingId?: string;
  source?: OrderSource; // 'MARKETPLACE' | 'PRIVATE'
  serviceIds: string[];
  productIds?: string[];
  bookingDate: string; // creation or agreement date
  eventDate: string;   // date of service / wedding
  startTime?: string;
  endTime?: string;
  totalAmount: number; // In EGP
  depositAmount: number; // In EGP
  paidAmount: number; // In EGP
  totalAmountMinor?: number; // In Integer Piastres
  depositAmountMinor?: number; // In Integer Piastres
  paidAmountMinor?: number; // In Integer Piastres
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  rejectionReasonCode?: RejectionReasonCode | string;
  rejectionReasonDetails?: string;
  cancelledAt?: string;
  cancellationReason?: string;
  pricingBreakdown?: {
    netMinor: number;
    vatMinor: number;
    grossMinor: number;
    depositMinor: number;
    remainderMinor: number;
    commissionMinor: number;
  };
  notes?: string;
  hallDetails?: HallBookingDetails;
  dressDetails?: DressBookingDetails;
  suitDetails?: SuitBookingDetails;
  djDetails?: DJBookingDetails;
  carDetails?: CarBookingDetails;
  makeupDetails?: MakeupBookingDetails;
  barberDetails?: BarberBookingDetails;
  flowerDetails?: FlowerBookingDetails;
  flowersDetails?: FlowerBookingDetails;
  accessoryDetails?: AccessoryBookingDetails;
  createdAt: string;
}

export interface InvoiceItem {
  id: string;
  description: string;
  type: 'service' | 'product' | 'custom';
  itemId?: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export type InvoiceStatus = 'draft' | 'issued' | 'paid' | 'partially_paid' | 'overdue' | 'cancelled';

export interface Invoice {
  id: string;
  invoiceNumber: string;
  providerId: string;
  businessId: string;
  branchId: string;
  customerId: string;
  bookingId?: string;
  issueDate: string;
  dueDate: string;
  items: InvoiceItem[];
  subtotal: number;
  taxRateApplied: number; // Configurable tax rate at time of issuance (e.g. 14% or 0%)
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  paidAmount: number;
  status: InvoiceStatus;
  currency: string;       // Default 'EGP'
  notes?: string;
  createdAt: string;
}

// Configurable Payment Methods for Egypt & International (Cash, Card, Bank Transfer, InstaPay/Mobile Wallets, Cheques)
export type PaymentMethod =
  | 'cash'
  | 'card'
  | 'bank_transfer'
  | 'electronic_wallet' // InstaPay, Vodafone Cash, Orange Money, etc.
  | 'cheque'
  | 'other';

export interface Payment {
  id: string;
  paymentNumber: string;
  providerId: string;
  businessId: string;
  branchId: string;
  invoiceId?: string;
  bookingId?: string;
  customerId: string;
  amount: number;
  currency: string; // Default 'EGP'
  paymentMethod: PaymentMethod;
  paymentProviderName?: string; // Optional gateway or bank name (e.g. 'InstaPay', 'CIB', 'Fawry', 'Banque Misr')
  transactionRef?: string;
  paymentDate: string;
  recordedByEmployeeId: string;
  notes?: string;
  // Core's full payment lifecycle. `failed` and `refund_pending` were previously
  // absent, which forced them to be reported as 'successful' and counted as revenue.
  status: 'successful' | 'pending' | 'refunded' | 'refund_pending' | 'failed';
}

export interface Message {
  id: string;
  providerId: string;
  businessId: string;
  conversationId: string;
  senderType: 'provider' | 'customer' | 'employee';
  senderId: string;
  senderName: string;
  recipientId: string;
  recipientName: string;
  content: string;
  timestamp: string;
  isRead: boolean;
}

export interface Conversation {
  id: string;
  customerId?: string;
  customerName: string;
  businessId: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  avatar?: string;
}

export interface Notification {
  id: string;
  providerId: string;
  businessId?: string;
  title: string;
  message: string;
  type: 'booking' | 'payment' | 'wedding' | 'system' | 'customer';
  isRead: boolean;
  timestamp: string;
  linkTarget?: string;
}
