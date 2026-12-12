import React, { useState } from 'react';
import { ShieldAlert, AlertTriangle } from 'lucide-react';
import { Topbar } from './Topbar';
import { Sidebar } from './Sidebar';
import { DashboardView } from '../views/DashboardView';
import { CustomersView } from '../views/CustomersView';
import { BookingsView } from '../views/BookingsView';
import { CalendarView } from '../views/CalendarView';
import { CatalogView } from '../views/CatalogView';
import { EmployeesView } from '../views/EmployeesView';
import { InvoicesView } from '../views/InvoicesView';
import { PaymentsView } from '../views/PaymentsView';
import { MessagesView } from '../views/MessagesView';
import { NotificationsView } from '../views/NotificationsView';
import { ReportsView } from '../views/ReportsView';
import { SettingsView } from '../views/SettingsView';
import { AdminSubscriptionsView } from '../views/AdminSubscriptionsView';
import { BusinessSubscriptionView } from '../views/BusinessSubscriptionView';

// Wedding Hall Specialized Views
import { HallsListView } from '../../modules/halls/pages/HallsListView';
import { HallPackagesView } from '../../modules/halls/pages/HallPackagesView';
import { HallServicesView } from '../../modules/halls/pages/HallServicesView';
import { HallMenusView } from '../../modules/halls/pages/HallMenusView';
import { HallCakesView } from '../../modules/halls/pages/HallCakesView';
import { HallDecorationView } from '../../modules/halls/pages/HallDecorationView';
import { HallEntertainmentView } from '../../modules/halls/pages/HallEntertainmentView';
import { HallAvailabilityView } from '../../modules/halls/pages/HallAvailabilityView';
import { HallDashboardView } from '../../modules/halls/pages/HallDashboardView';
import { HallReportsView } from '../../modules/halls/pages/HallReportsView';
import { HallLeadsView } from '../../modules/halls/pages/HallLeadsView';
import { HallQuotationsView } from '../../modules/halls/pages/HallQuotationsView';
import { HallContractsView } from '../../modules/halls/pages/HallContractsView';
import { HallVendorsView } from '../../modules/halls/pages/HallVendorsView';
import { HallInventoryView } from '../../modules/halls/pages/HallInventoryView';
import { HallOperationsView } from '../../modules/halls/pages/HallOperationsView';
import { HallSettlementView } from '../../modules/halls/pages/HallSettlementView';
import { HallAnalyticsView } from '../../modules/halls/pages/HallAnalyticsView';
import { HallAIInsightsView } from '../../modules/halls/pages/HallAIInsightsView';

// Wedding Dresses Specialized Views
import { DressDashboardView } from '../../modules/dresses/pages/DressDashboardView';
import { DressesListView } from '../../modules/dresses/pages/DressesListView';
import { DressCollectionsView } from '../../modules/dresses/pages/DressCollectionsView';
import { DressFittingsView } from '../../modules/dresses/pages/DressFittingsView';
import { DressAlterationsView } from '../../modules/dresses/pages/DressAlterationsView';
import { DressAvailabilityView } from '../../modules/dresses/pages/DressAvailabilityView';
import { DressReturnsView } from '../../modules/dresses/pages/DressReturnsView';
import { DressReportsView } from '../../modules/dresses/pages/DressReportsView';
import { DressMeasurementsView } from '../../modules/dresses/pages/DressMeasurementsView';
import { DressAlterationsV2View } from '../../modules/dresses/pages/DressAlterationsV2View';
import { DressAccessoriesView } from '../../modules/dresses/pages/DressAccessoriesView';
import { DressSmartFittingsView } from '../../modules/dresses/pages/DressSmartFittingsView';
import { DressMaintenanceView } from '../../modules/dresses/pages/DressMaintenanceView';
import { DressLookbookView } from '../../modules/dresses/pages/DressLookbookView';
import { PrivateClientGalleryView } from '../../modules/dresses/pages/PrivateClientGalleryView';
import { DressSettlementsView } from '../../modules/dresses/pages/DressSettlementsView';
import { DressAtelierAnalyticsView } from '../../modules/dresses/pages/DressAtelierAnalyticsView';
import { DressAIAtelierView } from '../../modules/dresses/pages/DressAIAtelierView';

// Suits Specialized Views
import { SuitDashboardView } from '../../modules/suits/pages/SuitDashboardView';
import { SuitsListView } from '../../modules/suits/pages/SuitsListView';
import { SuitCollectionsView } from '../../modules/suits/pages/SuitCollectionsView';
import { SuitFittingsView } from '../../modules/suits/pages/SuitFittingsView';
import { SuitAlterationsView } from '../../modules/suits/pages/SuitAlterationsView';
import { SuitAvailabilityView } from '../../modules/suits/pages/SuitAvailabilityView';
import { SuitReturnsView } from '../../modules/suits/pages/SuitReturnsView';
import { SuitReportsView } from '../../modules/suits/pages/SuitReportsView';
import { SuitV2GarmentsView } from '../../modules/suits/pages/SuitV2GarmentsView';
import { SuitV2TailoringView } from '../../modules/suits/pages/SuitV2TailoringView';
import { SuitV2HandoverView } from '../../modules/suits/pages/SuitV2HandoverView';
import { SuitV2CleaningView } from '../../modules/suits/pages/SuitV2CleaningView';
import { SuitV2BundlesView } from '../../modules/suits/pages/SuitV2BundlesView';
import { SuitV2AnalyticsView } from '../../modules/suits/pages/SuitV2AnalyticsView';
import { SuitV2AIStylistView } from '../../modules/suits/pages/SuitV2AIStylistView';

// DJ & Entertainment Specialized Views
import { DJDashboardView } from '../../modules/dj/pages/DJDashboardView';
import { DJListView } from '../../modules/dj/pages/DJListView';
import { DJCrewView } from '../../modules/dj/pages/DJCrewView';
import { DJLeadsView } from '../../modules/dj/pages/DJLeadsView';
import { DJEventsView } from '../../modules/dj/pages/DJEventsView';
import { DJPackagesView } from '../../modules/dj/pages/DJPackagesView';
import { DJEquipmentView } from '../../modules/dj/pages/DJEquipmentView';
import { DJMaintenanceView } from '../../modules/dj/pages/DJMaintenanceView';
import { DJSongsView } from '../../modules/dj/pages/DJSongsView';
import { DJExpensesView } from '../../modules/dj/pages/DJExpensesView';
import { DJAnalyticsView } from '../../modules/dj/pages/DJAnalyticsView';
import { DJAIInsightsView } from '../../modules/dj/pages/DJAIInsightsView';
import { DJAvailabilityView } from '../../modules/dj/pages/DJAvailabilityView';
import { DJReportsView } from '../../modules/dj/pages/DJReportsView';

