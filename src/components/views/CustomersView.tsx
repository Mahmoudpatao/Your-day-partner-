import React, { useState } from 'react';
import {
  UserPlus,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Heart,
  Receipt,
  Eye,
  Plus,
  MessageSquare,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { coreGateway } from '../../core';
import { isHttpMode } from '../../core/http/config';
import { UuidUtils } from '../../utils/uuid';
import { mapCoreError } from '../../core/sync/coreDataSync';
import { useLanguage } from '../../context/LanguageContext';
import { storage } from '../../services/storage';
import { Customer, Wedding, Booking, Invoice } from '../../types';
import { DataTable, Column } from '../common/DataTable';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { Drawer } from '../common/Drawer';
import { Input, Textarea, Select } from '../common/FormInputs';
import { StatusBadge } from '../common/StatusBadge';

interface CustomersViewProps {
  onNavigateToMessages?: (customerId: string) => void;
  onNavigateToBooking?: (customerId: string) => void;
}

export const CustomersView: React.FC<CustomersViewProps> = ({
  onNavigateToMessages,
  onNavigateToBooking,
}) => {
  const { currentProvider, currency, hasPermission } = useAuth();
  const { t } = useLanguage();

  const [customers, setCustomers] = useState<Customer[]>(() =>
    storage.getCustomers(currentProvider?.id)
  );
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  /** In http mode the customer list and new-customer form belong to Core. */
  const [coreCustomers, setCoreCustomers] = useState<Customer[]>([]);
  /** Inline validation/conflict message shown next to the form, not a toast. */
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  /** Set when Core answers 404 for the opened customer in http mode. */
  const [drawerNotFound, setDrawerNotFound] = useState(false);

  // Form state for new customer & wedding
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    nationalId: '',
    city: 'القاهرة',
    address: '',
    groomName: '',
    brideName: '',
    weddingDate: '',
    venueName: '',
    notes: '',
  });

  const reloadData = () => {
    setCustomers(storage.getCustomers(currentProvider?.id));
  };

  /**
   * Core is the CRM source of truth in http mode. `providerId` is not used to
   * build the request: Core scopes customers by the session's business.
   */
  React.useEffect(() => {
    if (!isHttpMode()) return;
    let cancelled = false;
    (async () => {
      try {
        const list = await coreGateway.getPrivateCustomers(undefined, { limit: 100 });
        if (!cancelled) setCoreCustomers(list.map(toCustomerRow));
      } catch (err) {
        if (!cancelled) setFormError(mapCoreError(err));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [currentProvider?.id]);

  /** Project a Core private customer onto the ERP's `Customer` row shape. */
  const toCustomerRow = (pc: {
    id: string;
    name: string;
    phone: string;
    email?: string;
    city?: string;
    groomName?: string;
    brideName?: string;
    createdAt: string;
    providerId: string;
  }): Customer => ({
    id: pc.id,
    providerId: pc.providerId,
    name: pc.name,
    phone: pc.phone,
    email: pc.email,
    city: pc.city ?? '',
    totalBookings: 0,
    totalSpent: 0,
    groomName: pc.groomName,
    brideName: pc.brideName,
    createdAt: pc.createdAt,
  });

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.phone) return;
    setFormError(null);

    // http mode: Core owns the record. 201 = created, 200 = already yours,
    // 409 phone_already_registered = the number belongs to another account.
    if (isHttpMode()) {
      setIsSaving(true);
      try {
        const saved = await coreGateway.savePrivateCustomer(
          {
            providerId: currentProvider?.id || '',
            name: formData.name,
            // Normalised inside the gateway: Core rejects spaces and dashes.
            phone: formData.phone,
            email: formData.email,
            city: formData.city,
            groomName: formData.groomName,
            brideName: formData.brideName,
          } as never,
          UuidUtils.generate()
        );

        setCoreCustomers((prev) => {
          const row = toCustomerRow(saved);
          const without = prev.filter((c) => c.id !== row.id);
          return [row, ...without];
        });
        setIsAddModalOpen(false);
        setFormError(null);
      } catch (err) {
        // Stays next to the field; no local row is created on failure.
        setFormError(mapCoreError(err));
      } finally {
        setIsSaving(false);
      }
      return;
    }

    const newCustomerId = 'cust_' + Date.now();
    const newCustomer: Customer = {
      id: newCustomerId,
      providerId: currentProvider?.id || 'prov_egypt_1',
      name: formData.name,
      phone: formData.phone,
      email: formData.email,
      nationalId: formData.nationalId,
      city: formData.city,
      address: formData.address,
      totalBookings: 0,
      totalSpent: 0,
      notes: formData.notes,
      groomName: formData.groomName,
      brideName: formData.brideName,
      weddingDate: formData.weddingDate,
      createdAt: new Date().toISOString(),
    };

    storage.saveCustomer(newCustomer);

    // If wedding info provided, create wedding entity too
    if (formData.weddingDate || formData.groomName || formData.brideName) {
      const newWedding: Wedding = {
        id: 'wed_' + Date.now(),
        providerId: currentProvider?.id || 'prov_egypt_1',
        customerId: newCustomerId,
        groomName: formData.groomName || formData.name,
        brideName: formData.brideName || 'العروس',
        weddingDate: formData.weddingDate || new Date().toISOString().split('T')[0],
        venueName: formData.venueName,
        city: formData.city,
        notes: formData.notes,
        status: 'upcoming',
        createdAt: new Date().toISOString(),
      };
      storage.saveWedding(newWedding);
    }

    setIsAddModalOpen(false);
    setFormData({
      name: '',
      phone: '',
      email: '',
      nationalId: '',
      city: 'القاهرة',
      address: '',
      groomName: '',
      brideName: '',
      weddingDate: '',
      venueName: '',
      notes: '',
    });
    reloadData();
  };

  /**
   * Re-read one customer from Core when the drawer opens.
   *
   * An unrelated customer answers **404, not 403** — that means "not visible to
   * this provider", so the drawer reports "not found" instead of showing a
   * stale row from the list.
   */
  React.useEffect(() => {
    if (!isHttpMode() || !selectedCustomer) {
      setDrawerNotFound(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const fresh = await coreGateway.getPrivateCustomerById(selectedCustomer.id);
        if (cancelled) return;
        setDrawerNotFound(!fresh);
      } catch {
        if (!cancelled) setDrawerNotFound(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedCustomer?.id]);

  const columns: Column<Customer>[] = [
    {
      key: 'name',
      header: 'اسم العميل / العريس',
      render: (c) => (
        <div>
          <span className="font-bold text-[#1E293B] block">{c.name}</span>
          {c.groomName && c.brideName && (
            <span className="text-[11px] text-[#64748B] flex items-center gap-1 mt-0.5">
              <Heart className="w-3 h-3 text-[#582F8E]" />
              {c.groomName} & {c.brideName}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'phone',
      header: 'رقم الجوال',
      render: (c) => (
        <span className="font-mono text-[#475569] text-xs" dir="ltr">
          {c.phone}
        </span>
      ),
    },
    {
      key: 'city',
      header: 'المدينة',
      render: (c) => (
        <span className="text-xs text-[#475569]">{c.city || 'القاهرة'}</span>
      ),
    },
    {
      key: 'weddingDate',
      header: 'تاريخ الزفاف',
      render: (c) => (
        <span className="font-medium text-[#1E293B]">
          {c.weddingDate || 'غير محدد'}
        </span>
      ),
    },
    {
      key: 'totalBookings',
      header: 'الحجوزات',
      render: (c) => (
        <span className="font-mono font-semibold text-[#582F8E]">
          {c.totalBookings} حجز
        </span>
      ),
    },
    {
      key: 'totalSpent',
      header: 'إجمالي المدفوعات',
      render: (c) => (
        <span className="font-bold text-[#1E293B]">
          {c.totalSpent.toLocaleString()} {currency}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'الإجراءات',
      render: (c) => (
        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <Button
            size="sm"
            variant="ghost"
            icon={<Eye className="w-3.5 h-3.5" />}
            onClick={() => setSelectedCustomer(c)}
          >
            الملف
          </Button>
        </div>
      ),
    },
  ];

  // Customer Drawer info
  const customerWeddings = selectedCustomer
    ? storage.getWeddings(selectedCustomer.id)
    : [];
  const customerBookings = selectedCustomer
    ? storage.getBookings().filter((b) => b.customerId === selectedCustomer.id)
    : [];
  const customerInvoices = selectedCustomer
    ? storage.getInvoices().filter((i) => i.customerId === selectedCustomer.id)
    : [];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#1E293B]">{t('nav.customers')}</h2>
          <p className="text-xs text-[#64748B]">
            سجل العرسان والعملاء، بيانات الزفاف، وتاريخ الحجوزات والفواتير المرتبطة
          </p>
        </div>
        {hasPermission('manage_customers') && (
          <Button
            variant="primary"
            icon={<UserPlus className="w-4 h-4" />}
            onClick={() => setIsAddModalOpen(true)}
          >
            {t('app.newCustomer')}
          </Button>
        )}
      </div>

      {/* Data Table */}
      <DataTable
        columns={columns}
        data={isHttpMode() ? coreCustomers : customers}
        keyExtractor={(c) => c.id}
        searchPlaceholder="البحث بالاسم أو رقم الجوال أو المدينة..."
        searchFilter={(c, q) =>
          Boolean(
            c.name.toLowerCase().includes(q) ||
            c.phone.includes(q) ||
            (c.groomName && c.groomName.toLowerCase().includes(q)) ||
            (c.city && c.city.toLowerCase().includes(q))
          )
        }
        onRowClick={(c) => setSelectedCustomer(c)}
        emptyMessage="لم يتم العثور على عملاء"
        emptySubtext="ابدأ بإضافة أول عريس أو عميل لربطه بالحجوزات والخدمات"
        emptyAction={{
          label: 'إضافة عميل جديد',
          onClick: () => setIsAddModalOpen(true),
        }}
      />

      {/* Add Customer Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="إضافة عريس / عميل جديد"
        subtitle="تسجيل بيانات التواصل ومعلومات مناسبة الزفاف"
        maxWidth="lg"
      >
        <form onSubmit={handleAddCustomer} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="اسم العميل الكامل *"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="مثال: يوسف شريف الدسوقي"
            />
            <div>
              <Input
                label="رقم الهاتف المحمول *"
                required
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="+20 100 000 0000"
                dir="ltr"
              />
              {/* 409 phone_already_registered is an inline field problem, not a
                  generic failure: say so beside the field and create nothing. */}
              {formError && (
                <p className="mt-1 text-[11px] font-semibold text-red-700" role="alert">
                  {formError}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="الرقم القومي (14 رقم)"
              value={formData.nationalId}
              onChange={(e) => setFormData({ ...formData, nationalId: e.target.value })}
              placeholder="29400000000000"
              dir="ltr"
            />
            <Input
              label="البريد الإلكتروني"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="youssef@example.com"
            />
            <Select
              label="المدينة / المنطقة"
              value={formData.city}
              onChange={(e) => setFormData({ ...formData, city: e.target.value })}
              options={[
                { value: 'القاهرة', label: 'القاهرة' },
                { value: 'القاهرة الجديدة', label: 'القاهرة الجديدة (التجمع)' },
                { value: 'الشيخ زايد', label: 'الشيخ زايد - 6 أكتوبر' },
                { value: 'الجيزة', label: 'الجيزة' },
                { value: 'الإسكندرية', label: 'الإسكندرية' },
                { value: 'المنصورة', label: 'المنصورة' },
              ]}
            />
          </div>

          <div className="pt-2 border-t border-[#E2E8F0]">
            <h4 className="text-xs font-bold text-[#582F8E] mb-2 flex items-center gap-1.5">
              <Heart className="w-3.5 h-3.5" />
              بيانات حفل الزفاف (اختياري)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="اسم العريس"
                value={formData.groomName}
                onChange={(e) => setFormData({ ...formData, groomName: e.target.value })}
                placeholder="اسم العريس"
              />
              <Input
                label="اسم العروس"
                value={formData.brideName}
                onChange={(e) => setFormData({ ...formData, brideName: e.target.value })}
                placeholder="اسم العروس"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
              <Input
                label="تاريخ الزفاف"
                type="date"
                value={formData.weddingDate}
                onChange={(e) => setFormData({ ...formData, weddingDate: e.target.value })}
              />
              <Input
                label="مكان الحفل / القاعة"
                value={formData.venueName}
                onChange={(e) => setFormData({ ...formData, venueName: e.target.value })}
                placeholder="مثال: قصر الماسية الكبرى"
              />
            </div>
          </div>

          <Textarea
            label="ملاحظات وتفاصيل إضافية"
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            placeholder="أي تفضيلات أو شروط خاصة للعميل..."
          />

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsAddModalOpen(false)}
            >
              {t('btn.cancel')}
            </Button>
            <Button type="submit" variant="primary" disabled={isSaving}>
              {isSaving ? 'جارٍ الحفظ...' : t('btn.save')}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Customer Profile Drawer */}
      <Drawer
        isOpen={!!selectedCustomer}
        onClose={() => setSelectedCustomer(null)}
        title={selectedCustomer?.name || 'ملف العميل'}
        subtitle={`عميل مسجل لدى ${currentProvider?.name}`}
        width="lg"
      >
        {selectedCustomer && drawerNotFound && (
          <div
            role="alert"
            className="p-3 bg-amber-50 border border-amber-200 rounded-[10px] text-xs font-semibold text-amber-900"
          >
            هذا العميل غير موجود ضمن عملاء منشأتك.
          </div>
        )}
        {selectedCustomer && (
          <div className="space-y-6">
            {/* Contact Card */}
            <div className="p-4 rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
              <h4 className="text-xs font-bold text-[#1E293B]">بيانات التواصل</h4>
              <div className="text-xs text-[#475569] space-y-1.5">
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-[#582F8E]" />
                  <span className="font-mono" dir="ltr">{selectedCustomer.phone}</span>
                </div>
                {selectedCustomer.email && (
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-[#582F8E]" />
                    <span>{selectedCustomer.email}</span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#582F8E]" />
                  <span>{selectedCustomer.city} {selectedCustomer.address ? `- ${selectedCustomer.address}` : ''}</span>
                </div>
              </div>
            </div>

            {/* Wedding Info */}
            <div className="p-4 rounded-[12px] bg-[#F3EAFA]/40 border border-[#582F8E]/20 space-y-2">
              <h4 className="text-xs font-bold text-[#582F8E] flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5" />
                مناسبة الزفاف
              </h4>
              <p className="text-sm font-bold text-[#1E293B]">
                زفاف {selectedCustomer.groomName || selectedCustomer.name} & {selectedCustomer.brideName || 'العروس'}
              </p>
              {selectedCustomer.weddingDate && (
                <p className="text-xs text-[#64748B] flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#582F8E]" />
                  الموعد المحدد: <span className="font-semibold text-[#1E293B]">{selectedCustomer.weddingDate}</span>
                </p>
              )}
            </div>

            {/* Bookings History */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-bold text-[#1E293B]">سجل الحجوزات ({customerBookings.length})</h4>
              </div>
              <div className="space-y-2">
                {customerBookings.length > 0 ? (
                  customerBookings.map((b) => (
                    <div
                      key={b.id}
                      className="p-3 rounded-[10px] bg-white border border-[#E2E8F0] flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-bold text-[#582F8E] block">{b.bookingNumber}</span>
                        <span className="text-[11px] text-[#64748B]">{b.eventDate}</span>
                      </div>
                      <div className="text-end">
                        <span className="font-bold text-[#1E293B] block">
                          {b.totalAmount.toLocaleString()} {currency}
                        </span>
                        <StatusBadge status={b.status} />
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-[#94A3B8]">لا توجد حجوزات مسجلة بعد</p>
                )}
              </div>
            </div>

            {/* Invoices History */}
            <div>
              <h4 className="text-xs font-bold text-[#1E293B] mb-2">الفواتير الضريبية ({customerInvoices.length})</h4>
              <div className="space-y-2">
                {customerInvoices.length > 0 ? (
                  customerInvoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="p-3 rounded-[10px] bg-white border border-[#E2E8F0] flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-mono font-bold text-[#1E293B] block">{inv.invoiceNumber}</span>
                        <span className="text-[11px] text-[#64748B]">{inv.issueDate}</span>
                      </div>
                      <div className="text-end">
                        <span className="font-bold text-[#1E293B] block">
                          {inv.totalAmount.toLocaleString()} {currency}
                        </span>
                        <StatusBadge status={inv.status} />
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-[#94A3B8]">لا توجد فواتير منشأة</p>
                )}
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
};
