import React, { useState } from 'react';
import { ShieldAlert } from 'lucide-react';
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
import { Modal } from '../common/Modal';
import { Input, Select } from '../common/FormInputs';
import { Button } from '../common/Button';
import { storage } from '../../services/storage';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { Customer, Wedding, Invoice, Payment, PaymentMethod, PermissionAction } from '../../types';

const VIEW_REQUIRED_PERMISSIONS: Record<string, PermissionAction | null> = {
  dashboard: 'view_dashboard',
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
  settings: 'manage_settings',
};

export const ProviderWorkspaceLayout: React.FC = () => {
  const {
    currentUser,
    currentProvider,
    currentBusiness,
    refreshState,
    currency,
    taxRate,
    isTaxEnabled,
    hasPermission,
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
  const [quickPayMethod, setQuickPayMethod] = useState<PaymentMethod>('electronic_wallet');
  const [quickPayProviderName, setQuickPayProviderName] = useState('إنستاباي InstaPay');

  // Quick Invoice state
  const [quickInvCustomerId, setQuickInvCustomerId] = useState('');
  const [quickInvAmount, setQuickInvAmount] = useState('20000');
  const [quickInvDesc, setQuickInvDesc] = useState('فاتورة باقة حجز مناسبة زفاف');

  const customers = storage.getCustomers(currentProvider?.id);
  const branches = storage.getBranches(currentBusiness?.id);

  const handleQuickCustomerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickCustName || !quickCustPhone) return;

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

  const handleQuickPaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetCustId = quickPayCustomerId || customers[0]?.id;
    if (!targetCustId) return;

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
      transactionRef: 'QUICK-INSTA-' + Math.floor(10000 + Math.random() * 90000),
      paymentDate: new Date().toISOString().split('T')[0],
      recordedByEmployeeId: 'usr_owner_1',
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
        return (
          <DashboardView
            onNavigate={(v) => setCurrentView(v)}
            onOpenQuickBooking={() => {
              setCurrentView('bookings');
              setQuickBookingOpen(true);
            }}
          />
        );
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
        return (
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
        return <ReportsView />;
      case 'settings':
        return <SettingsView />;
      default:
        return (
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
        />

        <main className="flex-1 p-6 overflow-y-auto">
          <div className="max-w-7xl mx-auto">{renderCurrentView()}</div>
        </main>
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
            <Button type="submit" variant="primary">
              إصدار الفاتورة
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
          <Select
            label="العميل المستلم منه *"
            value={quickPayCustomerId}
            onChange={(e) => setQuickPayCustomerId(e.target.value)}
            options={customers.map((c) => ({ value: c.id, label: c.name }))}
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
