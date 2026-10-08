import React from 'react';
import { X, Sparkles, Calendar, Clock, MapPin, Users, CheckCircle, ShieldAlert, FileText, DollarSign } from 'lucide-react';
import { Booking, Customer } from '../../../types';
import { storage } from '../../../services/storage';
import { Button } from '../../../components/common/Button';

interface MakeupBookingDetailsDrawerProps {
  booking: Booking | null;
  onClose: () => void;
  onCancelBooking?: (bookingId: string) => void;
}

export const MakeupBookingDetailsDrawer: React.FC<MakeupBookingDetailsDrawerProps> = ({
  booking,
  onClose,
  onCancelBooking,
}) => {
  if (!booking) return null;

  const customer = storage.getCustomerById(booking.customerId);
  const details = booking.makeupDetails;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/40 backdrop-blur-sm flex justify-end">
      <div className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col overflow-y-auto animate-in slide-in-from-left duration-200">
        {/* Header */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur z-10">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold font-mono text-[#582F8E] bg-purple-50 px-2 py-0.5 rounded-md">
                {booking.bookingNumber}
              </span>
              <span
                className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                  booking.status === 'confirmed'
                    ? 'bg-emerald-100 text-emerald-800'
                    : booking.status === 'completed'
                    ? 'bg-blue-100 text-blue-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                {booking.status === 'confirmed'
                  ? 'مؤكد'
                  : booking.status === 'completed'
                  ? 'مكتمل'
                  : 'ملغي'}
              </span>
            </div>
            <h2 className="text-sm font-bold text-slate-800 mt-1">تفاصيل عقد حجز جلسة التجميل</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-4 text-xs text-slate-600 flex-1">
          {/* Bride & Customer Card */}
          <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-slate-800">
              <Users className="w-4 h-4 text-[#582F8E]" />
              <span>بيانات العروس والعميل</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-slate-400 block text-[11px]">اسم العروس:</span>
                <span className="font-bold text-slate-800">{customer?.brideName || customer?.name}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">رقم الهاتف:</span>
                <span className="font-bold font-mono text-slate-800">{customer?.phone}</span>
              </div>
            </div>
          </div>

          {/* Service & Artist Assignment */}
          <div className="p-3 bg-purple-50/50 rounded-2xl border border-purple-100 space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-[#582F8E]">
              <Sparkles className="w-4 h-4" />
              <span>الباقة وطاقم العمل (Artist & Crew)</span>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">الباقة المختارة:</span>
                <span className="font-bold text-slate-900">{details?.packageName || 'باقة زفاف'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">خبيرة التجميل الرئيسية:</span>
                <span className="font-bold text-[#582F8E]">{details?.artistName || 'غير محدد'}</span>
              </div>
              {details?.assistantNames && details.assistantNames.length > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-500">طاقم المساعدات:</span>
                  <span className="font-semibold text-slate-800">{details.assistantNames.join('، ')}</span>
                </div>
              )}
            </div>
          </div>

          {/* Schedule & Buffers Timeline */}
          <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-slate-800">
              <Clock className="w-4 h-4 text-[#582F8E]" />
              <span>الجدول الزمني والفترات العازلة</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-slate-400 block text-[11px]">تاريخ الجلسة:</span>
                <span className="font-bold text-slate-800">{booking.eventDate}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">وقت الجلسة الفعلي:</span>
                <span className="font-bold font-mono text-slate-800">{booking.startTime} - {booking.endTime}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">بدء التجهيز والتعقيم:</span>
                <span className="font-medium text-purple-700">{details?.preparationStartTime || '-'} ({details?.bufferMinutesBefore} د)</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">انتهاء التعقيم والتوضيب:</span>
                <span className="font-medium text-purple-700">{details?.postSessionEndTime || '-'} ({details?.bufferMinutesAfter} د)</span>
              </div>
              {details?.readyByTime && (
                <div className="col-span-2 pt-1 border-t border-slate-200">
                  <span className="text-slate-400 block text-[11px]">ميعاد جهوزية العروس للزفة (Ready-by Time):</span>
                  <span className="font-bold text-emerald-700">{details.readyByTime}</span>
                </div>
              )}
            </div>
          </div>

          {/* Location & Travel */}
          <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-slate-800">
              <MapPin className="w-4 h-4 text-[#582F8E]" />
              <span>مكان الخدمة</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">نوع المكان:</span>
              <span className="font-semibold text-slate-800">
                {details?.locationType === 'studio' ? 'داخل الصالون / الاستوديو' : details?.locationType === 'home' ? 'خدمة منزلية / فندقية' : 'في القاعة'}
              </span>
            </div>
            {details?.locationAddress && (
              <div className="flex justify-between">
                <span className="text-slate-500">العنوان:</span>
                <span className="font-medium text-slate-800">{details.locationAddress}</span>
              </div>
            )}
            {details?.travelFee && details.travelFee > 0 ? (
              <div className="flex justify-between">
                <span className="text-slate-500">رسوم الانتقال:</span>
                <span className="font-bold text-amber-700">+{details.travelFee} ج.م</span>
              </div>
            ) : null}
          </div>

          {/* Trial Session & Companions */}
          {(details?.trialSessionDate || (details?.companionCount && details.companionCount > 0)) && (
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-1.5">
              <div className="font-bold text-slate-800">البروفة والمرافقات</div>
              {details.trialSessionDate && (
                <div className="flex justify-between">
                  <span className="text-slate-500">موعد جلسة البروفة (Trial):</span>
                  <span className="font-semibold text-[#582F8E]">{details.trialSessionDate} ({details.trialSessionStatus === 'completed' ? 'تمت' : 'مجدولة'})</span>
                </div>
              )}
              {details.companionCount > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-500">عدد المرافقات:</span>
                  <span className="font-semibold text-slate-800">{details.companionCount} فرد (+{details.companionTotal} ج.م)</span>
                </div>
              )}
            </div>
          )}

          {/* Skin Type & Notes */}
          {details?.skinTypeNotes && (
            <div className="p-3 bg-amber-50/50 rounded-2xl border border-amber-200 text-amber-900 space-y-1">
              <div className="font-bold text-xs">ملاحظات نوع البشرة والتعليمات:</div>
              <p className="text-[11px] leading-relaxed">{details.skinTypeNotes}</p>
            </div>
          )}

          {/* Financial Breakdown */}
          <div className="p-3 bg-slate-900 text-white rounded-2xl space-y-2">
            <div className="font-bold text-purple-300 flex items-center justify-between">
              <span>البيان المالي للحجز</span>
              <span className="text-emerald-400 font-bold">{booking.totalAmount.toLocaleString()} ج.م</span>
            </div>
            <div className="flex justify-between text-[11px] text-slate-300 pt-1 border-t border-slate-800">
              <span>المسدد فعلياً (العربون):</span>
              <span className="text-emerald-400 font-bold">{booking.paidAmount.toLocaleString()} ج.م</span>
            </div>
            <div className="flex justify-between text-[11px] text-slate-300">
              <span>المتبقي للتحصيل:</span>
              <span className="text-amber-400 font-bold">{(booking.totalAmount - booking.paidAmount).toLocaleString()} ج.م</span>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-100 flex justify-between gap-2 bg-slate-50">
          {booking.status === 'confirmed' && onCancelBooking && (
            <Button
              variant="outline"
              onClick={() => {
                if (window.confirm('هل أنت متأكد من إلغاء هذا الحجز؟')) {
                  onCancelBooking(booking.id);
                  onClose();
                }
              }}
              className="text-rose-600 border-rose-200 hover:bg-rose-50"
            >
              إلغاء الحجز
            </Button>
          )}
          <Button variant="ghost" onClick={onClose} className="mr-auto">
            إغلاق
          </Button>
        </div>
      </div>
    </div>
  );
};
