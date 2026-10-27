import React from 'react';
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  Calendar,
  Sparkles,
  UserCheck,
  Receipt,
  CreditCard,
  MessageSquare,
  Bell,
  BarChart3,
  Settings,
  Heart,
  Crown,
  Layers,
  Building2,
  Package,
  Utensils,
  Cake,
  Flower2,
  Music,
  Shirt,
  Scissors,
  RotateCcw,
  Clock,
  Briefcase,
  Disc,
  Speaker,
  Car,
  Shield,
  ShieldCheck,
  Truck,
  Gem,
  FileText,
  FileCheck,
  UtensilsCrossed,
  Ruler,
  Lock,
  Camera,
  Navigation,
  Wrench,
  Fuel,
  Radio,
  UserPlus,
  Activity,
  Tag,
  QrCode,
  HeartHandshake,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { BUSINESS_MODULES } from '../../data/modulesMeta';
import { BusinessType, PermissionAction } from '../../types';

interface SidebarProps {
  currentView: string;
  onNavigate: (view: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentView, onNavigate }) => {
  const { currentBusiness, hasPermission } = useAuth();
  const { t, lang } = useLanguage();

  const isWeddingHall = currentBusiness?.type === 'wedding_hall';
  const isDresses = currentBusiness?.type === 'dresses' || currentBusiness?.type === 'wedding_dresses';
  const isSuits = currentBusiness?.type === 'suits' || currentBusiness?.type === 'groom_suits';
  const isDJ = currentBusiness?.type === 'dj';
  const isCars = currentBusiness?.type === 'cars' || currentBusiness?.type === 'wedding_cars';
  const isMakeup = currentBusiness?.type === 'makeup';
  const isBarber = currentBusiness?.type === 'barber';
  const isFlowers = currentBusiness?.type === 'flowers';
  const isAccessories = currentBusiness?.type === 'accessories';

  // Navigation Items for Wedding Hall specialized business (V1 + V2 End-to-End Venue ERP)
  const hallNavItems: {
    id: string;
    label: string;
    icon: React.ElementType;
    permission?: PermissionAction;
    section?: 'main' | 'hall_sales' | 'hall_ops' | 'hall_vendors' | 'hall_fnb' | 'hall_finance' | 'hall_reports' | 'core';
  }[] = [
    { id: 'dashboard', label: 'لوحة مؤشرات القاعات', icon: LayoutDashboard, permission: 'view_dashboard', section: 'main' },

    // 1. المبيعات والعملاء (Sales & CRM)
    { id: 'hall_leads', label: 'العملاء المحتملون والجولات', icon: Users, permission: 'hall.view', section: 'hall_sales' },
    { id: 'hall_quotations', label: 'عروض الأسعار والبروبوزال', icon: FileText, permission: 'hall.view', section: 'hall_sales' },
    { id: 'hall_contracts', label: 'عقود القاعات والتوقيع', icon: FileCheck, permission: 'hall.manage_bookings', section: 'hall_sales' },
    { id: 'bookings', label: 'الحجوزات والتعاقدات', icon: CalendarDays, permission: 'view_bookings', section: 'hall_sales' },
    { id: 'customers', label: 'العرسان والعملاء', icon: Users, permission: 'view_customers', section: 'hall_sales' },

    // 2. التشغيل والعمليات (Event Operations)
    { id: 'hall_availability', label: 'تقويم القاعات والتوفر', icon: Calendar, permission: 'hall.manage_availability', section: 'hall_ops' },
    { id: 'hall_operations', label: 'تشغيل الحفل والورديات والـ BEO', icon: Layers, permission: 'hall.manage_bookings', section: 'hall_ops' },
    { id: 'halls', label: 'إدارة القاعات والأماكن', icon: Building2, permission: 'hall.view', section: 'hall_ops' },
    { id: 'hall_packages', label: 'باقات الزفاف الملكية', icon: Package, permission: 'hall.manage_packages', section: 'hall_ops' },
    { id: 'hall_services', label: 'تجهيزات وخدمات القاعة', icon: Sparkles, permission: 'hall.manage_services', section: 'hall_ops' },

    // 3. إدارة الموردين (Vendor Management)
    { id: 'hall_vendors', label: 'دليل الموردين والتصاريح', icon: Truck, permission: 'hall.view', section: 'hall_vendors' },

    // 4. المأكولات والمخزون (F&B & Inventory)
    { id: 'hall_menus', label: 'قوائم الطعام والبوفيه', icon: Utensils, permission: 'hall.manage_services', section: 'hall_fnb' },
    { id: 'hall_cakes', label: 'تورتات الزفاف', icon: Cake, permission: 'hall.manage_services', section: 'hall_fnb' },
    { id: 'hall_inventory', label: 'المخزون ووصفات المطبخ (BOM)', icon: UtensilsCrossed, permission: 'hall.manage_services', section: 'hall_fnb' },

    // 5. المالية والتسوية (Finance & Settlement)
    { id: 'invoices', label: 'الفواتير الضريبية', icon: Receipt, permission: 'view_invoices', section: 'hall_finance' },
    { id: 'payments', label: 'سندات القبض والدفعات', icon: CreditCard, permission: 'view_payments', section: 'hall_finance' },
    { id: 'hall_settlements', label: 'فحص الحفل وتسوية التأمين', icon: ShieldCheck, permission: 'hall.manage_pricing', section: 'hall_finance' },

    // 6. التقارير والذكاء (Reports & AI Insights)
    { id: 'hall_analytics', label: 'لوحة التحليلات والإيرادات', icon: BarChart3, permission: 'hall.view_reports', section: 'hall_reports' },
    { id: 'hall_ai_insights', label: 'الرؤى الذكية والتوصيات (AI)', icon: Sparkles, permission: 'hall.view_reports', section: 'hall_reports' },

    // Core Shared Section
    { id: 'employees', label: 'طاقم العمل والمنسقين', icon: UserCheck, permission: 'view_employees', section: 'core' },
    { id: 'messages', label: 'المحادثات', icon: MessageSquare, permission: 'send_messages', section: 'core' },
    { id: 'notifications', label: 'الإشعارات', icon: Bell, section: 'core' },
    { id: 'subscriptions', label: 'اشتراكات المنظومة (SaaS)', icon: ShieldCheck, permission: 'view_subscriptions', section: 'core' },
    { id: 'settings', label: 'إعدادات المنظومة', icon: Settings, permission: 'manage_settings', section: 'core' },
  ];

  // Navigation Items for Wedding Dresses specialized business (V2 Bridal Atelier ERP)
  const dressNavItems: {
    id: string;
    label: string;
    icon: React.ElementType;
    permission?: PermissionAction;
    section?: 'main' | 'dress_sales' | 'dress_fittings' | 'dress_alterations' | 'dress_accessories' | 'dress_ops' | 'dress_reports' | 'core';
  }[] = [
    { id: 'dashboard', label: 'لوحة مؤشرات الأتيليه', icon: LayoutDashboard, permission: 'view_dashboard', section: 'main' },

    // 1. المبيعات والعملاء (Sales & Clients)
    { id: 'dresses_list', label: 'كتالوج واختيار الفساتين', icon: Shirt, permission: 'dress.view', section: 'dress_sales' },
    { id: 'dress_lookbook', label: 'لوكبروك الكوتور وتنسيقات الأزياء', icon: Sparkles, permission: 'dress.view', section: 'dress_sales' },
    { id: 'bookings', label: 'الحجوزات والتعاقدات', icon: CalendarDays, permission: 'view_bookings', section: 'dress_sales' },
    { id: 'customers', label: 'العرائس والعملاء', icon: Users, permission: 'view_customers', section: 'dress_sales' },
    { id: 'dress_client_gallery', label: 'معرض العروس الخاص (محمي)', icon: Camera, permission: 'dress.view', section: 'dress_sales' },

    // 2. المقاسات والبروفات (Fittings & Measurements)
    { id: 'dress_measurements', label: 'ملفات القياسات الرقمية', icon: Ruler, permission: 'dress.view', section: 'dress_fittings' },
    { id: 'dress_smart_fittings', label: 'جدول البروفات الذكي', icon: Clock, permission: 'dress.manage_fittings', section: 'dress_fittings' },

    // 3. التعديلات والخياطة (Alterations & Tailoring)
    { id: 'dress_alterations_v2', label: 'أوامر تشغيل الخياطة والتعديل', icon: Scissors, permission: 'dress.manage_alterations', section: 'dress_alterations' },

    // 4. الإكسسوارات والملحقات (Accessories & Add-ons)
    { id: 'dress_accessories', label: 'كتالوج ومخزون الإكسسوارات', icon: Layers, permission: 'dress.view', section: 'dress_accessories' },

    // 5. التشغيل والإرجاع والتأمين (Operations, Returns & Settlements)
    { id: 'dress_maintenance', label: 'دورة حياة الفستان والصيانة', icon: RotateCcw, permission: 'dress.manage_inventory', section: 'dress_ops' },
    { id: 'dress_settlements', label: 'تسوية التأمين وفحص الاسترجاع', icon: ShieldCheck, permission: 'dress.manage_returns', section: 'dress_ops' },

    // 6. التقارير والذكاء الاصطناعي (Analytics & AI Insights)
    { id: 'dress_atelier_analytics', label: 'لوحة تحليلات الأتيليه', icon: BarChart3, permission: 'dress.view_reports', section: 'dress_reports' },
    { id: 'dress_ai_atelier', label: 'المساعد الذكي للأتيليه (AI)', icon: Sparkles, permission: 'dress.view_reports', section: 'dress_reports' },

    // Core Shared Section
    { id: 'invoices', label: 'الفواتير الضريبية', icon: Receipt, permission: 'view_invoices', section: 'core' },
    { id: 'payments', label: 'سندات القبض والدفعات', icon: CreditCard, permission: 'view_payments', section: 'core' },
    { id: 'employees', label: 'طاقم العمل والمنسقين', icon: UserCheck, permission: 'view_employees', section: 'core' },
    { id: 'messages', label: 'المحادثات', icon: MessageSquare, permission: 'send_messages', section: 'core' },
    { id: 'notifications', label: 'الإشعارات', icon: Bell, section: 'core' },
    { id: 'subscriptions', label: 'اشتراكات المنظومة (SaaS)', icon: ShieldCheck, permission: 'view_subscriptions', section: 'core' },
    { id: 'settings', label: 'إعدادات المنظومة', icon: Settings, permission: 'manage_settings', section: 'core' },
  ];

  // Navigation Items for Groom Suits specialized business
  const suitNavItems: {
    id: string;
    label: string;
    icon: React.ElementType;
    permission?: PermissionAction;
    section?: 'main' | 'suit' | 'core';
  }[] = [
    { id: 'dashboard', label: 'لوحة مؤشرات بدل العريس', icon: LayoutDashboard, permission: 'view_dashboard', section: 'main' },

    // Specialized Groom Suits Management Section
    { id: 'suits_list', label: 'كتالوج وموديلات البدلات', icon: Briefcase, permission: 'suit.view', section: 'suit' },
    { id: 'suit_garments', label: 'قطع ومخزون البدلات V2', icon: Tag, permission: 'suit.manage_garments', section: 'suit' },
    { id: 'suit_collections', label: 'المجموعات والمصممون', icon: Layers, permission: 'suit.view', section: 'suit' },
    { id: 'suit_tailoring', label: 'ورشة الترزي والمقاسات V2', icon: Ruler, permission: 'suit.manage_alterations', section: 'suit' },
    { id: 'suit_fittings', label: 'جدول مواعيد البروفات والقياس', icon: Clock, permission: 'suit.manage_fittings', section: 'suit' },
    { id: 'suit_alterations', label: 'أوامر الخياطة والتعديل', icon: Scissors, permission: 'suit.manage_alterations', section: 'suit' },
    { id: 'suit_handover', label: 'التسليم والاستلام الرقمي V2', icon: FileCheck, permission: 'suit.manage_handover', section: 'suit' },
    { id: 'suit_cleaning', label: 'المغاسل ودورة الحياة V2', icon: RotateCcw, permission: 'suit.manage_cleaning', section: 'suit' },
    { id: 'suit_bundles', label: 'باقات التاكسيدو والإكسسوارات V2', icon: Package, permission: 'suit.manage_pricing', section: 'suit' },
    { id: 'suit_availability', label: 'جدول التوفر والتقويم', icon: Calendar, permission: 'suit.manage_availability', section: 'suit' },
    { id: 'suit_returns', label: 'فحص واسترجاع البدلات', icon: RotateCcw, permission: 'suit.manage_returns', section: 'suit' },
    { id: 'suit_v2_analytics', label: 'التحليلات وهوامش الربح V2', icon: Activity, permission: 'suit.manage_analytics', section: 'suit' },
    { id: 'suit_ai_stylist', label: 'المستشار الذكي للأناقة V2', icon: Sparkles, permission: 'suit.manage_ai', section: 'suit' },
    { id: 'suit_reports', label: 'تقارير وإيرادات البدلات', icon: BarChart3, permission: 'suit.view_reports', section: 'suit' },

    // Core Shared Section
    { id: 'bookings', label: 'الحجوزات والتعاقدات', icon: CalendarDays, permission: 'view_bookings', section: 'core' },
    { id: 'customers', label: 'العرسان والعملاء', icon: Users, permission: 'view_customers', section: 'core' },
    { id: 'invoices', label: 'الفواتير الضريبية', icon: Receipt, permission: 'view_invoices', section: 'core' },
    { id: 'payments', label: 'سندات القبض والدفعات', icon: CreditCard, permission: 'view_payments', section: 'core' },
    { id: 'employees', label: 'طاقم العمل والترزية', icon: UserCheck, permission: 'view_employees', section: 'core' },
    { id: 'messages', label: 'المحادثات', icon: MessageSquare, permission: 'send_messages', section: 'core' },
    { id: 'notifications', label: 'الإشعارات', icon: Bell, section: 'core' },
    { id: 'subscriptions', label: 'اشتراكات المنظومة (SaaS)', icon: ShieldCheck, permission: 'view_subscriptions', section: 'core' },
    { id: 'settings', label: 'إعدادات المنظومة', icon: Settings, permission: 'manage_settings', section: 'core' },
  ];

  // Navigation Items for DJ & Entertainment specialized business
  const djNavItems: {
    id: string;
    label: string;
    icon: React.ElementType;
    permission?: PermissionAction;
    section?: 'main' | 'dj' | 'core';
  }[] = [
    { id: 'dashboard', label: 'لوحة مؤشرات الدي جي', icon: LayoutDashboard, permission: 'view_dashboard', section: 'main' },

    // Specialized DJ & Sound Management Section
    { id: 'dj_list', label: 'طواقم وفناني الدي جي', icon: Users, permission: 'dj.view', section: 'dj' },
    { id: 'dj_crew', label: 'طاقم العمل والتشغيل V2', icon: UserCheck, permission: 'dj.manage_crew', section: 'dj' },
    { id: 'dj_leads', label: 'طلبات الحفلات والعملاء (CRM)', icon: UserPlus, permission: 'dj.view', section: 'dj' },
    { id: 'dj_events', label: 'تشغيل وإدارة الحفلات V2', icon: Radio, permission: 'dj.manage_events', section: 'dj' },
    { id: 'dj_packages', label: 'باقات وعروض الحفلات', icon: Sparkles, permission: 'dj.manage_packages', section: 'dj' },
    { id: 'dj_equipment', label: 'معدات الصوت والإضاءة', icon: Speaker, permission: 'dj.manage_equipment', section: 'dj' },
    { id: 'dj_maintenance', label: 'صيانة وتجهيز الأجهزة V2', icon: Wrench, permission: 'dj.manage_maintenance', section: 'dj' },
    { id: 'dj_songs', label: 'قوائم وطلبات الأغاني', icon: Disc, permission: 'dj.manage_song_requests', section: 'dj' },
    { id: 'dj_expenses', label: 'المصروفات التشغيلية V2', icon: Receipt, permission: 'dj.manage_expenses', section: 'dj' },
    { id: 'dj_analytics', label: 'التحليلات وهوامش الربح V2', icon: Activity, permission: 'dj.view_reports', section: 'dj' },
    { id: 'dj_ai_insights', label: 'مستشار الصوت الذكي V2', icon: Sparkles, permission: 'dj.view_reports', section: 'dj' },
    { id: 'dj_availability', label: 'جدول التوفر والتقويم', icon: Calendar, permission: 'dj.manage_availability', section: 'dj' },
    { id: 'dj_reports', label: 'تقارير وإيرادات الحفلات', icon: BarChart3, permission: 'dj.view_reports', section: 'dj' },

    // Core Shared Section
    { id: 'bookings', label: 'الحجوزات والتعاقدات', icon: CalendarDays, permission: 'view_bookings', section: 'core' },
    { id: 'customers', label: 'العرسان والعملاء', icon: Users, permission: 'view_customers', section: 'core' },
    { id: 'invoices', label: 'الفواتير الضريبية', icon: Receipt, permission: 'view_invoices', section: 'core' },
    { id: 'payments', label: 'سندات القبض والدفعات', icon: CreditCard, permission: 'view_payments', section: 'core' },
    { id: 'employees', label: 'طاقم العمل والتقنيين', icon: UserCheck, permission: 'view_employees', section: 'core' },
    { id: 'messages', label: 'المحادثات', icon: MessageSquare, permission: 'send_messages', section: 'core' },
    { id: 'notifications', label: 'الإشعارات', icon: Bell, section: 'core' },
    { id: 'subscriptions', label: 'اشتراكات المنظومة (SaaS)', icon: ShieldCheck, permission: 'view_subscriptions', section: 'core' },
    { id: 'settings', label: 'إعدادات المنظومة', icon: Settings, permission: 'manage_settings', section: 'core' },
  ];

  // Navigation Items for Wedding Cars & Chauffeur specialized business
  const carsNavItems: {
    id: string;
    label: string;
    icon: React.ElementType;
    permission?: PermissionAction;
    section?: 'main' | 'cars' | 'core';
  }[] = [
    { id: 'dashboard', label: 'لوحة مؤشرات الأسطول', icon: LayoutDashboard, permission: 'view_dashboard', section: 'main' },

    // Specialized Fleet & Chauffeur Section
    { id: 'cars_fleet', label: 'أسطول سيارات الزفاف', icon: Car, permission: 'cars.view', section: 'cars' },
    { id: 'cars_drivers', label: 'طاقم السائقين', icon: Users, permission: 'cars.manage_drivers', section: 'cars' },
    { id: 'cars_trips', label: 'تشغيل المواكب والرحلات V2', icon: Navigation, permission: 'cars.manage_bookings', section: 'cars' },
    { id: 'cars_maintenance', label: 'الصيانة الدورية والورش V2', icon: Wrench, permission: 'cars.manage_vehicles', section: 'cars' },
    { id: 'cars_expenses', label: 'الوقود والربحية V2', icon: Fuel, permission: 'cars.manage_pricing', section: 'cars' },
    { id: 'cars_packages', label: 'باقات ومشاوير الزفاف', icon: Sparkles, permission: 'cars.manage_packages', section: 'cars' },
    { id: 'cars_addons', label: 'تجهيزات وزينة السيارات', icon: Shield, permission: 'cars.manage_addons', section: 'cars' },
    { id: 'cars_availability', label: 'جدول التوفر والتقويم', icon: Calendar, permission: 'cars.manage_availability', section: 'cars' },
    { id: 'cars_reports', label: 'تقارير وإيرادات الأسطول', icon: BarChart3, permission: 'cars.view_reports', section: 'cars' },

    // Core Shared Section
    { id: 'bookings', label: 'الحجوزات والتعاقدات', icon: CalendarDays, permission: 'view_bookings', section: 'core' },
    { id: 'customers', label: 'العرسان والعملاء', icon: Users, permission: 'view_customers', section: 'core' },
    { id: 'invoices', label: 'الفواتير الضريبية', icon: Receipt, permission: 'view_invoices', section: 'core' },
    { id: 'payments', label: 'سندات القبض والدفعات', icon: CreditCard, permission: 'view_payments', section: 'core' },
    { id: 'employees', label: 'طاقم العمل والمنسقين', icon: UserCheck, permission: 'view_employees', section: 'core' },
    { id: 'messages', label: 'المحادثات', icon: MessageSquare, permission: 'send_messages', section: 'core' },
    { id: 'notifications', label: 'الإشعارات', icon: Bell, section: 'core' },
    { id: 'subscriptions', label: 'اشتراكات المنظومة (SaaS)', icon: ShieldCheck, permission: 'view_subscriptions', section: 'core' },
    { id: 'settings', label: 'إعدادات المنظومة', icon: Settings, permission: 'manage_settings', section: 'core' },
  ];

  // Navigation Items for Makeup Artists & Beauty Studio specialized business
  const makeupNavItems: {
    id: string;
    label: string;
    icon: React.ElementType;
    permission?: PermissionAction;
    section?: 'main' | 'makeup' | 'core';
  }[] = [
    { id: 'dashboard', label: 'لوحة مؤشرات التجميل', icon: LayoutDashboard, permission: 'view_dashboard', section: 'main' },

    // Specialized Makeup & Beauty Studio Section
    { id: 'makeup_artists', label: 'طاقم خبيرات التجميل', icon: Users, permission: 'makeup.view', section: 'makeup' },
    { id: 'makeup_services', label: 'باقات وخدمات التجميل', icon: Sparkles, permission: 'makeup.manage_services', section: 'makeup' },
    { id: 'makeup_bridal_party', label: 'مرافقات العروس V2', icon: HeartHandshake, permission: 'makeup.manage_bridal_party', section: 'makeup' },
    { id: 'makeup_trials', label: 'البروفات والفيس شارت V2', icon: Camera, permission: 'makeup.manage_trials', section: 'makeup' },
    { id: 'makeup_profiles', label: 'ملفات العرائس والبشرة V2', icon: UserCheck, permission: 'makeup.manage_profiles', section: 'makeup' },
    { id: 'makeup_kits', label: 'حقائب الخبيرات والمخزون V2', icon: QrCode, permission: 'makeup.manage_kits', section: 'makeup' },
    { id: 'makeup_dispatch', label: 'التشغيل الميداني والمواقع V2', icon: Navigation, permission: 'makeup.manage_dispatch', section: 'makeup' },
    { id: 'makeup_addons', label: 'الإضافات ورسوم الانتقال', icon: Shield, permission: 'makeup.manage_services', section: 'makeup' },
    { id: 'makeup_availability', label: 'جدول التوفر والتقويم', icon: Calendar, permission: 'makeup.manage_availability', section: 'makeup' },
    { id: 'makeup_portfolio', label: 'معرض الإطلالات والكتالوج', icon: Layers, permission: 'makeup.manage_portfolio', section: 'makeup' },
    { id: 'makeup_supplies', label: 'حقيبة المستحضرات والأدوات', icon: Package, permission: 'makeup.manage_supplies', section: 'makeup' },
    { id: 'makeup_v2_analytics', label: 'التحليلات وهوامش الربح V2', icon: Activity, permission: 'makeup.manage_analytics', section: 'makeup' },
    { id: 'makeup_ai_advisor', label: 'المستشار الذكي للتجميل V2', icon: Sparkles, permission: 'makeup.manage_ai', section: 'makeup' },
    { id: 'makeup_reports', label: 'تقارير وإيرادات التجميل', icon: BarChart3, permission: 'makeup.view_reports', section: 'makeup' },

    // Core Shared Section
    { id: 'bookings', label: 'الحجوزات والتعاقدات', icon: CalendarDays, permission: 'view_bookings', section: 'core' },
    { id: 'customers', label: 'العرسان والعملاء', icon: Users, permission: 'view_customers', section: 'core' },
    { id: 'invoices', label: 'الفواتير الضريبية', icon: Receipt, permission: 'view_invoices', section: 'core' },
    { id: 'payments', label: 'سندات القبض والدفعات', icon: CreditCard, permission: 'view_payments', section: 'core' },
    { id: 'employees', label: 'طاقم العمل والمنسقين', icon: UserCheck, permission: 'view_employees', section: 'core' },
    { id: 'messages', label: 'المحادثات', icon: MessageSquare, permission: 'send_messages', section: 'core' },
    { id: 'notifications', label: 'الإشعارات', icon: Bell, section: 'core' },
    { id: 'subscriptions', label: 'اشتراكات المنظومة (SaaS)', icon: ShieldCheck, permission: 'view_subscriptions', section: 'core' },
    { id: 'settings', label: 'إعدادات المنظومة', icon: Settings, permission: 'manage_settings', section: 'core' },
  ];

  // Navigation Items for Barber & Groom Care specialized business
  const barberNavItems: {
    id: string;
    label: string;
    icon: React.ElementType;
    permission?: PermissionAction;
    section?: 'main' | 'barber' | 'core';
  }[] = [
    { id: 'dashboard', label: 'لوحة مؤشرات الصالون', icon: LayoutDashboard, permission: 'view_dashboard', section: 'main' },

    // Specialized Barber Section (V1 + V2)
    { id: 'barber_squad', label: 'فريق العريس ورفقاء الزفاف V2', icon: Users, permission: 'barber.manage_squad', section: 'barber' },
    { id: 'barber_workflow', label: 'الجدول الزمني والمسار العكسي V2', icon: Clock, permission: 'barber.manage_workflows', section: 'barber' },
    { id: 'barber_chairs', label: 'إدارة الكراسي والقدرة الاستيعابية V2', icon: Scissors, permission: 'barber.manage_chairs', section: 'barber' },
    { id: 'barber_recipes', label: 'وصفات الخدمات ومستهلكات BOM V2', icon: Layers, permission: 'barber.manage_recipes', section: 'barber' },
    { id: 'barber_mobile', label: 'الإيفاد الخارجي وبوالص الحركة V2', icon: Navigation, permission: 'barber.manage_waybills', section: 'barber' },
    { id: 'barber_v2_analytics', label: 'تحليلات واقتصاديات الكرسي V2', icon: Activity, permission: 'barber.manage_analytics', section: 'barber' },
    { id: 'barber_ai_advisor', label: 'المستشار الذكي لإطلالة العريس V2', icon: Sparkles, permission: 'barber.manage_ai', section: 'barber' },
    { id: 'barber_radar', label: 'رادار العمليات والتنبيهات V2', icon: Radio, permission: 'barber.manage_radar', section: 'barber' },
    { id: 'barber_list', label: 'طاقم الحلاقين والمصففين', icon: Scissors, permission: 'barber.view', section: 'barber' },
    { id: 'barber_services', label: 'باقات وخدمات العريس', icon: Sparkles, permission: 'barber.manage_services', section: 'barber' },
    { id: 'barber_addons', label: 'الإضافات ورسوم الانتقال', icon: Shield, permission: 'barber.manage_services', section: 'barber' },
    { id: 'barber_availability', label: 'جدول التوفر والتقويم', icon: Calendar, permission: 'barber.manage_availability', section: 'barber' },
    { id: 'barber_supplies', label: 'المستحضرات وأدوات الحلاقة', icon: Package, permission: 'barber.manage_supplies', section: 'barber' },
    { id: 'barber_reports', label: 'تقارير وإيرادات الحلاقة', icon: BarChart3, permission: 'barber.view_reports', section: 'barber' },

    // Core Shared Section
    { id: 'bookings', label: 'الحجوزات والتعاقدات', icon: CalendarDays, permission: 'view_bookings', section: 'core' },
    { id: 'customers', label: 'العرسان والعملاء', icon: Users, permission: 'view_customers', section: 'core' },
    { id: 'invoices', label: 'الفواتير الضريبية', icon: Receipt, permission: 'view_invoices', section: 'core' },
    { id: 'payments', label: 'سندات القبض والدفعات', icon: CreditCard, permission: 'view_payments', section: 'core' },
    { id: 'employees', label: 'طاقم العمل والمنسقين', icon: UserCheck, permission: 'view_employees', section: 'core' },
    { id: 'messages', label: 'المحادثات', icon: MessageSquare, permission: 'send_messages', section: 'core' },
    { id: 'notifications', label: 'الإشعارات', icon: Bell, section: 'core' },
    { id: 'subscriptions', label: 'اشتراكات المنظومة (SaaS)', icon: ShieldCheck, permission: 'view_subscriptions', section: 'core' },
    { id: 'settings', label: 'إعدادات المنظومة', icon: Settings, permission: 'manage_settings', section: 'core' },
  ];

  // Navigation Items for Flowers & Floral Design specialized business
  const flowerNavItems: {
    id: string;
    label: string;
    icon: React.ElementType;
    permission?: PermissionAction;
    section?: 'main' | 'flowers' | 'core';
  }[] = [
    { id: 'dashboard', label: 'لوحة مؤشرات الزهور', icon: LayoutDashboard, permission: 'view_dashboard', section: 'main' },

    // Specialized Flowers V1 + V2 Section
    { id: 'flower_catalog', label: 'كتالوج وخامات الزهور', icon: Package, permission: 'flower.manage_products', section: 'flowers' },
    { id: 'flower_designs', label: 'استوديو التصاميم والاعتمادات V2', icon: Flower2, permission: 'flower.manage_designs', section: 'flowers' },
    { id: 'flower_briefs', label: 'مخططات الزهور وبريف العرسان V2', icon: FileText, permission: 'flower.manage_briefs', section: 'flowers' },
    { id: 'flower_production', label: 'وصفات BOM وتشغيل الورشة V2', icon: Layers, permission: 'flower.manage_production', section: 'flowers' },
    { id: 'flower_inventory_v2', label: 'مخزون الزهور وسلسلة التبريد V2', icon: Package, permission: 'flower.manage_inventory', section: 'flowers' },
    { id: 'flower_procurement', label: 'المشتريات والتوريد المبرد V2', icon: Truck, permission: 'flower.manage_procurement', section: 'flowers' },
    { id: 'flower_dispatch', label: 'الشحن والتركيب الميداني V2', icon: Navigation, permission: 'flower.manage_dispatch', section: 'flowers' },
    { id: 'flower_timeline', label: 'الجدول الزمني العكسي V2', icon: Clock, permission: 'flower.manage_availability', section: 'flowers' },
    { id: 'flower_analytics', label: 'التحليلات وهوامش المساهمة V2', icon: BarChart3, permission: 'flower.manage_analytics', section: 'flowers' },
    { id: 'flower_ai_advisor', label: 'المستشار الذكي للزهور V2', icon: Sparkles, permission: 'flower.manage_ai', section: 'flowers' },
    { id: 'flower_arrangements', label: 'المسكات وتصاميم القاعات', icon: Flower2, permission: 'flower.manage_arrangements', section: 'flowers' },
    { id: 'flower_services', label: 'باقات الزفاف والخدمات', icon: Sparkles, permission: 'flower.manage_packages', section: 'flowers' },
    { id: 'flower_orders', label: 'عقود وحجوزات الزهور', icon: CalendarDays, permission: 'flower.view', section: 'flowers' },
    { id: 'flower_availability', label: 'جدول التجهيز والتركيب', icon: Calendar, permission: 'flower.manage_availability', section: 'flowers' },
    { id: 'flower_suppliers', label: 'دليل الموردين والتوصيل', icon: Truck, permission: 'flower.manage_products', section: 'flowers' },
    { id: 'flower_reports', label: 'تقارير وإيرادات الزهور', icon: BarChart3, permission: 'flower.view_reports', section: 'flowers' },

    // Core Shared Section
    { id: 'customers', label: 'العرسان والعملاء', icon: Users, permission: 'view_customers', section: 'core' },
    { id: 'invoices', label: 'الفواتير الضريبية', icon: Receipt, permission: 'view_invoices', section: 'core' },
    { id: 'payments', label: 'سندات القبض والدفعات', icon: CreditCard, permission: 'view_payments', section: 'core' },
    { id: 'employees', label: 'طاقم العمل والمنسقين', icon: UserCheck, permission: 'view_employees', section: 'core' },
    { id: 'messages', label: 'المحادثات', icon: MessageSquare, permission: 'send_messages', section: 'core' },
    { id: 'notifications', label: 'الإشعارات', icon: Bell, section: 'core' },
    { id: 'subscriptions', label: 'اشتراكات المنظومة (SaaS)', icon: ShieldCheck, permission: 'view_subscriptions', section: 'core' },
    { id: 'settings', label: 'إعدادات المنظومة', icon: Settings, permission: 'manage_settings', section: 'core' },
  ];

  // Navigation Items for Wedding Accessories & Jewelry specialized business
  const accessoryNavItems: {
    id: string;
    label: string;
    icon: React.ElementType;
    permission?: PermissionAction;
    section?: 'main' | 'accessories' | 'core';
  }[] = [
    { id: 'dashboard', label: 'لوحة مؤشرات الإكسسوارات', icon: LayoutDashboard, permission: 'view_dashboard', section: 'main' },

    // Specialized Accessories Section
    { id: 'accessory_products', label: 'كتالوج ومخزون التيجان والمجوهرات', icon: Gem, permission: 'accessory.view', section: 'accessories' },
    { id: 'accessory_sets', label: 'أطقم الإكسسوارات الملكية', icon: Crown, permission: 'accessory.view', section: 'accessories' },
    { id: 'accessory_purchasing', label: 'إدارة المشتريات والموردين', icon: Truck, permission: 'accessory.manage_purchasing', section: 'accessories' },
    { id: 'accessory_services', label: 'خدمات التوصيل والتلميع والبروفات', icon: Sparkles, permission: 'accessory.manage_services', section: 'accessories' },
    { id: 'accessory_inventory', label: 'سجل حركات وتدقيق المخزون', icon: Package, permission: 'accessory.manage_inventory', section: 'accessories' },
    { id: 'accessory_orders', label: 'عقود التأجير والبيع', icon: CalendarDays, permission: 'accessory.manage_bookings', section: 'accessories' },
    { id: 'accessory_returns', label: 'فحص الاسترجاع والتأمين', icon: RotateCcw, permission: 'accessory.manage_returns', section: 'accessories' },
    { id: 'accessory_availability', label: 'جدول التوفر ومواعيد التسليم', icon: Calendar, permission: 'accessory.manage_bookings', section: 'accessories' },
    { id: 'accessory_custom_orders', label: 'الطلبات والتصاميم الخاصة', icon: Sparkles, permission: 'accessory.manage_custom_orders', section: 'accessories' },
    { id: 'accessory_ai_insights', label: 'التحليل الذكي', icon: Sparkles, permission: 'accessory.manage_ai', section: 'accessories' },
    { id: 'accessory_reports', label: 'تقارير وإيرادات الإكسسوارات', icon: BarChart3, permission: 'accessory.view_reports', section: 'accessories' },

    // Core Shared Section
    { id: 'customers', label: 'العرسان والعملاء', icon: Users, permission: 'view_customers', section: 'core' },
    { id: 'invoices', label: 'الفواتير الضريبية', icon: Receipt, permission: 'view_invoices', section: 'core' },
    { id: 'payments', label: 'سندات القبض والدفعات', icon: CreditCard, permission: 'view_payments', section: 'core' },
    { id: 'employees', label: 'طاقم العمل والمنسقين', icon: UserCheck, permission: 'view_employees', section: 'core' },
    { id: 'messages', label: 'المحادثات', icon: MessageSquare, permission: 'send_messages', section: 'core' },
    { id: 'notifications', label: 'الإشعارات', icon: Bell, section: 'core' },
    { id: 'subscriptions', label: 'اشتراكات المنظومة (SaaS)', icon: ShieldCheck, permission: 'view_subscriptions', section: 'core' },
    { id: 'settings', label: 'إعدادات المنظومة', icon: Settings, permission: 'manage_settings', section: 'core' },
  ];

  // Standard Core Navigation for other business types
  const coreNavItems: {
    id: string;
    label: string;
    icon: React.ElementType;
    permission?: PermissionAction;
  }[] = [
    { id: 'dashboard', label: t('nav.dashboard'), icon: LayoutDashboard, permission: 'view_dashboard' },
    { id: 'customers', label: t('nav.customers'), icon: Users, permission: 'view_customers' },
    { id: 'bookings', label: t('nav.bookings'), icon: CalendarDays, permission: 'view_bookings' },
    { id: 'calendar', label: t('nav.calendar'), icon: Calendar, permission: 'view_bookings' },
    { id: 'services', label: t('nav.services'), icon: Sparkles, permission: 'manage_catalog' },
    { id: 'employees', label: t('nav.employees'), icon: UserCheck, permission: 'view_employees' },
    { id: 'invoices', label: t('nav.invoices'), icon: Receipt, permission: 'view_invoices' },
    { id: 'payments', label: t('nav.payments'), icon: CreditCard, permission: 'view_payments' },
    { id: 'messages', label: t('nav.messages'), icon: MessageSquare, permission: 'send_messages' },
    { id: 'notifications', label: t('nav.notifications'), icon: Bell },
    { id: 'reports', label: t('nav.reports'), icon: BarChart3, permission: 'view_reports' },
    { id: 'subscriptions', label: 'اشتراكات المنظومة (SaaS)', icon: ShieldCheck, permission: 'view_subscriptions' },
    { id: 'settings', label: t('nav.settings'), icon: Settings, permission: 'manage_settings' },
  ];

  const currentModule = currentBusiness
    ? BUSINESS_MODULES[currentBusiness.type]
    : null;

  return (
    <aside className="w-64 bg-white border-e border-[#E2E8F0] flex flex-col h-screen sticky top-0 shrink-0 select-none">
      {/* Brand Header */}
      <div className="h-16 px-5 border-b border-[#E2E8F0] flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-[10px] bg-[#582F8E] text-white flex items-center justify-center shadow-xs">
            <Crown className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-extrabold text-[#1E293B] tracking-tight flex items-center gap-1">
              <span>{t('app.name')}</span>
              <span className="text-[10px] text-[#582F8E] font-bold">ERP</span>
            </h1>
            <p className="text-[10px] text-[#64748B] font-medium leading-none">
              منظومة مزودي خدمات الأعراس
            </p>
          </div>
        </div>
      </div>

      {/* Active Business Category Bar */}
      {currentBusiness && (
        <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-[#E2E8F0]">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[11px] font-semibold text-[#64748B]">النشاط المحدد:</span>
            <span className="font-bold text-[#582F8E] text-[11px] bg-[#F3EAFA] px-2 py-0.5 rounded-md">
              {lang === 'ar' ? currentModule?.tag : currentModule?.nameEn}
            </span>
          </div>
          <p className="text-xs font-bold text-[#1E293B] truncate mt-1">
            {lang === 'ar' ? currentBusiness.name : currentBusiness.nameEn}
          </p>
        </div>
      )}

      {/* Navigation List */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
        {isWeddingHall ? (
          <>
            {/* Wedding Hall Sections */}
            <div className="px-3 py-1 text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">
              نظرة عامة
            </div>
            {hallNavItems
              .filter((i) => i.section === 'main' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}

            {/* 1. Sales & CRM */}
            <div className="px-3 pt-3 pb-1 text-[10px] font-bold text-[#582F8E] uppercase tracking-wider flex items-center gap-1">
              <Users className="w-3 h-3" />
              <span>المبيعات والعملاء</span>
            </div>
            {hallNavItems
              .filter((i) => i.section === 'hall_sales' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}

            {/* 2. Operations & Shifts */}
            <div className="px-3 pt-3 pb-1 text-[10px] font-bold text-[#582F8E] uppercase tracking-wider flex items-center gap-1">
              <Building2 className="w-3 h-3" />
              <span>التشغيل والعمليات</span>
            </div>
            {hallNavItems
              .filter((i) => i.section === 'hall_ops' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}

            {/* 3. Vendors */}
            <div className="px-3 pt-3 pb-1 text-[10px] font-bold text-[#582F8E] uppercase tracking-wider flex items-center gap-1">
              <Truck className="w-3 h-3" />
              <span>إدارة الموردين</span>
            </div>
            {hallNavItems
              .filter((i) => i.section === 'hall_vendors' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}

            {/* 4. F&B & Inventory */}
            <div className="px-3 pt-3 pb-1 text-[10px] font-bold text-[#582F8E] uppercase tracking-wider flex items-center gap-1">
              <UtensilsCrossed className="w-3 h-3" />
              <span>المأكولات والمخزون</span>
            </div>
            {hallNavItems
              .filter((i) => i.section === 'hall_fnb' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}

            {/* 5. Finance & Settlement */}
            <div className="px-3 pt-3 pb-1 text-[10px] font-bold text-[#582F8E] uppercase tracking-wider flex items-center gap-1">
              <Receipt className="w-3 h-3" />
              <span>المالية والتسوية</span>
            </div>
            {hallNavItems
              .filter((i) => i.section === 'hall_finance' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}

            {/* 6. Reports & AI Insights */}
            <div className="px-3 pt-3 pb-1 text-[10px] font-bold text-[#582F8E] uppercase tracking-wider flex items-center gap-1">
              <BarChart3 className="w-3 h-3" />
              <span>التقارير والذكاء (AI)</span>
            </div>
            {hallNavItems
              .filter((i) => i.section === 'hall_reports' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}

            <div className="px-3 pt-3 pb-1 text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">
              العمليات المركزية (Core)
            </div>
            {hallNavItems
              .filter((i) => i.section === 'core' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}
          </>
        ) : isDresses ? (
          <>
            {/* 1. Overview */}
            <div className="px-3 py-1 text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">
              نظرة عامة
            </div>
            {dressNavItems
              .filter((i) => i.section === 'main' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}

            {/* 2. Sales & Clients */}
            <div className="px-3 pt-3 pb-1 text-[10px] font-bold text-[#582F8E] uppercase tracking-wider flex items-center gap-1">
              <Shirt className="w-3 h-3" />
              <span>المبيعات والعملاء</span>
            </div>
            {dressNavItems
              .filter((i) => i.section === 'dress_sales' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}

            {/* 3. Fittings & Measurements */}
            <div className="px-3 pt-3 pb-1 text-[10px] font-bold text-[#582F8E] uppercase tracking-wider flex items-center gap-1">
              <Ruler className="w-3 h-3" />
              <span>المقاسات والبروفات</span>
            </div>
            {dressNavItems
              .filter((i) => i.section === 'dress_fittings' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}

            {/* 4. Alterations & Tailoring */}
            <div className="px-3 pt-3 pb-1 text-[10px] font-bold text-[#582F8E] uppercase tracking-wider flex items-center gap-1">
              <Scissors className="w-3 h-3" />
              <span>التعديلات والخياطة</span>
            </div>
            {dressNavItems
              .filter((i) => i.section === 'dress_alterations' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}

            {/* 5. Accessories */}
            <div className="px-3 pt-3 pb-1 text-[10px] font-bold text-[#582F8E] uppercase tracking-wider flex items-center gap-1">
              <Layers className="w-3 h-3" />
              <span>الإكسسوارات والملحقات</span>
            </div>
            {dressNavItems
              .filter((i) => i.section === 'dress_accessories' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}

            {/* 6. Operations & Settlements */}
            <div className="px-3 pt-3 pb-1 text-[10px] font-bold text-[#582F8E] uppercase tracking-wider flex items-center gap-1">
              <RotateCcw className="w-3 h-3" />
              <span>التشغيل والإرجاع والتأمين</span>
            </div>
            {dressNavItems
              .filter((i) => i.section === 'dress_ops' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}

            {/* 7. Analytics & AI */}
            <div className="px-3 pt-3 pb-1 text-[10px] font-bold text-[#582F8E] uppercase tracking-wider flex items-center gap-1">
              <BarChart3 className="w-3 h-3" />
              <span>التقارير والذكاء الاصطناعي</span>
            </div>
            {dressNavItems
              .filter((i) => i.section === 'dress_reports' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}

            <div className="px-3 pt-3 pb-1 text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">
              العمليات المركزية (Core)
            </div>
            {dressNavItems
              .filter((i) => i.section === 'core' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}
          </>
        ) : isSuits ? (
          <>
            {/* Suits Sections */}
            <div className="px-3 py-1 text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">
              نظرة عامة
            </div>
            {suitNavItems
              .filter((i) => i.section === 'main' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}

            <div className="px-3 pt-3 pb-1 text-[10px] font-bold text-[#582F8E] uppercase tracking-wider flex items-center gap-1">
              <Briefcase className="w-3 h-3" />
              <span>إدارة بدلات العريس</span>
            </div>
            {suitNavItems
              .filter((i) => i.section === 'suit' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}

            <div className="px-3 pt-3 pb-1 text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">
              العمليات المركزية (Core)
            </div>
            {suitNavItems
              .filter((i) => i.section === 'core' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}
          </>
        ) : isDJ ? (
          <>
            {/* DJ Sections */}
            <div className="px-3 py-1 text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">
              نظرة عامة
            </div>
            {djNavItems
              .filter((i) => i.section === 'main' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}

            <div className="px-3 pt-3 pb-1 text-[10px] font-bold text-[#582F8E] uppercase tracking-wider flex items-center gap-1">
              <Speaker className="w-3 h-3" />
              <span>إدارة الدي جي وهندسة الصوت</span>
            </div>
            {djNavItems
              .filter((i) => i.section === 'dj' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}

            <div className="px-3 pt-3 pb-1 text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">
              العمليات المركزية (Core)
            </div>
            {djNavItems
              .filter((i) => i.section === 'core' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}
          </>
        ) : isCars ? (
          <>
            {/* Wedding Cars Sections */}
            <div className="px-3 py-1 text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">
              نظرة عامة
            </div>
            {carsNavItems
              .filter((i) => i.section === 'main' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}

            <div className="px-3 pt-3 pb-1 text-[10px] font-bold text-[#582F8E] uppercase tracking-wider flex items-center gap-1">
              <Car className="w-3 h-3" />
              <span>إدارة سيارات الزفاف والليموزين</span>
            </div>
            {carsNavItems
              .filter((i) => i.section === 'cars' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}

            <div className="px-3 pt-3 pb-1 text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">
              العمليات المركزية (Core)
            </div>
            {carsNavItems
              .filter((i) => i.section === 'core' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}
          </>
        ) : isMakeup ? (
          <>
            {/* Makeup Artists Sections */}
            <div className="px-3 py-1 text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">
              نظرة عامة
            </div>
            {makeupNavItems
              .filter((i) => i.section === 'main' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}

            <div className="px-3 pt-3 pb-1 text-[10px] font-bold text-[#582F8E] uppercase tracking-wider flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              <span>إدارة خبيرات التجميل والعرائس</span>
            </div>
            {makeupNavItems
              .filter((i) => i.section === 'makeup' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}

            <div className="px-3 pt-3 pb-1 text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">
              العمليات المركزية (Core)
            </div>
            {makeupNavItems
              .filter((i) => i.section === 'core' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}
          </>
        ) : isBarber ? (
          <>
            {/* Barber & Groom Care Sections */}
            <div className="px-3 py-1 text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">
              نظرة عامة
            </div>
            {barberNavItems
              .filter((i) => i.section === 'main' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}

            <div className="px-3 pt-3 pb-1 text-[10px] font-bold text-[#582F8E] uppercase tracking-wider flex items-center gap-1">
              <Scissors className="w-3 h-3" />
              <span>إدارة صالون الحلاقة والعناية</span>
            </div>
            {barberNavItems
              .filter((i) => i.section === 'barber' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}

            <div className="px-3 pt-3 pb-1 text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">
              العمليات المركزية (Core)
            </div>
            {barberNavItems
              .filter((i) => i.section === 'core' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}
          </>
        ) : isFlowers ? (
          <>
            {/* Flowers & Floral Design Sections */}
            <div className="px-3 py-1 text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">
              نظرة عامة
            </div>
            {flowerNavItems
              .filter((i) => i.section === 'main' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}

            <div className="px-3 pt-3 pb-1 text-[10px] font-bold text-[#582F8E] uppercase tracking-wider flex items-center gap-1">
              <Flower2 className="w-3 h-3" />
              <span>إدارة الزهور وتنسيق الأفراح</span>
            </div>
            {flowerNavItems
              .filter((i) => i.section === 'flowers' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}

            <div className="px-3 pt-3 pb-1 text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">
              العمليات المركزية (Core)
            </div>
            {flowerNavItems
              .filter((i) => i.section === 'core' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}
          </>
        ) : isAccessories ? (
          <>
            {/* Accessories Sections */}
            <div className="px-3 py-1 text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">
              نظرة عامة
            </div>
            {accessoryNavItems
              .filter((i) => i.section === 'main' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}

            <div className="px-3 pt-3 pb-1 text-[10px] font-bold text-[#582F8E] uppercase tracking-wider flex items-center gap-1">
              <Gem className="w-3 h-3" />
              <span>إدارة التيجان والمجوهرات الملكية</span>
            </div>
            {accessoryNavItems
              .filter((i) => i.section === 'accessories' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}

            <div className="px-3 pt-3 pb-1 text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">
              العمليات المركزية (Core)
            </div>
            {accessoryNavItems
              .filter((i) => i.section === 'core' && (!i.permission || hasPermission(i.permission)))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}
          </>
        ) : (
          <>
            <div className="px-3 py-1 text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">
              إدارة المنظومة (Core ERP)
            </div>
            {coreNavItems
              .filter((item) => !item.permission || hasPermission(item.permission))
              .map((item) => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
                  </button>
                );
              })}
          </>
        )}
      </div>

      {/* Modules Roadmap Mini-card */}
      <div className="p-3 border-t border-[#E2E8F0] bg-[#F8FAFC]">
        <div className="p-2.5 rounded-[12px] bg-white border border-[#E2E8F0] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#1E293B] flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#582F8E]" />
              القطاعات المتخصصة
            </span>
            <span className="text-[10px] font-mono text-[#582F8E] font-bold">الوحدات 1، 2، 3، 4</span>
          </div>
          <p className="text-[10px] text-[#64748B] leading-tight">
            وحدات قاعات الأفراح، فساتين الزفاف، بدلات العرسان، وهندسة الصوت والدي جي مفعلة ومتكاملة تماماً مع النواة المركزية.
          </p>
        </div>
      </div>
    </aside>
  );
};