// Wedding Cars & Transportation Specialized Views
import { CarsDashboardView } from '../../modules/cars/pages/CarsDashboardView';
import { CarsVehiclesView } from '../../modules/cars/pages/CarsVehiclesView';
import { CarsDriversView } from '../../modules/cars/pages/CarsDriversView';
import { CarsTripsView } from '../../modules/cars/pages/CarsTripsView';
import { CarsMaintenanceView } from '../../modules/cars/pages/CarsMaintenanceView';
import { CarsExpensesView } from '../../modules/cars/pages/CarsExpensesView';
import { CarsPackagesView } from '../../modules/cars/pages/CarsPackagesView';
import { CarsAddonsView } from '../../modules/cars/pages/CarsAddonsView';
import { CarsAvailabilityView } from '../../modules/cars/pages/CarsAvailabilityView';
import { CarsReportsView } from '../../modules/cars/pages/CarsReportsView';

// Makeup Artists & Beauty Studio Specialized Views
import { MakeupDashboardView } from '../../modules/makeup/pages/MakeupDashboardView';
import { MakeupArtistsView } from '../../modules/makeup/pages/MakeupArtistsView';
import { MakeupServicesView } from '../../modules/makeup/pages/MakeupServicesView';
import { MakeupAddonsView } from '../../modules/makeup/pages/MakeupAddonsView';
import { MakeupAvailabilityView } from '../../modules/makeup/pages/MakeupAvailabilityView';
import { MakeupPortfolioView } from '../../modules/makeup/pages/MakeupPortfolioView';
import { MakeupSuppliesView } from '../../modules/makeup/pages/MakeupSuppliesView';
import { MakeupReportsView } from '../../modules/makeup/pages/MakeupReportsView';
import { MakeupV2BridalPartyView } from '../../modules/makeup/pages/MakeupV2BridalPartyView';
import { MakeupV2TrialsView } from '../../modules/makeup/pages/MakeupV2TrialsView';
import { MakeupV2ProfilesView } from '../../modules/makeup/pages/MakeupV2ProfilesView';
import { MakeupV2KitsView } from '../../modules/makeup/pages/MakeupV2KitsView';
import { MakeupV2MobileOpsView } from '../../modules/makeup/pages/MakeupV2MobileOpsView';
import { MakeupV2AnalyticsView } from '../../modules/makeup/pages/MakeupV2AnalyticsView';
import { MakeupV2AIAdvisorView } from '../../modules/makeup/pages/MakeupV2AIAdvisorView';

// Barbers & Groom Care Specialized Views
import { BarberDashboardView } from '../../modules/barber/pages/BarberDashboardView';
import { BarbersListView } from '../../modules/barber/pages/BarbersListView';
import { BarberServicesView } from '../../modules/barber/pages/BarberServicesView';
import { BarberAddonsView } from '../../modules/barber/pages/BarberAddonsView';
import { BarberAvailabilityView } from '../../modules/barber/pages/BarberAvailabilityView';
import { BarberSuppliesView } from '../../modules/barber/pages/BarberSuppliesView';
import { BarberReportsView } from '../../modules/barber/pages/BarberReportsView';
import { BarberV2SquadView } from '../../modules/barber/pages/BarberV2SquadView';
import { BarberV2WorkflowView } from '../../modules/barber/pages/BarberV2WorkflowView';
import { BarberV2ChairsView } from '../../modules/barber/pages/BarberV2ChairsView';
import { BarberV2InventoryView } from '../../modules/barber/pages/BarberV2InventoryView';
import { BarberV2MobileView } from '../../modules/barber/pages/BarberV2MobileView';
import { BarberV2AnalyticsView } from '../../modules/barber/pages/BarberV2AnalyticsView';
import { BarberV2AIAdvisorView } from '../../modules/barber/pages/BarberV2AIAdvisorView';
import { BarberV2RadarView } from '../../modules/barber/pages/BarberV2RadarView';

// Flowers & Floral Design Specialized Views
import { FlowersDashboardView } from '../../modules/flowers/pages/FlowersDashboardView';
import { FlowerCatalogView } from '../../modules/flowers/pages/FlowerCatalogView';
import { FlowerArrangementsView } from '../../modules/flowers/pages/FlowerArrangementsView';
import { FlowerServicesPackagesView } from '../../modules/flowers/pages/FlowerServicesPackagesView';
import { FlowerOrdersView } from '../../modules/flowers/pages/FlowerOrdersView';
import { FlowerAvailabilityView } from '../../modules/flowers/pages/FlowerAvailabilityView';
import { FlowerSuppliersView } from '../../modules/flowers/pages/FlowerSuppliersView';
import { FlowerReportsView } from '../../modules/flowers/pages/FlowerReportsView';
import { FlowerV2DesignsView } from '../../modules/flowers/pages/FlowerV2DesignsView';
import { FlowerV2BriefsView } from '../../modules/flowers/pages/FlowerV2BriefsView';
import { FlowerV2ProductionView } from '../../modules/flowers/pages/FlowerV2ProductionView';
import { FlowerV2InventoryView } from '../../modules/flowers/pages/FlowerV2InventoryView';
import { FlowerV2ProcurementView } from '../../modules/flowers/pages/FlowerV2ProcurementView';
import { FlowerV2DispatchView } from '../../modules/flowers/pages/FlowerV2DispatchView';
import { FlowerV2TimelineView } from '../../modules/flowers/pages/FlowerV2TimelineView';
import { FlowerV2AnalyticsView } from '../../modules/flowers/pages/FlowerV2AnalyticsView';
import { FlowerV2AIAdvisorView } from '../../modules/flowers/pages/FlowerV2AIAdvisorView';

// Wedding Accessories & Jewelry Specialized Views
import { AccessoriesDashboardView } from '../../modules/accessories/pages/AccessoriesDashboardView';
import { AccessoriesProductsView } from '../../modules/accessories/pages/AccessoriesProductsView';
import { AccessoriesSetsView } from '../../modules/accessories/pages/AccessoriesSetsView';
import { AccessoriesServicesView } from '../../modules/accessories/pages/AccessoriesServicesView';
import { AccessoriesInventoryView } from '../../modules/accessories/pages/AccessoriesInventoryView';
import { AccessoriesOrdersView } from '../../modules/accessories/pages/AccessoriesOrdersView';
import { AccessoriesReturnsView } from '../../modules/accessories/pages/AccessoriesReturnsView';
import { AccessoriesAvailabilityView } from '../../modules/accessories/pages/AccessoriesAvailabilityView';
import { AccessoriesCustomOrdersView } from '../../modules/accessories/pages/AccessoriesCustomOrdersView';
import { AccessoriesReportsView } from '../../modules/accessories/pages/AccessoriesReportsView';
import { AccessoriesPurchasingView } from '../../modules/accessories/pages/AccessoriesPurchasingView';
import { AccessoriesAIBusinessInsightsView } from '../../modules/accessories/pages/AccessoriesAIBusinessInsightsView';

import { Modal } from '../common/Modal';
import { Input, Select } from '../common/FormInputs';
import { Button } from '../common/Button';
import { storage } from '../../services/storage';
import { coreGateway } from '../../core';
import { isHttpMode } from '../../core/http/config';
import { UuidUtils } from '../../utils/uuid';
import { syncFromCore, mapCoreError, onCoreSynced } from '../../core/sync/coreDataSync';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { Booking, Customer, Wedding, Invoice, Payment, PaymentMethod, PermissionAction } from '../../types';
import { LegalLinks } from '../public/LegalLinks';

