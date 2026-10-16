import React, { useState } from 'react';
import { Booking } from '../../../types';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { Button } from '../../../components/common/Button';
import {
  Flower2,
  Calendar,
  Clock,
  User,
  MapPin,
  Truck,
  Sparkles,
  AlertCircle,
  X,
  CreditCard,
  FileText,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';

interface FlowerBookingDetailsDrawerProps {
  booking: Booking | null;
  isOpen: boolean;
  onClose: () => void;
  onStatusChange: () => void;
}

export const FlowerBookingDetailsDrawer: React.FC<FlowerBookingDetailsDrawerProps> = ({
  booking,
  isOpen,
  onClose,
  onStatusChange,
}) => {
  const { currency } = useAuth();
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !booking) return null;

  const details = booking.flowerDetails;
  const customer = storage.getCustomerById(booking.customerId);
  const invoices = storage.getInvoices().filter((i) => i.bookingId === booking.id);
  const payments = storage.getPayments().filter((p) => p.bookingId === booking.id);

  const handleUpdateStatus = (newStatus: Booking['status']) => {
    try {
      booking.status = newStatus;
      storage.saveBooking(booking);
      onStatusChange();
    } catch (err: any) {
      setError(err?.message || 'فشل تحديث حالة الحجز');
    }
  };

  const handleCancel = () => {
    if (!window.confirm('هل أنت متأكد من إلغاء تعاقد الزهور؟')) return;
    handleUpdateStatus('cancelled');
    onClose();
  };

  const orderTypeLabels: Record<string, string> = {
    wedding_package: 'باقة زفاف شاملة',
    bridal_bouquet: 'مسكة وباقة عروس خاصة',
    venue_decor: 'ديكور زهور القاعة والكوشة',
    car_decor: 'تزيين سيارة الزفاف',
    custom_order: 'تنسيقات مخصصة',
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/40 flex justify-end" dir="rtl">
      <div className="w-full max-w-xl bg-white h-full shadow-2xl flex flex-col text-right">
        {/* Header */}
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-purple-50 flex items-center justify-center text-[#582F8E]">
              <Flower2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-800 text-sm">
                تعاقد زهور وزينة #{booking.bookingNumber}
              </h3>
              <p className="text-xs text-slate-500">
                نوع الطلب: {details?.orderType ? (orderTypeLabels[details.orderType] || details.orderType) : 'حجز زهور زفاف'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/50 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {error && (
            <div className="p-3 text-xs bg-rose-50 text-rose-700 border border-rose-200 rounded-lg flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Status Badges */}
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
            <div>
              <span className="text-[11px] text-slate-400 block mb-1">حالة التعاقد</span>
              <StatusBadge status={booking.status} />
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block mb-1">حالة السداد المالي</span>
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                  booking.paymentStatus === 'paid'
                    ? 'bg-emerald-50 text-emerald-700'
                    : booking.paymentStatus === 'partial'
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-rose-50 text-rose-700'
                }`}
              >
                {booking.paymentStatus === 'paid'
                  ? 'مسدد بالكامل'
                  : booking.paymentStatus === 'partial'
                  ? 'مسدد جزئياً (عربون)'
                  : 'غير مسدد'}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block mb-1">المبلغ الإجمالي</span>
              <span className="font-bold text-sm text-[#582F8E]">
                {booking.totalAmount.toLocaleString()} {currency || 'ج.م'}
              </span>
            </div>
          </div>

          {/* Customer & Wedding */}
          <div className="p-3.5 bg-white rounded-xl border border-slate-200 space-y-2">
            <h4 className="font-bold text-slate-800 flex items-center gap-1.5">
              <User className="w-4 h-4 text-[#582F8E]" />
              <span>بيانات العميل وحفل الزفاف</span>
            </h4>
            <div className="grid grid-cols-2 gap-2 text-slate-600">
              <div>
                <span className="text-slate-400 block text-[11px]">اسم العميل:</span>
                <span className="font-semibold text-slate-800">{customer?.name || 'عميل نقدي'}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">رقم الهاتف:</span>
                <span className="font-mono" dir="ltr">{customer?.phone || 'غير مسجل'}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">العريس والعروس:</span>
                <span className="font-semibold text-slate-800">
                  {customer?.groomName || 'العريس'} 💍 {customer?.brideName || 'العروس'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">تاريخ المناسبة:</span>
                <span className="font-semibold text-slate-800">{booking.eventDate}</span>
              </div>
            </div>
          </div>

          {/* Arrangements & Package Items */}
          <div className="p-3.5 bg-white rounded-xl border border-slate-200 space-y-2">
            <h4 className="font-bold text-slate-800 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#582F8E]" />
              <span>التنسيقات والزهور المتعاقد عليها</span>
            </h4>
            {details?.packageName && (
              <div className="p-2 rounded-lg bg-purple-50 text-[#582F8E] font-bold">
                باقة الزفاف الأساسية: {details.packageName} ({details.snapshotBasePrice?.toLocaleString()} {currency || 'ج.م'})
              </div>
            )}
            {details?.arrangementsSummary && details.arrangementsSummary.length > 0 ? (
              <div className="space-y-1.5">
                {details.arrangementsSummary.map((arr, i) => (
                  <div key={i} className="flex justify-between items-center p-2 rounded-lg bg-slate-50">
                    <div>
                      <span className="font-semibold text-slate-800">{arr.name}</span>
                      <span className="text-slate-400 text-[11px] mr-2">× {arr.quantity}</span>
                    </div>
                    <span className="font-bold text-slate-700">
                      {arr.total.toLocaleString()} {currency || 'ج.م'}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-400 text-[11px]">لا توجد تنسيقات إضافية منفصلة</p>
            )}

            {/* Custom Floral Preferences */}
            {details?.customPreferences && (
              <div className="pt-2 border-t border-slate-100 space-y-1">
                <div className="flex items-center gap-1 flex-wrap">
                  <span className="text-slate-400 text-[11px]">ألوان الثيم:</span>
                  {details.customPreferences.colorPalette.map((c, i) => (
                    <span key={i} className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px]">
                      {c}
                    </span>
                  ))}
                </div>
                <div className="text-[11px] text-slate-500">
                  طابع التصميم: <span className="font-medium text-slate-700">{details.customPreferences.themeStyle}</span>
                </div>
              </div>
            )}
          </div>

          {/* Logistics & Setup Timeline */}
          <div className="p-3.5 bg-white rounded-xl border border-slate-200 space-y-2">
            <h4 className="font-bold text-slate-800 flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-[#582F8E]" />
              <span>اللوجستيات والتوصيل والتركيب الميداني</span>
            </h4>
            <div className="grid grid-cols-2 gap-2 text-slate-600">
              <div>
                <span className="text-slate-400 block text-[11px]">التوصيل المبرد:</span>
                <span>{details?.deliveryRequired ? 'نعم - سيارة مبردة' : 'استلام من الفرع'}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">عنوان التسليم:</span>
                <span className="font-medium text-slate-800">{details?.deliveryAddress || 'غير محدد'}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">فريق التركيب بالقاعة (Setup):</span>
                <span>
                  {details?.setupRequired
                    ? `${details.setupStartTime || '14:00'} - ${details.setupEndTime || '17:00'}`
                    : 'غير مطلوب'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">منسق الزهور المسؤول:</span>
                <span className="font-semibold text-slate-800">
                  {details?.assignedFloristName || 'طاقم العمل العام'}
                </span>
              </div>
            </div>
          </div>

          {/* Financial Breakdown */}
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
            <h4 className="font-bold text-slate-800 flex items-center gap-1.5 mb-2">
              <CreditCard className="w-4 h-4 text-[#582F8E]" />
              <span>الملخص المالي والمدفوعات</span>
            </h4>
            <div className="flex justify-between text-slate-600">
              <span>إجمالي بنود وتنسيقات الزهور:</span>
              <span>{((details?.snapshotBasePrice || 0) + (details?.snapshotArrangementsTotal || 0)).toLocaleString()} {currency || 'ج.م'}</span>
            </div>
            {(details?.snapshotDeliveryFee || 0) > 0 && (
              <div className="flex justify-between text-slate-600">
                <span>رسوم التوصيل:</span>
                <span>{details?.snapshotDeliveryFee?.toLocaleString()} {currency || 'ج.م'}</span>
              </div>
            )}
            {(details?.snapshotSetupFee || 0) > 0 && (
              <div className="flex justify-between text-slate-600">
                <span>رسوم التركيب بالقاعة:</span>
                <span>{details?.snapshotSetupFee?.toLocaleString()} {currency || 'ج.م'}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-slate-800 pt-1 border-t border-slate-200">
              <span>المبلغ الإجمالي:</span>
              <span className="text-[#582F8E]">{booking.totalAmount.toLocaleString()} {currency || 'ج.م'}</span>
            </div>
            <div className="flex justify-between text-emerald-700 font-semibold">
              <span>المدفوع (العربون):</span>
              <span>{booking.paidAmount.toLocaleString()} {currency || 'ج.م'}</span>
            </div>
            <div className="flex justify-between text-amber-700 font-bold">
              <span>المتبقي عند التسليم:</span>
              <span>{(booking.totalAmount - booking.paidAmount).toLocaleString()} {currency || 'ج.م'}</span>
            </div>
          </div>

          {/* Linked Invoices & Payments */}
          {(invoices.length > 0 || payments.length > 0) && (
            <div className="p-3.5 bg-white rounded-xl border border-slate-200 space-y-2">
              <h4 className="font-bold text-slate-800 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-[#582F8E]" />
                <span>الفواتير وسندات القبض المرتبطة</span>
              </h4>
              {invoices.map((inv) => (
                <div key={inv.id} className="flex justify-between items-center p-2 rounded-lg bg-slate-50 text-[11px]">
                  <span>فاتورة #{inv.invoiceNumber}</span>
                  <span className="font-bold text-slate-700">{inv.totalAmount.toLocaleString()} {currency || 'ج.م'}</span>
                </div>
              ))}
              {payments.map((pay) => (
                <div key={pay.id} className="flex justify-between items-center p-2 rounded-lg bg-emerald-50 text-emerald-800 text-[11px]">
                  <span>سند قبض #{pay.paymentNumber} ({pay.paymentProviderName || 'إنستاباي'})</span>
                  <span className="font-bold">{pay.amount.toLocaleString()} {currency || 'ج.م'}</span>
                </div>
              ))}
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-3 border-t border-slate-200 flex flex-wrap gap-2 justify-end">
            {booking.status === 'confirmed' && (
              <Button
                variant="outline"
                onClick={() => handleUpdateStatus('in_progress')}
                className="text-xs"
              >
                بدء تجهيز الزهور في الورشة
              </Button>
            )}
            {booking.status === 'in_progress' && (
              <Button
                variant="primary"
                onClick={() => handleUpdateStatus('completed')}
                className="text-xs"
              >
                تأكيد التسليم واكتمال الحفل
              </Button>
            )}
            {booking.status !== 'cancelled' && booking.status !== 'completed' && (
              <button
                type="button"
                onClick={handleCancel}
                className="px-3 py-1.5 text-xs text-rose-600 hover:bg-rose-50 rounded-lg font-medium transition-colors cursor-pointer"
              >
                إلغاء التعاقد
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
