import React, { useState } from 'react';
import { Booking } from '../../../types';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { Button } from '../../../components/common/Button';
import {
  Scissors,
  Calendar,
  Clock,
  User,
  MapPin,
  DollarSign,
  AlertCircle,
  CheckCircle2,
  X,
  CreditCard,
  FileText,
  Users,
} from 'lucide-react';

interface BarberBookingDetailsDrawerProps {
  booking: Booking | null;
  isOpen: boolean;
  onClose: () => void;
  onStatusChange: () => void;
}

export const BarberBookingDetailsDrawer: React.FC<BarberBookingDetailsDrawerProps> = ({
  booking,
  isOpen,
  onClose,
  onStatusChange,
}) => {
  const { currentProvider, currency, hasPermission, currentUser } = useAuth();
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !booking) return null;

  const details = booking.barberDetails;
  const customer = storage.getCustomerById(booking.customerId);
  const invoices = storage.getInvoices().filter((i) => i.bookingId === booking.id);
  const payments = storage.getPayments().filter((p) => p.bookingId === booking.id);

  const handleCancelBooking = () => {
    if (!window.confirm('هل أنت متأكد من إلغاء هذا الموعد؟ سيتم تحرير وقت الحلاق فوراً لاستقبال حجوزات أخرى.')) {
      return;
    }
    try {
      booking.status = 'cancelled';
      storage.saveBooking(booking);
      onStatusChange();
      onClose();
    } catch (err: any) {
      setError(err.message || 'فشل إلغاء الحجز.');
    }
  };

  const handleCompleteBooking = () => {
    try {
      booking.status = 'completed';
      storage.saveBooking(booking);
      onStatusChange();
    } catch (err: any) {
      setError(err.message || 'فشل تحديث حالة الحجز.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/40 flex justify-end" dir="rtl">
      <div className="w-full max-w-xl bg-white h-full shadow-2xl flex flex-col text-right">
        {/* Header */}
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-purple-50 flex items-center justify-center text-[#582F8E]">
              <Scissors className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-800 text-sm">
                تفاصيل موعد الحلاقة #{booking.bookingNumber}
              </h3>
              <p className="text-xs text-slate-500">
                تاريخ الإنشاء: {new Date(booking.createdAt).toLocaleDateString('ar-EG')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {error && (
            <div className="p-3 text-xs bg-rose-50 text-rose-700 border border-rose-200 rounded-lg flex items-center gap-2">
              <AlertCircle className="w-4 h-4" />
              <span>{error}</span>
            </div>
          )}

          {/* Status & Timing */}
          <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            <div className="flex items-center gap-2">
              <StatusBadge status={booking.status} />
              <StatusBadge status={booking.paymentStatus} />
              {details?.isWalkIn && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-purple-100 text-[#582F8E]">
                  Walk-in فوري
                </span>
              )}
            </div>
            <div className="text-left">
              <span className="text-xs text-slate-500 block">الموعد:</span>
              <span className="text-xs font-bold text-slate-800">
                {booking.eventDate} ({booking.startTime} - {booking.endTime})
              </span>
            </div>
          </div>

          {/* Barber Snapshot */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
              الحلاق وفريق العمل المخصص
            </span>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-bold text-slate-800 text-sm">{details?.barberName || 'حلاق الصالون'}</p>
                <p className="text-xs text-slate-500">
                  {details?.locationType === 'shop'
                    ? `كرسي الحلاقة رقم ${details?.chairNumber || 1}`
                    : `زيارة خارجية: ${details?.locationAddress || 'عنوان العريس'}`}
                </p>
              </div>
              {details?.readyByTime && (
                <div className="text-left bg-purple-50 p-2 rounded-lg border border-purple-100">
                  <span className="text-[10px] text-purple-700 font-bold block">ميعاد الجهوزية:</span>
                  <span className="text-xs font-extrabold text-[#582F8E]">{details.readyByTime}</span>
                </div>
              )}
            </div>

            {details?.assistantBarberNames && details.assistantBarberNames.length > 0 && (
              <div className="pt-2 text-xs text-slate-600 border-t border-slate-100">
                <span className="font-semibold text-slate-700">المساعد: </span>
                {details.assistantBarberNames.join('، ')}
              </div>
            )}
          </div>

          {/* Customer Info */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
              بيانات العميل (العريس)
            </span>
            <p className="font-bold text-slate-800 text-sm">{customer?.name || 'عميل مسجل'}</p>
            <p className="text-xs text-slate-600">الهاتف: {customer?.phone || '-'}</p>
            {customer?.weddingDate && (
              <p className="text-xs text-purple-700">تاريخ الفرح: {customer.weddingDate}</p>
            )}
          </div>

          {/* Service & Addons Breakdown */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
              تفاصيل الباقة والخدمات
            </span>
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800">{details?.packageName || 'خدمات الحلاقة والعناية'}</span>
              <span className="font-bold text-slate-800">{details?.basePrice || 0} {currency}</span>
            </div>

            {details?.companionCount && details.companionCount > 0 ? (
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>رفقاء العريس ({details.companionCount} أفراد):</span>
                <span>+{details.companionTotal} {currency}</span>
              </div>
            ) : null}

            {details?.travelFee && details.travelFee > 0 ? (
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>رسوم الزيارة والانتقال:</span>
                <span>+{details.travelFee} {currency}</span>
              </div>
            ) : null}

            {details?.addonsPrice && details.addonsPrice > 0 ? (
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>ماسكات وخدمات إضافية:</span>
                <span>+{details.addonsPrice} {currency}</span>
              </div>
            ) : null}

            {details?.discountAmount && details.discountAmount > 0 ? (
              <div className="flex items-center justify-between text-xs text-emerald-600 font-bold">
                <span>الخصم المعتمد:</span>
                <span>-{details.discountAmount} {currency}</span>
              </div>
            ) : null}
          </div>

          {/* Financial Summary */}
          <div className="p-4 bg-purple-50/50 rounded-xl border border-purple-100 space-y-2 text-xs">
            <div className="flex justify-between font-bold text-slate-800 text-sm">
              <span>الإجمالي الكلي المطلوب:</span>
              <span className="text-[#582F8E] font-extrabold">{booking.totalAmount} {currency}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>المدفوع حتى الآن:</span>
              <span className="font-bold text-emerald-700">{booking.paidAmount || 0} {currency}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>المتبقي للتحصيل:</span>
              <span className="font-bold text-rose-700">
                {Math.max(0, booking.totalAmount - (booking.paidAmount || 0))} {currency}
              </span>
            </div>
          </div>

          {/* Invoices & Payments */}
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
              سجل الفواتير والدفعات
            </span>
            {invoices.length > 0 ? (
              invoices.map((inv) => (
                <div key={inv.id} className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-xs flex justify-between">
                  <span>فاتورة #{inv.invoiceNumber}</span>
                  <span className="font-bold">{inv.totalAmount} {currency} ({inv.status})</span>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400">لا توجد فواتير مرتبطة.</p>
            )}

            {payments.map((p) => (
              <div key={p.id} className="p-2.5 bg-emerald-50 rounded-lg border border-emerald-200 text-xs flex justify-between text-emerald-900">
                <span>إيصال #{p.paymentNumber} ({p.paymentMethod})</span>
                <span className="font-bold">+{p.amount} {currency}</span>
              </div>
            ))}
          </div>

          {booking.notes && (
            <div className="p-3 bg-slate-50 rounded-lg text-xs text-slate-600">
              <span className="font-bold block text-slate-700">ملاحظات:</span>
              {booking.notes}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          {booking.status !== 'cancelled' && (
            <Button
              variant="outline"
              size="sm"
              className="text-rose-600 border-rose-200 hover:bg-rose-50"
              onClick={handleCancelBooking}
            >
              إلغاء الموعد وتحرير الوقت
            </Button>
          )}

          {booking.status === 'confirmed' && (
            <Button
              variant="primary"
              size="sm"
              onClick={handleCompleteBooking}
            >
              اكتمال الجلسة بنجاح
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