const VIEW_REQUIRED_PERMISSIONS: Record<string, PermissionAction | null> = {
  dashboard: 'view_dashboard',
  halls: 'hall.view',
  hall_packages: 'hall.manage_packages',
  hall_services: 'hall.manage_services',
  hall_menus: 'hall.manage_services',
  hall_cakes: 'hall.manage_services',
  hall_decoration: 'hall.manage_services',
  hall_entertainment: 'hall.manage_services',
  hall_availability: 'hall.manage_availability',
  hall_leads: 'hall.view',
  hall_quotations: 'hall.view',
  hall_contracts: 'hall.manage_bookings',
  hall_vendors: 'hall.view',
  hall_inventory: 'hall.manage_services',
  hall_operations: 'hall.manage_bookings',
  hall_settlements: 'hall.manage_pricing',
  hall_analytics: 'hall.view_reports',
  hall_ai_insights: 'hall.view_reports',
  dresses_list: 'dress.view',
  dress_collections: 'dress.view',
  dress_fittings: 'dress.manage_fittings',
  dress_alterations: 'dress.manage_alterations',
  dress_availability: 'dress.manage_availability',
  dress_returns: 'dress.manage_returns',
  dress_reports: 'dress.view_reports',
  dress_measurements: 'dress.view',
  dress_smart_fittings: 'dress.manage_fittings',
  dress_alterations_v2: 'dress.manage_alterations',
  dress_accessories: 'dress.view',
  dress_maintenance: 'dress.manage_inventory',
  dress_lookbook: 'dress.view',
  dress_client_gallery: 'dress.view',
  dress_settlements: 'dress.manage_returns',
  dress_atelier_analytics: 'dress.view_reports',
  dress_ai_atelier: 'dress.view_reports',
  suits_list: 'suit.view',
  suit_garments: 'suit.manage_garments',
  suit_collections: 'suit.view',
  suit_tailoring: 'suit.manage_alterations',
  suit_fittings: 'suit.manage_fittings',
  suit_alterations: 'suit.manage_alterations',
  suit_handover: 'suit.manage_handover',
  suit_cleaning: 'suit.manage_cleaning',
  suit_bundles: 'suit.manage_pricing',
  suit_availability: 'suit.manage_availability',
  suit_returns: 'suit.manage_returns',
  suit_v2_analytics: 'suit.manage_analytics',
  suit_ai_stylist: 'suit.manage_ai',
  suit_reports: 'suit.view_reports',
  dj_list: 'dj.view',
  dj_crew: 'dj.manage_crew',
  dj_leads: 'dj.view',
  dj_events: 'dj.manage_events',
  dj_packages: 'dj.manage_packages',
  dj_equipment: 'dj.manage_equipment',
  dj_maintenance: 'dj.manage_maintenance',
  dj_songs: 'dj.manage_song_requests',
  dj_expenses: 'dj.manage_expenses',
  dj_analytics: 'dj.view_reports',
  dj_ai_insights: 'dj.view_reports',
  dj_availability: 'dj.manage_availability',
  dj_reports: 'dj.view_reports',
  cars_fleet: 'cars.view',
  cars_drivers: 'cars.manage_drivers',
  cars_trips: 'cars.manage_bookings',
  cars_maintenance: 'cars.manage_vehicles',
  cars_expenses: 'cars.manage_pricing',
  cars_packages: 'cars.manage_packages',
  cars_addons: 'cars.manage_addons',
  cars_availability: 'cars.manage_availability',
  cars_reports: 'cars.view_reports',
  makeup_artists: 'makeup.view',
  makeup_services: 'makeup.manage_services',
  makeup_addons: 'makeup.manage_services',
  makeup_availability: 'makeup.manage_availability',
  makeup_portfolio: 'makeup.manage_portfolio',
  makeup_supplies: 'makeup.manage_supplies',
  makeup_reports: 'makeup.view_reports',
  barber_list: 'barber.view',
  barber_services: 'barber.manage_services',
  barber_addons: 'barber.manage_services',
  barber_availability: 'barber.manage_availability',
  barber_supplies: 'barber.manage_supplies',
  barber_reports: 'barber.view_reports',
  barber_squad: 'barber.manage_squad',
  barber_workflow: 'barber.manage_workflows',
  barber_chairs: 'barber.manage_chairs',
  barber_recipes: 'barber.manage_recipes',
  barber_mobile: 'barber.manage_waybills',
  barber_v2_analytics: 'barber.manage_analytics',
  barber_ai_advisor: 'barber.manage_ai',
  barber_radar: 'barber.manage_radar',
  flower_catalog: 'flower.manage_products',
  flower_arrangements: 'flower.manage_arrangements',
  flower_services: 'flower.manage_services',
  flower_orders: 'flower.view',
  flower_availability: 'flower.manage_availability',
  flower_suppliers: 'flower.manage_products',
  flower_reports: 'flower.view_reports',
  flower_designs: 'flower.manage_designs',
  flower_briefs: 'flower.manage_briefs',
  flower_production: 'flower.manage_production',
  flower_inventory_v2: 'flower.manage_inventory',
  flower_procurement: 'flower.manage_procurement',
  flower_dispatch: 'flower.manage_dispatch',
  flower_timeline: 'flower.manage_availability',
  flower_analytics: 'flower.manage_analytics',
  flower_ai_advisor: 'flower.manage_ai',
  accessory_products: 'accessory.view',
  accessory_sets: 'accessory.view',
  accessory_services: 'accessory.manage_services',
  accessory_inventory: 'accessory.manage_inventory',
  accessory_orders: 'accessory.manage_bookings',
  accessory_returns: 'accessory.manage_returns',
  accessory_availability: 'accessory.manage_bookings',
  accessory_custom_orders: 'accessory.manage_custom_orders',
  accessory_purchasing: 'accessory.manage_purchasing',
  accessory_ai_insights: 'accessory.manage_ai',
  accessory_reports: 'accessory.view_reports',
  customers: 'view_customers',
  bookings: 'view_bookings',
  calendar: 'view_bookings',
  services: 'manage_catalog',
  employees: 'view_employees',
  invoices: 'view_invoices',
  payments: 'view_payments',
  messages: 'send_messages',
  notifications: null,
  reports: 'view_reports',
  subscriptions: 'view_subscriptions',
  settings: 'manage_settings',
};

interface ProviderWorkspaceLayoutProps {
  onOpenCommandCenter?: () => void;
}

