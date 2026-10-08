import React, { createContext, useContext, useState, useEffect } from 'react';

export type Language = 'ar' | 'en';

interface LanguageContextType {
  lang: Language;
  dir: 'rtl' | 'ltr';
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  t: (key: string) => string;
}

const translations: Record<Language, Record<string, string>> = {
  ar: {
    // App & Header
    'app.name': 'شريك يومك',
    'app.tagline': 'منظومة إدارة موارد مؤسسات وخدمات الأعراس',
    'app.allBranches': 'جميع الفروع',
    'app.selectBusiness': 'اختر النشاط التجاري',
    'app.selectBranch': 'اختر الفرع',
    'app.notifications': 'الإشعارات',
    'app.messages': 'المحادثات',
    'app.search': 'بحث سريع...',
    'app.quickAction': 'إجراء سريع',
    'app.newBooking': 'حجز جديد',
    'app.newCustomer': 'إضافة عميل / عريس',
    'app.newInvoice': 'إنشاء فاتورة',
    'app.recordPayment': 'سند قبض / دفع',
    'app.logout': 'تسجيل الخروج',
    'app.switchRole': 'أداة اختبار الصلاحيات (بيئة التطوير فقط)',
    'app.active': 'نشط',
    'app.currency': 'ج.م',

    // Nav
    'nav.dashboard': 'لوحة التحكم',
    'nav.customers': 'العملاء والعرسان',
    'nav.bookings': 'الحجوزات والمناسبات',
    'nav.calendar': 'التقويم وجدول الأعراس',
    'nav.services': 'الخدمات والمنتجات',
    'nav.employees': 'فريق العمل والموظفين',
    'nav.invoices': 'الفواتير والضرائب',
    'nav.payments': 'المدفوعات والمقبوضات',
    'nav.messages': 'الرسائل والمحادثات',
    'nav.notifications': 'مركز الإشعارات',
    'nav.reports': 'التقارير والإحصائيات',
    'nav.settings': 'إعدادات المنظومة والفروع',

    // Dashboard
    'dash.welcome': 'مرحباً بك،',
    'dash.subtitle': 'نظرة شاملة ومباشرة على أداء خدمات وحجوزات الأعراس اليوم',
    'dash.totalRevenue': 'إجمالي الإيرادات',
    'dash.activeBookings': 'الحجوزات النشطة',
    'dash.upcomingWeddings': 'أعراس الأسبوع الحالي',
    'dash.pendingPayments': 'مستحقات معلقة',
    'dash.todayEvents': 'جدول مناسبات اليوم',
    'dash.recentBookings': 'أحدث الحجوزات المسجلة',
    'dash.viewAll': 'عرض الكل',
    'dash.groomBride': 'العريس والعروس',
    'dash.weddingDate': 'تاريخ الزفاف',
    'dash.status': 'الحالة',
    'dash.amount': 'المبلغ الإجمالي',
    'dash.paid': 'المدفوع',
    'dash.remaining': 'المتبقي',
    'dash.branch': 'الفرع',
    'dash.noEventsToday': 'لا توجد فعاليات مجدولة لليوم',
    'dash.revenueTrends': 'حركة المبيعات والتحصيلات الأسبوعية',
    'dash.quickStats': 'مؤشرات الأداء',

    // Roles
    'role.platform_admin': 'مدير المنصة (Platform Admin)',
    'role.owner': 'المالك التنفيذي',
    'role.manager': 'مدير عام',
    'role.branch_manager': 'مدير فرع',
    'role.accountant': 'محاسب مالي',
    'role.employee': 'منسق فعاليات',
    'role.staff': 'طاقم تشغيلي',

    // Statuses
    'status.confirmed': 'مؤكد',
    'status.pending': 'قيد الانتظار',
    'status.in_progress': 'قيد التنفيذ',
    'status.completed': 'مكتمل',
    'status.cancelled': 'ملغي',
    'status.paid': 'مدفوع بالكامل',
    'status.partial': 'مدفوع جزئياً',
    'status.unpaid': 'غير مدفوع',
    'status.issued': 'صادرة',
    'status.draft': 'مسودة',

    // Actions
    'btn.save': 'حفظ التغييرات',
    'btn.cancel': 'إلغاء',
    'btn.create': 'إنشاء',
    'btn.delete': 'حذف',
    'btn.edit': 'تعديل',
    'btn.filter': 'تصفية',
    'btn.export': 'تصدير كشف',
    'btn.print': 'طباعة',
    'btn.details': 'عرض التفاصيل',
    'btn.sendMessage': 'إرسال رسالة',
    'btn.send': 'إرسال',
  },
  en: {
    // App & Header
    'app.name': 'Your Day Partner',
    'app.tagline': 'Unified Wedding Services & Enterprise Resource Planning',
    'app.allBranches': 'All Branches',
    'app.selectBusiness': 'Select Business',
    'app.selectBranch': 'Select Branch',
    'app.notifications': 'Notifications',
    'app.messages': 'Messages',
    'app.search': 'Quick search...',
    'app.quickAction': 'Quick Action',
    'app.newBooking': 'New Booking',
    'app.newCustomer': 'Add Customer / Couple',
    'app.newInvoice': 'New Invoice',
    'app.recordPayment': 'Record Payment',
    'app.logout': 'Sign Out',
    'app.switchRole': 'Role Testing Tool (Dev Mode Only)',
    'app.active': 'Active',
    'app.currency': 'EGP',

    // Nav
    'nav.dashboard': 'Dashboard',
    'nav.customers': 'Customers & Couples',
    'nav.bookings': 'Bookings & Events',
    'nav.calendar': 'Wedding Calendar',
    'nav.services': 'Services & Catalog',
    'nav.employees': 'Staff & Team',
    'nav.invoices': 'Invoices & Taxes',
    'nav.payments': 'Receipts & Payments',
    'nav.messages': 'Client Chats',
    'nav.notifications': 'Notification Center',
    'nav.reports': 'Analytics & Reports',
    'nav.settings': 'Ecosystem Settings',

    // Dashboard
    'dash.welcome': 'Welcome,',
    'dash.subtitle': 'Live executive overview of wedding operations and revenue',
    'dash.totalRevenue': 'Total Revenue',
    'dash.activeBookings': 'Active Bookings',
    'dash.upcomingWeddings': 'This Week Weddings',
    'dash.pendingPayments': 'Pending Receivables',
    'dash.todayEvents': "Today's Schedule",
    'dash.recentBookings': 'Recent Bookings',
    'dash.viewAll': 'View All',
    'dash.groomBride': 'Groom & Bride',
    'dash.weddingDate': 'Wedding Date',
    'dash.status': 'Status',
    'dash.amount': 'Total Amount',
    'dash.paid': 'Paid',
    'dash.remaining': 'Remaining',
    'dash.branch': 'Branch',
    'dash.noEventsToday': 'No events scheduled for today',
    'dash.revenueTrends': 'Weekly Revenue & Cashflow',
    'dash.quickStats': 'Performance KPIs',

    // Roles
    'role.platform_admin': 'Platform Admin',
    'role.owner': 'Owner / Executive',
    'role.manager': 'General Manager',
    'role.branch_manager': 'Branch Manager',
    'role.accountant': 'Senior Accountant',
    'role.employee': 'Event Coordinator',
    'role.staff': 'Operations Staff',

    // Statuses
    'status.confirmed': 'Confirmed',
    'status.pending': 'Pending',
    'status.in_progress': 'In Progress',
    'status.completed': 'Completed',
    'status.cancelled': 'Cancelled',
    'status.paid': 'Fully Paid',
    'status.partial': 'Partially Paid',
    'status.unpaid': 'Unpaid',
    'status.issued': 'Issued',
    'status.draft': 'Draft',

    // Actions
    'btn.save': 'Save Changes',
    'btn.cancel': 'Cancel',
    'btn.create': 'Create',
    'btn.delete': 'Delete',
    'btn.edit': 'Edit',
    'btn.filter': 'Filter',
    'btn.export': 'Export Report',
    'btn.print': 'Print',
    'btn.details': 'Details',
    'btn.sendMessage': 'Send Message',
    'btn.send': 'Send',
  },
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(() => {
    const saved = localStorage.getItem('ydp_lang');
    return (saved as Language) || 'ar';
  });

  const dir = lang === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    localStorage.setItem('ydp_lang', lang);
  }, [lang, dir]);

  const setLang = (newLang: Language) => {
    setLangState(newLang);
  };

  const toggleLang = () => {
    setLangState((prev) => (prev === 'ar' ? 'en' : 'ar'));
  };

  const t = (key: string): string => {
    return translations[lang]?.[key] || translations['ar']?.[key] || key;
  };

  return (
    <LanguageContext.Provider value={{ lang, dir, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
