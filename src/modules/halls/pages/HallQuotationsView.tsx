import React, { useState } from 'react';
import {
  FileText,
  Search,
  Plus,
  Calendar,
  Printer,
  CheckCircle2,
  Clock,
  ArrowRight,
  DollarSign,
  Users,
  Copy,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { hallV2Storage } from '../services/hallV2Storage';
import { HallQuotation } from '../types/v2';
import { Button } from '../../../components/common/Button';
import { QuotationModal } from '../components/QuotationModal';
import { storage } from '../../../services/storage';
import { Booking, Invoice } from '../../../types';

interface HallQuotationsViewProps {
  onNavigateToContracts?: (quotationId: string) => void;
}

export const HallQuotationsView: React.FC<HallQuotationsViewProps> = ({ onNavigateToContracts }) => {
  const { currentBusiness, currentBranchId, currentProvider, currency } = useAuth();
  const [quotations, setQuotations] = useState<HallQuotation[]>(() =>
    hallV2Storage.getQuotations(currentBusiness?.id, currentBranchId)
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingQuotation, setEditingQuotation] = useState<HallQuotation | null>(null);
  const [viewingProposal, setViewingProposal] = useState<HallQuotation | null>(null);

  const refreshQuotations = () => {
    setQuotations(hallV2Storage.getQuotations(currentBusiness?.id, currentBranchId));
  };

  const handleSaveQuotation = (q: HallQuotation) => {
    hallV2Storage.saveQuotation(q);
    refreshQuotations();
  };

  /**
   * 1-Click Convert accepted quotation into a canonical Core Booking and Core Invoice
   */
  const handleConvertToBooking = (quotation: HallQuotation) => {
    // 1. Ensure canonical Core Customer exists
    let customer = storage.getCustomers(currentProvider?.id).find((c) => c.phone === quotation.customerPhone);
    if (!customer) {
      customer = {
        id: 'cust_' + Date.now(),
        providerId: currentProvider?.id || 'prov_egypt_1',
        name: quotation.customerName,
        phone: quotation.customerPhone,
        city: 'القاهرة',
        totalBookings: 1,
        totalSpent: quotation.totalAmount,
        notes: `تم إنشاؤه عبر تحويل عرض السعر رقم ${quotation.quotationNumber}`,
        createdAt: new Date().toISOString(),
      };
      storage.saveCustomer(customer);
    }

    // 2. Create Canonical Core Booking
    const bookingId = 'book_hall_' + Date.now();
    const bookingNumber = 'BK-HALL-' + Math.floor(10000 + Math.random() * 90000);
    const newBooking: Booking = {
      id: bookingId,
      bookingNumber,
      providerId: currentProvider?.id || 'prov_egypt_1',
      businessId: quotation.businessId,
      branchId: quotation.branchId,
      customerId: customer.id,
      serviceIds: ['srv_hall_standard'],
      bookingDate: new Date().toISOString().slice(0, 10),
      eventDate: quotation.eventDate,
      totalAmount: quotation.totalAmount,
      depositAmount: quotation.depositRequired,
      paidAmount: quotation.depositRequired,
      status: 'confirmed',
      paymentStatus: 'partial',
      notes: quotation.notes || 'حجز رسمي مؤكد من عرض الأسعار',
      hallDetails: {
        hallId: quotation.hallId,
        packageId: quotation.packageId,
        guestCount: quotation.guestCount,
        menuId: quotation.menuId,
        cakeId: quotation.cakeId,
        decorationId: quotation.decorationId,
        entertainmentIds: quotation.entertainmentIds,
        baseHallPrice: quotation.items.find((i) => i.type === 'hall_rental')?.unitPrice || 40000,
        discountAmount: quotation.discount,
      },
      createdAt: new Date().toISOString(),
    };
    storage.saveBooking(newBooking);

    // 3. Create Canonical Core Invoice
    const invoiceId = 'inv_hall_' + Date.now();
    const newInvoice: Invoice = {
      id: invoiceId,
      invoiceNumber: 'INV-HALL-' + Math.floor(10000 + Math.random() * 90000),
      providerId: currentProvider?.id || 'prov_egypt_1',
      businessId: quotation.businessId,
      branchId: quotation.branchId,
      customerId: customer.id,
      bookingId: bookingId,
      issueDate: new Date().toISOString().slice(0, 10),
      dueDate: quotation.eventDate,
      items: quotation.items.map((qi) => ({
        id: 'ii_' + Date.now() + Math.random(),
        description: qi.name,
        type: 'service',
        quantity: qi.quantity,
        unitPrice: qi.unitPrice,
        total: qi.total,
      })),
      subtotal: quotation.subtotal,
      taxRateApplied: 0,
      taxAmount: 0,
      discountAmount: quotation.discount,
      totalAmount: quotation.totalAmount,
      paidAmount: quotation.depositRequired,
      status: 'partially_paid',
      currency: currency,
      notes: `فاتورة استضافة حفل زفاف ناتجة عن عرض السعر ${quotation.quotationNumber}`,
      createdAt: new Date().toISOString(),
    };
    storage.saveInvoice(newInvoice);

    // 4. Update quotation status
    quotation.status = 'converted';
    quotation.convertedBookingId = bookingId;
    hallV2Storage.saveQuotation(quotation);
    refreshQuotations();

    if (onNavigateToContracts) {
      onNavigateToContracts(quotation.id);
    }
  };

  const filteredQuotations = quotations.filter((q) => {
    const matchesSearch =
      q.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.quotationNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.customerPhone.includes(searchQuery);
    const matchesStatus = statusFilter === 'all' || q.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1E293B] flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#582F8E]" />
            <span>عروض الأسعار والبروبوزال (Quotations & Proposals)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            إنشاء عروض أسعار تفصيلية شاملة القاعة، البوفيه، التجهيزات، والتحويل المباشر لحجز وفاتورة ضريبية بضغطة زر.
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => {
            setEditingQuotation(null);
            setIsModalOpen(true);
          }}
          icon={<Plus className="w-4 h-4" />}
        >
          إنشاء عرض سعر جديد
        </Button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-[16px] border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-center gap-3 justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
          <input
            type="text"
            placeholder="بحث برقم العرض أو اسم العميل..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pr-9 pl-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:border-[#582F8E]"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto">
          {['all', 'sent', 'accepted', 'converted', 'declined'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 text-xs rounded-md font-medium whitespace-nowrap transition-colors ${
                statusFilter === st ? 'bg-[#582F8E] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st === 'all'
                ? 'جميع العروض'
                : st === 'sent'
                ? 'مرسل'
                : st === 'accepted'
                ? 'مقبول'
                : st === 'converted'
                ? 'تم تحويله لحجز'
                : 'ملغي'}
            </button>
          ))}
        </div>
      </div>

      {/* Quotations Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredQuotations.map((quotation) => (
          <div
            key={quotation.id}
            className="bg-white rounded-[16px] border border-slate-200 p-4 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between space-y-4"
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-mono text-slate-400 block">{quotation.quotationNumber}</span>
                  <h3 className="text-sm font-bold text-slate-900">{quotation.customerName}</h3>
                </div>
                <span
                  className={`text-[11px] px-2 py-0.5 rounded font-semibold ${
                    quotation.status === 'converted'
                      ? 'bg-emerald-50 text-emerald-700'
                      : quotation.status === 'sent'
                      ? 'bg-purple-50 text-[#582F8E]'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {quotation.status === 'converted'
                    ? 'حجز مؤكد'
                    : quotation.status === 'sent'
                    ? 'مرسل للعميل'
                    : quotation.status}
                </span>
              </div>

              <div className="text-xs text-slate-600 space-y-1.5 pt-1">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span>تاريخ المناسبة: <strong className="text-slate-800">{quotation.eventDate}</strong></span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-slate-400" />
                  <span>سعة الضيوف: <strong className="text-slate-800">{quotation.guestCount} فرد</strong></span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>صالح حتى: <span className="font-mono">{quotation.validUntil}</span></span>
                </div>
              </div>

              {/* Items summary */}
              <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-[11px] space-y-1">
                <span className="text-slate-500 block font-medium">البنود المشمولة ({quotation.items.length}):</span>
                {quotation.items.slice(0, 3).map((item) => (
                  <div key={item.id} className="flex justify-between text-slate-700">
                    <span className="truncate max-w-[180px]">{item.name}</span>
                    <span className="font-mono font-medium">{item.total.toLocaleString()} {currency}</span>
                  </div>
                ))}
                {quotation.items.length > 3 && (
                  <span className="text-[10px] text-purple-700 font-semibold block text-center">
                    + {quotation.items.length - 3} بنود إضافية
                  </span>
                )}
              </div>
            </div>

            {/* Price & Action Buttons */}
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 block">إجمالي العرض</span>
                  <span className="text-base font-black text-[#582F8E] font-mono">
                    {quotation.totalAmount.toLocaleString()} {currency}
                  </span>
                </div>
                <div className="text-left">
                  <span className="text-[10px] text-slate-400 block">العربون (25%)</span>
                  <span className="text-xs font-bold text-slate-700 font-mono">
                    {quotation.depositRequired.toLocaleString()} {currency}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 text-xs"
                  onClick={() => setViewingProposal(quotation)}
                  icon={<Printer className="w-3.5 h-3.5" />}
                >
                  معاينة البروبوزال
                </Button>

                {quotation.status !== 'converted' ? (
                  <Button
                    variant="primary"
                    size="sm"
                    className="flex-1 text-xs font-bold"
                    onClick={() => handleConvertToBooking(quotation)}
                    icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                  >
                    تأكيد وتحويل لحجز
                  </Button>
                ) : (
                  <span className="text-xs text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1 justify-center flex-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> حجز رسمي
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Printable Proposal Modal */}
      {viewingProposal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-[20px] max-w-2xl w-full p-6 space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-4">
              <div>
                <span className="text-xs text-purple-700 font-bold">عرض أسعار رسمي لحفل زفاف</span>
                <h3 className="text-lg font-black text-slate-900">{currentBusiness?.name || 'قصر البارون للمناسبات'}</h3>
                <span className="text-xs font-mono text-slate-500">{viewingProposal.quotationNumber}</span>
              </div>
              <Button variant="outline" size="sm" onClick={() => window.print()} icon={<Printer className="w-4 h-4" />}>
                طباعة / تصدير PDF
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-xl">
              <div>
                <span className="text-slate-400 block">بيانات العريس / العميل:</span>
                <strong className="text-slate-800 text-sm block">{viewingProposal.customerName}</strong>
                <span className="text-slate-600 font-mono">{viewingProposal.customerPhone}</span>
              </div>
              <div>
                <span className="text-slate-400 block">تفاصيل الحفل:</span>
                <span className="block font-medium">التاريخ: {viewingProposal.eventDate}</span>
                <span className="block font-medium">المدعوون: {viewingProposal.guestCount} فرد</span>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-800">بيان الخدمات المشمولة في العرض:</h4>
              <table className="w-full text-right text-xs border border-slate-200 rounded-lg overflow-hidden">
                <thead className="bg-slate-100 text-slate-700">
                  <tr>
                    <th className="p-2.5">الخدمة / التجهيز</th>
                    <th className="p-2.5">الكمية</th>
                    <th className="p-2.5">السعر الفردي</th>
                    <th className="p-2.5">الإجمالي</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {viewingProposal.items.map((item) => (
                    <tr key={item.id}>
                      <td className="p-2.5 font-medium">{item.name}</td>
                      <td className="p-2.5 font-mono">{item.quantity}</td>
                      <td className="p-2.5 font-mono">{item.unitPrice.toLocaleString()} {currency}</td>
                      <td className="p-2.5 font-mono font-bold text-purple-900">{item.total.toLocaleString()} {currency}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-between items-center p-4 bg-purple-50 rounded-xl text-xs">
              <div>
                <span className="text-slate-500 block">العربون المطلوب لتثبيت التاريخ:</span>
                <strong className="text-base text-slate-900 font-mono">{viewingProposal.depositRequired.toLocaleString()} {currency}</strong>
              </div>
              <div className="text-left">
                <span className="text-slate-500 block">الإجمالي النهائي:</span>
                <strong className="text-lg text-[#582F8E] font-mono font-black">{viewingProposal.totalAmount.toLocaleString()} {currency}</strong>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t pt-4">
              <Button variant="outline" onClick={() => setViewingProposal(null)}>
                إغلاق
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Quotation Modal */}
      {isModalOpen && (
        <QuotationModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          quotation={editingQuotation}
          onSave={handleSaveQuotation}
        />
      )}
    </div>
  );
};