export const ProviderWorkspaceLayout: React.FC<ProviderWorkspaceLayoutProps> = ({ onOpenCommandCenter }) => {
  const {
    currentUser,
    currentProvider,
    currentBusiness,
    refreshState,
    currency,
    taxRate,
    isTaxEnabled,
    hasPermission,
    isSubscriptionExpired,
    effectiveSubscriptionStatus,
    remainingTrialDays,
  } = useAuth();
  const { t } = useLanguage();
  const [currentView, setCurrentView] = useState<string>('dashboard');

  // Quick Action Modal states
  const [quickBookingOpen, setQuickBookingOpen] = useState(false);
  const [quickCustomerOpen, setQuickCustomerOpen] = useState(false);
  const [quickInvoiceOpen, setQuickInvoiceOpen] = useState(false);
  const [quickPaymentOpen, setQuickPaymentOpen] = useState(false);

  // Quick Customer state
  const [quickCustName, setQuickCustName] = useState('');
  const [quickCustPhone, setQuickCustPhone] = useState('');
  const [quickGroomName, setQuickGroomName] = useState('');
  const [quickBrideName, setQuickBrideName] = useState('');
  const [quickWedDate, setQuickWedDate] = useState('');

  // Quick Payment state
  const [quickPayCustomerId, setQuickPayCustomerId] = useState('');
  const [quickPayAmount, setQuickPayAmount] = useState('5000');
  /** Core records a payment against a booking; there is no booking-less receipt. */
  const [quickPayBookingId, setQuickPayBookingId] = useState('');
  // Cash by default, matching the payments screen.
  const [quickPayMethod, setQuickPayMethod] = useState<PaymentMethod>('cash');
  const [quickPayProviderName, setQuickPayProviderName] = useState('');
  /** Only a reference the user typed from a real statement. */
  const [quickPayRef, setQuickPayRef] = useState('');
  /** Set when Core rejects a quick action; never swallowed. */
  const [quickActionError, setQuickActionError] = useState<string | null>(null);
  const [isQuickSaving, setIsQuickSaving] = useState(false);

  // Quick Invoice state
  const [quickInvCustomerId, setQuickInvCustomerId] = useState('');
  const [quickInvAmount, setQuickInvAmount] = useState('20000');
  const [quickInvDesc, setQuickInvDesc] = useState('فاتورة باقة حجز مناسبة زفاف');

  /**
   * Customers and bookings read from the Core snapshot in http mode, so the
   * quick forms offer UUIDs Core accepts. local mode reads the seeded rows.
   */
  const [customers, setCustomers] = useState<Customer[]>(() =>
    storage.getCustomers(currentProvider?.id)
  );
  const [quickPayBookings, setQuickPayBookings] = useState<Booking[]>(() =>
    storage.getBookings(currentBusiness?.id)
  );

  React.useEffect(() => {
    const read = () => {
      setCustomers(storage.getCustomers(currentProvider?.id));
      setQuickPayBookings(storage.getBookings(currentBusiness?.id));
    };
    read();
    return onCoreSynced(read);
  }, [currentProvider?.id, currentBusiness?.id]);
  const branches = storage.getBranches(currentBusiness?.id);

  const handleQuickCustomerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickCustName || !quickCustPhone) return;

    // http mode: the customer must exist on Core with a real UUID. A local
    // `cust_${Date.now()}` id was later rejected by Core when issuing an invoice.
    if (isHttpMode()) {
      try {
        setIsQuickSaving(true);
        setQuickActionError(null);
        const saved = await coreGateway.savePrivateCustomer(
          {
            providerId: currentProvider?.id || '',
            name: quickCustName,
            phone: quickCustPhone,
            city: 'القاهرة',
            groomName: quickGroomName,
            brideName: quickBrideName,
          } as never,
          UuidUtils.generate()
        );
        await syncFromCore();
        setQuickCustomerOpen(false);
        setQuickCustName('');
        setQuickCustPhone('');
        // Use Core's id, never a generated one.
        setQuickPayCustomerId(saved.id);
        refreshState();
      } catch (err) {
        setQuickActionError(mapCoreError(err));
      } finally {
        setIsQuickSaving(false);
      }
      return;
    }

    const id = 'cust_' + Date.now();
    const cust: Customer = {
      id,
      providerId: currentProvider?.id || 'prov_egypt_1',
      name: quickCustName,
      phone: quickCustPhone,
      city: 'القاهرة',
      totalBookings: 0,
      totalSpent: 0,
      groomName: quickGroomName,
      brideName: quickBrideName,
      weddingDate: quickWedDate,
      createdAt: new Date().toISOString(),
    };
    storage.saveCustomer(cust);

    if (quickWedDate || quickGroomName) {
      const wed: Wedding = {
        id: 'wed_' + Date.now(),
        providerId: currentProvider?.id || 'prov_egypt_1',
        customerId: id,
        groomName: quickGroomName || quickCustName,
        brideName: quickBrideName || 'العروس',
        weddingDate: quickWedDate || new Date().toISOString().split('T')[0],
        city: 'القاهرة',
        status: 'upcoming',
        createdAt: new Date().toISOString(),
      };
      storage.saveWedding(wed);
    }

    setQuickCustomerOpen(false);
    setQuickCustName('');
    setQuickCustPhone('');
    setQuickGroomName('');
    setQuickBrideName('');
    setQuickWedDate('');
    refreshState();
  };

  const handleQuickPaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetCustId = quickPayCustomerId || customers[0]?.id;
    if (!targetCustId) return;

    // http mode: the receipt must exist on Core. Writing only to storage showed a
    // successful receipt that the next sync then erased.
    if (isHttpMode()) {
      const bookingId = quickPayBookingId || undefined;
      if (!bookingId) {
        setQuickActionError('اختر الحجز المرتبط بالسند — Core لا يقبل سندًا بلا حجز.');
        return;
      }
      try {
        setIsQuickSaving(true);
        setQuickActionError(null);
        await coreGateway.recordManualPayment(
          {
            providerId: currentProvider?.id || '',
            businessId: currentBusiness?.id || '',
            branchId: branches[0]?.id || '',
            bookingId,
            customerId: targetCustId,
            amount: parseFloat(quickPayAmount) || 0,
            paymentMethod: quickPayMethod,
            paymentProviderName:
              quickPayMethod === 'electronic_wallet' ? quickPayProviderName : undefined,
            transactionRef: quickPayRef.trim() || undefined,
            recordedByEmployeeId: currentUser?.id || '',
            notes: 'سند قبض سريع عبر الشريط العلوي',
          },
          UuidUtils.generate()
        );
        await syncFromCore();
        setQuickPaymentOpen(false);
        refreshState();
      } catch (err) {
        setQuickActionError(mapCoreError(err));
      } finally {
        setIsQuickSaving(false);
      }
      return;
    }

    const payment: Payment = {
      id: 'pay_' + Date.now(),
      paymentNumber: `REC-EG-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      providerId: currentProvider?.id || 'prov_egypt_1',
      businessId: currentBusiness?.id || 'biz_hall_1',
      branchId: branches[0]?.id || 'br_hall_tagamoa',
      customerId: targetCustId,
      amount: parseFloat(quickPayAmount) || 0,
      currency: currency,
      paymentMethod: quickPayMethod,
      paymentProviderName: quickPayProviderName,
      // No fabricated reference: local storage must not carry a fake transfer id
      // either, or switching modes teaches users that refs are invented.
      transactionRef: undefined,
      paymentDate: new Date().toISOString().split('T')[0],
      recordedByEmployeeId: currentUser?.id || '',
      notes: 'سند قبض سريع عبر الشريط العلوي',
      status: 'successful',
    };
    storage.savePayment(payment);
    setQuickPaymentOpen(false);
    refreshState();
  };

  const handleQuickInvoiceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetCustId = quickInvCustomerId || customers[0]?.id;
    if (!targetCustId) return;

    const total = parseFloat(quickInvAmount) || 0;
    const appliedTaxRate = isTaxEnabled ? taxRate : 0;
    const subtotal = appliedTaxRate > 0
      ? Math.round((total / (1 + appliedTaxRate / 100)) * 100) / 100
      : total;
    const taxAmount = Math.round((total - subtotal) * 100) / 100;

    const prefix = currentProvider?.invoiceSettings?.prefix || 'INV-EG';
    const invoice: Invoice = {
      id: 'inv_' + Date.now(),
      invoiceNumber: `${prefix}-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      providerId: currentProvider?.id || 'prov_egypt_1',
      businessId: currentBusiness?.id || 'biz_hall_1',
      branchId: branches[0]?.id || 'br_hall_tagamoa',
      customerId: targetCustId,
      issueDate: new Date().toISOString().split('T')[0],
      dueDate: new Date().toISOString().split('T')[0],
      subtotal,
      taxRateApplied: appliedTaxRate,
      taxAmount,
      discountAmount: 0,
      totalAmount: total,
      paidAmount: 0,
      currency: currency,
      status: 'issued',
      items: [
        {
          id: 'item_' + Date.now(),
          description: quickInvDesc,
          type: 'service',
          quantity: 1,
          unitPrice: total,
          total,
        },
      ],
      createdAt: new Date().toISOString(),
    };
    storage.saveInvoice(invoice);
    setQuickInvoiceOpen(false);
    refreshState();
  };

  const isWeddingHall = currentBusiness?.type === 'wedding_hall';
  const isDresses = currentBusiness?.type === 'dresses' || currentBusiness?.type === 'wedding_dresses';
  const isSuits = currentBusiness?.type === 'suits' || currentBusiness?.type === 'groom_suits';
  const isDJ = currentBusiness?.type === 'dj';
  const isCars = currentBusiness?.type === 'cars' || currentBusiness?.type === 'wedding_cars';
  const isMakeup = currentBusiness?.type === 'makeup';
  const isBarber = currentBusiness?.type === 'barber';
  const isFlowers = currentBusiness?.type === 'flowers';
  const isAccessories = currentBusiness?.type === 'accessories';

  // If business changes to non-hall, non-dresses, non-suits, non-dj, non-cars, non-makeup, non-barber, or non-flowers business, reset to dashboard if currently on a module-specific view
  React.useEffect(() => {
    const hallSpecificViews = [
      'halls',
      'hall_packages',
      'hall_services',
      'hall_menus',
      'hall_cakes',
      'hall_decoration',
      'hall_entertainment',
      'hall_availability',
      'hall_leads',
      'hall_quotations',
      'hall_contracts',
      'hall_vendors',
      'hall_inventory',
      'hall_operations',
      'hall_settlements',
      'hall_analytics',
      'hall_ai_insights',
    ];
    const dressSpecificViews = [
      'dresses_list',
      'dress_collections',
      'dress_fittings',
      'dress_alterations',
      'dress_availability',
      'dress_returns',
      'dress_reports',
      'dress_measurements',
      'dress_smart_fittings',
      'dress_alterations_v2',
      'dress_accessories',
      'dress_maintenance',
      'dress_lookbook',
      'dress_client_gallery',
      'dress_settlements',
      'dress_atelier_analytics',
      'dress_ai_atelier',
    ];
    const suitSpecificViews = [
      'suits_list',
      'suit_garments',
      'suit_collections',
      'suit_tailoring',
      'suit_fittings',
      'suit_alterations',
      'suit_handover',
      'suit_cleaning',
      'suit_bundles',
      'suit_availability',
      'suit_returns',
      'suit_v2_analytics',
      'suit_ai_stylist',
      'suit_reports',
    ];
    const djSpecificViews = [
      'dj_list',
      'dj_crew',
      'dj_leads',
      'dj_events',
      'dj_packages',
      'dj_equipment',
      'dj_maintenance',
      'dj_songs',
      'dj_expenses',
      'dj_analytics',
      'dj_ai_insights',
      'dj_availability',
      'dj_reports',
    ];
    const carSpecificViews = [
      'cars_fleet',
      'cars_drivers',
      'cars_trips',
      'cars_maintenance',
      'cars_expenses',
      'cars_packages',
      'cars_addons',
      'cars_availability',
      'cars_reports',
    ];
    const makeupSpecificViews = [
      'makeup_artists',
      'makeup_services',
      'makeup_addons',
      'makeup_availability',
      'makeup_portfolio',
      'makeup_supplies',
      'makeup_reports',
    ];
    const barberSpecificViews = [
      'barber_list',
      'barber_services',
      'barber_addons',
      'barber_availability',
      'barber_supplies',
      'barber_reports',
    ];
    const flowerSpecificViews = [
      'flower_catalog',
      'flower_arrangements',
      'flower_services',
      'flower_orders',
      'flower_availability',
      'flower_suppliers',
      'flower_reports',
    ];
    const accessorySpecificViews = [
      'accessory_products',
      'accessory_sets',
      'accessory_services',
      'accessory_inventory',
      'accessory_orders',
      'accessory_returns',
      'accessory_availability',
      'accessory_custom_orders',
      'accessory_reports',
    ];
    if (!isWeddingHall && hallSpecificViews.includes(currentView)) {
      setCurrentView('dashboard');
    }
    if (!isDresses && dressSpecificViews.includes(currentView)) {
      setCurrentView('dashboard');
    }
    if (!isSuits && suitSpecificViews.includes(currentView)) {
      setCurrentView('dashboard');
    }
    if (!isDJ && djSpecificViews.includes(currentView)) {
      setCurrentView('dashboard');
    }
    if (!isCars && carSpecificViews.includes(currentView)) {
      setCurrentView('dashboard');
    }
    if (!isMakeup && makeupSpecificViews.includes(currentView)) {
      setCurrentView('dashboard');
    }
    if (!isBarber && barberSpecificViews.includes(currentView)) {
      setCurrentView('dashboard');
    }
    if (!isFlowers && flowerSpecificViews.includes(currentView)) {
      setCurrentView('dashboard');
    }
    if (!isAccessories && accessorySpecificViews.includes(currentView)) {
      setCurrentView('dashboard');
    }
  }, [currentBusiness?.id, currentBusiness?.type, isWeddingHall, isDresses, isSuits, isDJ, isCars, isMakeup, isBarber, isFlowers, isAccessories, currentView]);

  const renderCurrentView = () => {
    const requiredPermission = VIEW_REQUIRED_PERMISSIONS[currentView];
    if (requiredPermission && !hasPermission(requiredPermission)) {
      return (
        <div className="bg-white rounded-[16px] p-8 border border-rose-200 text-center space-y-4 max-w-lg mx-auto mt-12 shadow-sm">
          <div className="w-14 h-14 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#1E293B]">غير مصرح بالوصول (Access Denied)</h3>
            <p className="text-xs text-[#64748B] mt-2 leading-relaxed">
              دورك الحالي (<span className="font-bold text-[#582F8E]">{t(`role.${currentUser?.role || 'staff'}`)}</span>) لا يملك صلاحية (<span className="font-mono text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded text-[11px]">{requiredPermission}</span>) المطلوبة لعرض هذه الشاشة وفقاً لقواعد صلاحيات النظام (RBAC).
            </p>
          </div>
          <Button variant="primary" onClick={() => setCurrentView('dashboard')}>
            العودة للوحة المؤشرات
          </Button>
        </div>
      );
    }

    switch (currentView) {
      case 'dashboard':
        return isWeddingHall ? (
          <HallDashboardView onNavigate={(v) => setCurrentView(v)} />
        ) : isDresses ? (
          <DressDashboardView onNavigate={(v) => setCurrentView(v)} />
        ) : isSuits ? (
          <SuitDashboardView onNavigate={(v) => setCurrentView(v)} />
        ) : isDJ ? (
          <DJDashboardView onNavigate={(v) => setCurrentView(v)} />
        ) : isCars ? (
          <CarsDashboardView onNavigate={(v) => setCurrentView(v)} />
        ) : isMakeup ? (
          <MakeupDashboardView onNavigate={(v) => setCurrentView(v)} />
        ) : isBarber ? (
          <BarberDashboardView onNavigate={(v) => setCurrentView(v)} />
        ) : isFlowers ? (
          <FlowersDashboardView onNavigate={(v) => setCurrentView(v)} />
        ) : isAccessories ? (
          <AccessoriesDashboardView onNavigate={(v) => setCurrentView(v)} />
        ) : (
          <DashboardView
            onNavigate={(v) => setCurrentView(v)}
            onOpenQuickBooking={() => {
              setCurrentView('bookings');
              setQuickBookingOpen(true);
            }}
          />
        );
      case 'halls':
        return (
          <HallsListView
            onNavigateToAvailability={(hallId) => setCurrentView('hall_availability')}
          />
        );
      case 'hall_packages':
        return <HallPackagesView />;
      case 'hall_services':
        return <HallServicesView />;
      case 'hall_menus':
        return <HallMenusView />;
      case 'hall_cakes':
        return <HallCakesView />;
      case 'hall_decoration':
        return <HallDecorationView />;
      case 'hall_entertainment':
        return <HallEntertainmentView />;
      case 'hall_availability':
        return <HallAvailabilityView />;
      case 'hall_leads':
        return <HallLeadsView onNavigateToQuotations={(leadId) => setCurrentView('hall_quotations')} />;
      case 'hall_quotations':
        return <HallQuotationsView onNavigateToContracts={(quotationId) => setCurrentView('hall_contracts')} />;
      case 'hall_contracts':
        return <HallContractsView />;
      case 'hall_vendors':
        return <HallVendorsView />;
      case 'hall_inventory':
        return <HallInventoryView />;
      case 'hall_operations':
        return <HallOperationsView />;
      case 'hall_settlements':
        return <HallSettlementView />;
      case 'hall_analytics':
        return <HallAnalyticsView />;
      case 'hall_ai_insights':
        return <HallAIInsightsView />;
      case 'dresses_list':
        return <DressesListView />;
      case 'dress_collections':
        return <DressCollectionsView />;
      case 'dress_fittings':
        return <DressFittingsView />;
      case 'dress_alterations':
        return <DressAlterationsView />;
      case 'dress_availability':
        return <DressAvailabilityView />;
      case 'dress_returns':
        return <DressReturnsView />;
      case 'dress_reports':
        return <DressReportsView />;
      case 'dress_measurements':
        return <DressMeasurementsView />;
      case 'dress_smart_fittings':
        return <DressSmartFittingsView />;
      case 'dress_alterations_v2':
        return <DressAlterationsV2View />;
      case 'dress_accessories':
        return <DressAccessoriesView />;
      case 'dress_maintenance':
        return <DressMaintenanceView />;
      case 'dress_lookbook':
        return <DressLookbookView />;
      case 'dress_client_gallery':
        return <PrivateClientGalleryView />;
      case 'dress_settlements':
        return <DressSettlementsView />;
      case 'dress_atelier_analytics':
        return <DressAtelierAnalyticsView />;
      case 'dress_ai_atelier':
        return <DressAIAtelierView />;
      case 'suits_list':
        return <SuitsListView />;
      case 'suit_garments':
        return <SuitV2GarmentsView />;
      case 'suit_collections':
        return <SuitCollectionsView />;
      case 'suit_tailoring':
        return <SuitV2TailoringView />;
      case 'suit_fittings':
        return <SuitFittingsView />;
      case 'suit_alterations':
        return <SuitAlterationsView />;
      case 'suit_handover':
        return <SuitV2HandoverView />;
      case 'suit_cleaning':
        return <SuitV2CleaningView />;
      case 'suit_bundles':
        return <SuitV2BundlesView />;
      case 'suit_availability':
        return <SuitAvailabilityView />;
      case 'suit_returns':
        return <SuitReturnsView />;
      case 'suit_v2_analytics':
        return <SuitV2AnalyticsView />;
      case 'suit_ai_stylist':
        return <SuitV2AIStylistView />;
      case 'suit_reports':
        return <SuitReportsView />;
      case 'dj_list':
        return <DJListView />;
      case 'dj_crew':
        return <DJCrewView />;
      case 'dj_leads':
        return <DJLeadsView />;
      case 'dj_events':
        return <DJEventsView />;
      case 'dj_packages':
        return <DJPackagesView />;
      case 'dj_equipment':
        return <DJEquipmentView />;
      case 'dj_maintenance':
        return <DJMaintenanceView />;
      case 'dj_songs':
        return <DJSongsView />;
      case 'dj_expenses':
        return <DJExpensesView />;
      case 'dj_analytics':
        return <DJAnalyticsView />;
      case 'dj_ai_insights':
        return <DJAIInsightsView />;
      case 'dj_availability':
        return <DJAvailabilityView />;
      case 'dj_reports':
        return <DJReportsView />;
      case 'cars_dashboard':
        return <CarsDashboardView onNavigate={(v) => setCurrentView(v)} />;
      case 'cars_fleet':
        return <CarsVehiclesView />;
      case 'cars_drivers':
        return <CarsDriversView />;
      case 'cars_trips':
        return <CarsTripsView />;
      case 'cars_maintenance':
        return <CarsMaintenanceView />;
      case 'cars_expenses':
        return <CarsExpensesView />;
      case 'cars_packages':
        return <CarsPackagesView />;
      case 'cars_addons':
        return <CarsAddonsView />;
      case 'cars_availability':
        return <CarsAvailabilityView />;
      case 'cars_reports':
        return <CarsReportsView />;
      case 'makeup_dashboard':
        return <MakeupDashboardView onNavigate={(v) => setCurrentView(v)} />;
      case 'makeup_artists':
        return <MakeupArtistsView />;
      case 'makeup_services':
        return <MakeupServicesView />;
      case 'makeup_addons':
        return <MakeupAddonsView />;
      case 'makeup_availability':
        return <MakeupAvailabilityView />;
      case 'makeup_portfolio':
        return <MakeupPortfolioView />;
      case 'makeup_supplies':
        return <MakeupSuppliesView />;
      case 'makeup_reports':
        return <MakeupReportsView />;
      case 'makeup_bridal_party':
        return <MakeupV2BridalPartyView />;
      case 'makeup_trials':
        return <MakeupV2TrialsView />;
      case 'makeup_profiles':
        return <MakeupV2ProfilesView />;
      case 'makeup_kits':
        return <MakeupV2KitsView />;
      case 'makeup_dispatch':
        return <MakeupV2MobileOpsView />;
      case 'makeup_v2_analytics':
        return <MakeupV2AnalyticsView />;
      case 'makeup_ai_advisor':
        return <MakeupV2AIAdvisorView />;
      case 'barber_dashboard':
        return <BarberDashboardView onNavigate={(v) => setCurrentView(v)} />;
      case 'barber_list':
        return <BarbersListView />;
      case 'barber_services':
        return <BarberServicesView />;
      case 'barber_addons':
        return <BarberAddonsView />;
      case 'barber_availability':
        return <BarberAvailabilityView />;
      case 'barber_supplies':
        return <BarberSuppliesView />;
      case 'barber_reports':
        return <BarberReportsView />;
      case 'barber_squad':
        return <BarberV2SquadView />;
      case 'barber_workflow':
        return <BarberV2WorkflowView />;
      case 'barber_chairs':
        return <BarberV2ChairsView />;
      case 'barber_recipes':
        return <BarberV2InventoryView />;
      case 'barber_mobile':
        return <BarberV2MobileView />;
      case 'barber_v2_analytics':
        return <BarberV2AnalyticsView />;
      case 'barber_ai_advisor':
        return <BarberV2AIAdvisorView />;
      case 'barber_radar':
        return <BarberV2RadarView />;
      case 'flower_dashboard':
        return <FlowersDashboardView onNavigate={(v) => setCurrentView(v)} />;
      case 'flower_catalog':
        return <FlowerCatalogView />;
      case 'flower_arrangements':
        return <FlowerArrangementsView />;
      case 'flower_services':
        return <FlowerServicesPackagesView />;
      case 'flower_orders':
        return <FlowerOrdersView />;
      case 'flower_availability':
        return <FlowerAvailabilityView />;
      case 'flower_suppliers':
        return <FlowerSuppliersView />;
      case 'flower_reports':
        return <FlowerReportsView />;
      case 'flower_designs':
        return <FlowerV2DesignsView />;
      case 'flower_briefs':
        return <FlowerV2BriefsView />;
      case 'flower_production':
        return <FlowerV2ProductionView />;
      case 'flower_inventory_v2':
        return <FlowerV2InventoryView />;
      case 'flower_procurement':
        return <FlowerV2ProcurementView />;
      case 'flower_dispatch':
        return <FlowerV2DispatchView />;
      case 'flower_timeline':
        return <FlowerV2TimelineView />;
      case 'flower_analytics':
        return <FlowerV2AnalyticsView />;
      case 'flower_ai_advisor':
        return <FlowerV2AIAdvisorView onNavigate={(v) => setCurrentView(v)} />;
      case 'accessory_dashboard':
        return <AccessoriesDashboardView onNavigate={(v) => setCurrentView(v)} />;
      case 'accessory_products':
        return <AccessoriesProductsView />;
      case 'accessory_sets':
        return <AccessoriesSetsView />;
      case 'accessory_services':
        return <AccessoriesServicesView />;
      case 'accessory_inventory':
        return <AccessoriesInventoryView />;
      case 'accessory_orders':
        return <AccessoriesOrdersView />;
      case 'accessory_returns':
        return <AccessoriesReturnsView />;
      case 'accessory_availability':
        return <AccessoriesAvailabilityView />;
      case 'accessory_custom_orders':
        return <AccessoriesCustomOrdersView />;
      case 'accessory_purchasing':
        return <AccessoriesPurchasingView />;
      case 'accessory_ai_insights':
        return <AccessoriesAIBusinessInsightsView onNavigate={(v) => setCurrentView(v)} />;
      case 'accessory_reports':
        return <AccessoriesReportsView />;
      case 'customers':
        return (
          <CustomersView
            onNavigateToMessages={() => setCurrentView('messages')}
            onNavigateToBooking={() => {
              setCurrentView('bookings');
              setQuickBookingOpen(true);
            }}
          />
        );
      case 'bookings':
        return (
          <BookingsView
            initialOpenModal={quickBookingOpen}
            onModalClose={() => setQuickBookingOpen(false)}
            onOpenQuickPayment={() => setQuickPaymentOpen(true)}
            onOpenQuickInvoice={() => setQuickInvoiceOpen(true)}
          />
        );
      case 'calendar':
        return isWeddingHall ? (
          <HallAvailabilityView />
        ) : isDresses ? (
          <DressAvailabilityView />
        ) : isSuits ? (
          <SuitAvailabilityView />
        ) : isDJ ? (
          <DJAvailabilityView />
        ) : isCars ? (
          <CarsAvailabilityView />
        ) : isMakeup ? (
          <MakeupAvailabilityView />
        ) : isBarber ? (
          <BarberAvailabilityView />
        ) : isFlowers ? (
          <FlowerAvailabilityView />
        ) : isAccessories ? (
          <AccessoriesAvailabilityView />
        ) : (
          <CalendarView
            onOpenQuickBooking={() => {
              setCurrentView('bookings');
              setQuickBookingOpen(true);
            }}
          />
        );
      case 'services':
        return <CatalogView />;
      case 'employees':
        return <EmployeesView />;
      case 'invoices':
        return <InvoicesView />;
      case 'payments':
        return <PaymentsView />;
      case 'messages':
        return <MessagesView />;
      case 'notifications':
        return <NotificationsView onNavigate={(v) => setCurrentView(v)} />;
      case 'reports':
        return isWeddingHall ? (
          <HallReportsView />
        ) : isDresses ? (
          <DressReportsView />
        ) : isSuits ? (
          <SuitReportsView />
        ) : isDJ ? (
          <DJReportsView />
        ) : isCars ? (
          <CarsReportsView />
        ) : isAccessories ? (
          <AccessoriesReportsView />
        ) : (
          <ReportsView />
        );
      case 'settings':
        return <SettingsView />;
      case 'subscriptions':
        return hasPermission('manage_subscriptions') ? (
          <AdminSubscriptionsView />
        ) : (
          <BusinessSubscriptionView />
        );
      default:
        return isWeddingHall ? (
          <HallDashboardView onNavigate={(v) => setCurrentView(v)} />
        ) : isDresses ? (
          <DressDashboardView onNavigate={(v) => setCurrentView(v)} />
        ) : isSuits ? (
          <SuitDashboardView onNavigate={(v) => setCurrentView(v)} />
        ) : isDJ ? (
          <DJDashboardView onNavigate={(v) => setCurrentView(v)} />
        ) : isCars ? (
          <CarsDashboardView onNavigate={(v) => setCurrentView(v)} />
        ) : isMakeup ? (
          <MakeupDashboardView onNavigate={(v) => setCurrentView(v)} />
        ) : isBarber ? (
          <BarberDashboardView onNavigate={(v) => setCurrentView(v)} />
        ) : isFlowers ? (
          <FlowersDashboardView onNavigate={(v) => setCurrentView(v)} />
        ) : isAccessories ? (
          <AccessoriesDashboardView onNavigate={(v) => setCurrentView(v)} />
        ) : (
          <DashboardView
            onNavigate={(v) => setCurrentView(v)}
            onOpenQuickBooking={() => setCurrentView('bookings')}
          />
        );
    }
  };

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      {/* Sidebar */}
      <Sidebar currentView={currentView} onNavigate={(v) => setCurrentView(v)} />

      {/* Main Workspace Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar
          onNavigate={(v) => setCurrentView(v)}
          onOpenQuickBooking={() => {
            setCurrentView('bookings');
            setQuickBookingOpen(true);
          }}
          onOpenQuickCustomer={() => setQuickCustomerOpen(true)}
          onOpenQuickInvoice={() => setQuickInvoiceOpen(true)}
          onOpenQuickPayment={() => setQuickPaymentOpen(true)}
          onOpenCommandCenter={onOpenCommandCenter}
        />

        <main className="flex-1 p-6 overflow-y-auto">
          <div className="max-w-7xl mx-auto">
            {isSubscriptionExpired && currentView !== 'subscriptions' && (
              <div className="mb-5 p-4 rounded-2xl bg-amber-50 border border-amber-300 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-900 shadow-xs">
                <div className="flex items-center gap-2.5">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                  <div>
                    <span className="font-extrabold block">
                      انتهت الفترة التجريبية لنشاط «{currentBusiness?.name}»
                    </span>
                    <span className="text-[11px] text-amber-800">
                      كافة بياناتك، والحجوزات، والفواتير، وقاعدة العملاء محفوظة بأمان تام في المنظومة دون حذف.
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setCurrentView('subscriptions')}
                  className="px-4 py-2 bg-[#582F8E] text-white rounded-xl font-bold text-xs hover:bg-[#7C43C7] transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
                >
                  اختر باقة للاستمرار
                </button>
              </div>
            )}
            {renderCurrentView()}
          </div>
        </main>

        {/* Site footer — the legal pages are reachable from the workspace too. */}
        <footer className="shrink-0 border-t border-[#E2E8F0] bg-white px-6 py-2.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#64748B]">
          <span>Your Day Partner — منظومة إدارة خدمات الأعراس</span>
          <LegalLinks />
        </footer>
      </div>

      {/* Quick Customer Modal */}
      <Modal
        isOpen={quickCustomerOpen}
        onClose={() => setQuickCustomerOpen(false)}
        title="إضافة عريس / عميل سريع"
        subtitle="تسجيل بيانات العميل وحفل الزفاف في قاعدة البيانات الموحدة"
      >
        <form onSubmit={handleQuickCustomerSubmit} className="space-y-3.5">
          <Input
            label="اسم العميل *"
            required
            value={quickCustName}
            onChange={(e) => setQuickCustName(e.target.value)}
            placeholder="مثال: يوسف شريف الدسوقي"
          />
          <Input
            label="رقم الهاتف المحمول *"
            required
            value={quickCustPhone}
            onChange={(e) => setQuickCustPhone(e.target.value)}
            placeholder="+20 100 000 0000"
            dir="ltr"
          />
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#E2E8F0]">
            <Input
              label="اسم العريس"
              value={quickGroomName}
              onChange={(e) => setQuickGroomName(e.target.value)}
            />
            <Input
              label="اسم العروس"
              value={quickBrideName}
              onChange={(e) => setQuickBrideName(e.target.value)}
            />
          </div>
          <Input
            label="تاريخ الزفاف"
            type="date"
            value={quickWedDate}
            onChange={(e) => setQuickWedDate(e.target.value)}
          />
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setQuickCustomerOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" variant="primary">
              حفظ العميل
            </Button>
          </div>
        </form>
      </Modal>

      {/* Quick Invoice Modal */}
      <Modal
        isOpen={quickInvoiceOpen}
        onClose={() => setQuickInvoiceOpen(false)}
        title="إصدار فاتورة سريعة"
        subtitle={`إصدار فاتورة ضريبية لـ ${currentBusiness?.name}`}
      >
        <form onSubmit={handleQuickInvoiceSubmit} className="space-y-3.5">
          {quickActionError && (
            <div
              role="alert"
              className="p-2.5 bg-red-50 border border-red-200 rounded-[10px] text-[11px] font-semibold text-red-800"
            >
              {quickActionError}
            </div>
          )}
          <Select
            label="العميل *"
            value={quickInvCustomerId}
            onChange={(e) => setQuickInvCustomerId(e.target.value)}
            options={customers.map((c) => ({ value: c.id, label: c.name }))}
          />
          <Input
            label="بيان الفاتورة"
            value={quickInvDesc}
            onChange={(e) => setQuickInvDesc(e.target.value)}
          />
          <Input
            label={`المبلغ شامل الضريبة (${currency}) *`}
            type="number"
            required
            value={quickInvAmount}
            onChange={(e) => setQuickInvAmount(e.target.value)}
          />
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setQuickInvoiceOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" variant="primary" disabled={isQuickSaving}>
              {isQuickSaving ? 'جارٍ الإصدار...' : 'إصدار الفاتورة'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Quick Payment Modal */}
      <Modal
        isOpen={quickPaymentOpen}
        onClose={() => setQuickPaymentOpen(false)}
        title="تسجيل سند قبض سريع"
        subtitle={`تسجيل دفعة واردة لصالح ${currentBusiness?.name}`}
      >
        <form onSubmit={handleQuickPaymentSubmit} className="space-y-3.5">
          {quickActionError && (
            <div
              role="alert"
              className="p-2.5 bg-red-50 border border-red-200 rounded-[10px] text-[11px] font-semibold text-red-800"
            >
              {quickActionError}
            </div>
          )}
          <Select
            label="العميل المستلم منه *"
            value={quickPayCustomerId}
            onChange={(e) => setQuickPayCustomerId(e.target.value)}
            options={customers.map((c) => ({ value: c.id, label: c.name }))}
          />
          {/* Core scopes every manual payment to a booking. */}
          <Select
            label="الحجز المرتبط *"
            value={quickPayBookingId}
            onChange={(e) => setQuickPayBookingId(e.target.value)}
            options={[
              { value: '', label: '— اختر الحجز —' },
              ...quickPayBookings.map((b) => ({
                value: b.id,
                label: `${b.bookingNumber} — ${b.eventDate}`,
              })),
            ]}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label={`المبلغ المقبوض (${currency}) *`}
              type="number"
              required
              value={quickPayAmount}
              onChange={(e) => setQuickPayAmount(e.target.value)}
            />
            <Select
              label="طريقة الدفع *"
              value={quickPayMethod}
              onChange={(e) => {
                const val = e.target.value as PaymentMethod;
                setQuickPayMethod(val);
                if (val === 'electronic_wallet') setQuickPayProviderName('إنستاباي InstaPay');
                else if (val === 'card') setQuickPayProviderName('بطاقة بنكية / ميزة');
                else if (val === 'bank_transfer') setQuickPayProviderName('تحويل بنكي CIB');
                else setQuickPayProviderName('');
              }}
              options={[
                { value: 'electronic_wallet', label: 'محفظة إلكترونية / إنستاباي' },
                { value: 'card', label: 'بطاقة بنكية (Visa/Mastercard/Meeza)' },
                { value: 'bank_transfer', label: 'تحويل بنكي' },
                { value: 'cash', label: 'نقداً' },
                { value: 'cheque', label: 'شيك بنكي' },
              ]}
            />
          </div>
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setQuickPaymentOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" variant="primary">
              تسجيل السند
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
