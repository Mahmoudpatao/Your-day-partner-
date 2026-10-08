import React from 'react';
import {
  Calendar,
  Building2,
  Users,
  Clock,
  Heart,
  Receipt,
  CreditCard,
  Music,
  Utensils,
  Cake,
  Sparkles,
  MapPin,
  CheckCircle2,
  AlertCircle,
  X,
} from 'lucide-react';
import { Booking, Customer, Wedding, Invoice, Payment } from '../../../types';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { Drawer } from '../../../components/common/Drawer';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { Button } from '../../../components/common/Button';

interface HallBookingDetailsDrawerProps {
  booking: Booking | null;
  onClose: () => void;
  onOpenPayment?: (booking: Booking) => void;
}

export const HallBookingDetailsDrawer: React.FC<HallBookingDetailsDrawerProps> = ({
  booking,
  onClose,
  onOpenPayment,
}) => {
  const { currency, hasPermission } = useAuth();
  if (!booking) return null;

  const customer = storage.getCustomerById(booking.customerId);
  const weddings = storage.getWeddings(booking.customerId);
  const wedding = booking.weddingId ? storage.getWeddingById(booking.weddingId) : weddings[0];
  const invoices = storage.getInvoices(booking.businessId).filter((i) => i.bookingId === booking.id);
  const payments = storage.getPayments(booking.businessId).filter((p) => p.bookingId === booking.id);

  const remainingBalance = Math.max(0, booking.totalAmount - (booking.paidAmount || 0));

  return (
    <Drawer
      isOpen={!!booking}
      onClose={onClose}
      title={`تفاصيل حجز القاعة [${booking.bookingNumber}]`}
      width="lg"
    >
      <div className="space-y-5 text-xs text-[#1E293B]">
        {/* Status Header */}
        <div className="p-4 rounded-[14px] bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between">
          <div>
            <span className="text-[#64748B] block text-[11px]">حالة الحجز والتعاقد</span>
            <div className="mt-1 flex items-center gap-2">
              <StatusBadge status={booking.status} />
              <StatusBadge status={booking.paymentStatus} />
            </div>
          </div>

          <div className="text-start">
            <span className="text-[#64748B] block text-[11px]">إجمالي قيمة العقد</span>
            <span className="text-base font-black text-[#582F8E]">
              {booking.totalAmount.toLocaleString()} {currency}
            </span>
          </div>
        </div>

        {/* Wedding & Bride/Groom Info */}
        <div className="p-4 rounded-[14px] bg-white border border-[#E2E8F0] space-y-2">
          <span className="font-bold text-xs text-[#582F8E] flex items-center gap-1.5 pb-2 border-b border-slate-100">
            <Heart className="w-4 h-4" />
            بيانات العروسين والزفاف
          </span>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <span className="text-[#64748B] block text-[11px]">اسم العريس:</span>
              <span className="font-bold text-sm text-[#1E293B]">
                {wedding?.groomName || customer?.groomName || customer?.name}
              </span>
            </div>
            <div>
              <span className="text-[#64748B] block text-[11px]">اسم العروس:</span>
              <span className="font-bold text-sm text-[#1E293B]">
                {wedding?.brideName || customer?.brideName || 'العروس الكريمة'}
              </span>
            </div>
            <div>
              <span className="text-[#64748B] block text-[11px]">رقم هاتف العميل:</span>
              <span className="font-bold font-mono text-[#1E293B]">{customer?.phone}</span>
            </div>
            <div>
              <span className="text-[#64748B] block text-[11px]">معرف الزفاف / العميل:</span>
              <span className="font-mono text-[#64748B]">{wedding?.id || customer?.id}</span>
            </div>
          </div>
        </div>

        {/* Hall & Schedule */}
        <div className="p-4 rounded-[14px] bg-white border border-[#E2E8F0] space-y-2">
          <span className="font-bold text-xs text-[#582F8E] flex items-center gap-1.5 pb-2 border-b border-slate-100">
            <Building2 className="w-4 h-4" />
            القاعة وموعد المناسبة
          </span>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <span className="text-[#64748B] block text-[11px]">القاعة المحجوزة:</span>
              <span className="font-bold text-sm text-[#1E293B]">
                {booking.hallDetails?.hallName || 'القاعة الملكية الكبرى'}
              </span>
            </div>
            <div>
              <span className="text-[#64748B] block text-[11px]">تاريخ الحفل:</span>
              <span className="font-bold text-sm text-[#582F8E] flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                {booking.eventDate}
              </span>
            </div>
            <div>
              <span className="text-[#64748B] block text-[11px]">التوقيت:</span>
              <span className="font-semibold text-[#1E293B] flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#64748B]" />
                من {booking.startTime || '18:00'} حتى {booking.endTime || '02:00'}
              </span>
            </div>
            <div>
              <span className="text-[#64748B] block text-[11px]">عدد الضيوف المعتمد:</span>
              <span className="font-bold text-[#1E293B] flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-[#582F8E]" />
                {booking.hallDetails?.guestCount || 300} ضيف
              </span>
            </div>
          </div>
        </div>

        {/* Package & Inclusions */}
        {booking.hallDetails && (
          <div className="p-4 rounded-[14px] bg-white border border-[#E2E8F0] space-y-2.5">
            <span className="font-bold text-xs text-[#582F8E] flex items-center gap-1.5 pb-2 border-b border-slate-100">
              <Sparkles className="w-4 h-4" />
              الباقة والضيافة والتجهيزات المختارة
            </span>

            {booking.hallDetails.packageName && (
              <div className="flex items-center justify-between p-2 rounded-[8px] bg-purple-50/60 border border-purple-100">
                <span className="font-bold text-[#582F8E]">الباقة الشاملة:</span>
                <span className="font-bold text-[#1E293B]">{booking.hallDetails.packageName}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              {booking.hallDetails.menuName && (
                <div className="p-2 rounded-[8px] bg-slate-50 border border-slate-200">
                  <span className="text-[#64748B] flex items-center gap-1 mb-0.5">
                    <Utensils className="w-3 h-3 text-[#582F8E]" />
                    بوفيه الطعام:
                  </span>
                  <span className="font-bold text-[#1E293B]">{booking.hallDetails.menuName}</span>
                </div>
              )}

              {booking.hallDetails.cakeName && (
                <div className="p-2 rounded-[8px] bg-slate-50 border border-slate-200">
                  <span className="text-[#64748B] flex items-center gap-1 mb-0.5">
                    <Cake className="w-3 h-3 text-[#582F8E]" />
                    تورتة الزفاف:
                  </span>
                  <span className="font-bold text-[#1E293B]">{booking.hallDetails.cakeName}</span>
                </div>
              )}

              {booking.hallDetails.decorationName && (
                <div className="p-2 rounded-[8px] bg-slate-50 border border-slate-200">
                  <span className="text-[#64748B] flex items-center gap-1 mb-0.5">
                    <Sparkles className="w-3 h-3 text-[#582F8E]" />
                    الكوشة والمسرح:
                  </span>
                  <span className="font-bold text-[#1E293B]">{booking.hallDetails.decorationName}</span>
                </div>
              )}

              {booking.hallDetails.entertainmentNames && booking.hallDetails.entertainmentNames.length > 0 && (
                <div className="p-2 rounded-[8px] bg-slate-50 border border-slate-200 col-span-2">
                  <span className="text-[#64748B] flex items-center gap-1 mb-0.5">
                    <Music className="w-3 h-3 text-[#582F8E]" />
                    الفقرات الفنية والزفات:
                  </span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {booking.hallDetails.entertainmentNames.map((name, idx) => (
                      <span
                        key={idx}
                        className="bg-white px-2 py-0.5 rounded text-[10px] font-bold text-[#582F8E] border border-purple-200"
                      >
                        {name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Song Requests */}
        {booking.hallDetails?.songRequests && (
          <div className="p-4 rounded-[14px] bg-white border border-[#E2E8F0] space-y-2">
            <span className="font-bold text-xs text-[#582F8E] flex items-center gap-1.5 pb-2 border-b border-slate-100">
              <Music className="w-4 h-4" />
              أغاني الزفة والرقصة الأولى (Song Requests)
            </span>

            <div className="space-y-1.5 text-xs">
              {booking.hallDetails.songRequests.entranceSong && (
                <div className="flex justify-between p-1.5 rounded bg-slate-50">
                  <span className="text-[#64748B]">زفة الدخول:</span>
                  <span className="font-bold text-[#1E293B]">{booking.hallDetails.songRequests.entranceSong}</span>
                </div>
              )}
              {booking.hallDetails.songRequests.firstDanceSong && (
                <div className="flex justify-between p-1.5 rounded bg-slate-50">
                  <span className="text-[#64748B]">أغنية السلو (First Dance):</span>
                  <span className="font-bold text-[#1E293B]">{booking.hallDetails.songRequests.firstDanceSong}</span>
                </div>
              )}
              {booking.hallDetails.songRequests.cakeSong && (
                <div className="flex justify-between p-1.5 rounded bg-slate-50">
                  <span className="text-[#64748B]">أغنية تقطيع التورتة:</span>
                  <span className="font-bold text-[#1E293B]">{booking.hallDetails.songRequests.cakeSong}</span>
                </div>
              )}
              {booking.hallDetails.songRequests.specialNotes && (
                <p className="text-[11px] text-[#64748B] pt-1">
                  <span className="font-bold">تعليمات الدي جي: </span>
                  {booking.hallDetails.songRequests.specialNotes}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Financial Summary & Payments */}
        <div className="p-4 rounded-[14px] bg-slate-50 border border-[#E2E8F0] space-y-2">
          <span className="font-bold text-xs text-[#1E293B] block pb-2 border-b border-slate-200">
            الملخص المالي والمدفوعات
          </span>

          <div className="grid grid-cols-3 gap-2 text-center pt-1">
            <div className="p-2 rounded-[8px] bg-white border border-[#E2E8F0]">
              <span className="text-[10px] text-[#64748B] block">إجمالي التعاقد</span>
              <span className="font-black text-xs text-[#1E293B]">
                {booking.totalAmount.toLocaleString()} {currency}
              </span>
            </div>
            <div className="p-2 rounded-[8px] bg-white border border-emerald-200">
              <span className="text-[10px] text-emerald-700 block">المسدد فعلياً</span>
              <span className="font-black text-xs text-emerald-700">
                {(booking.paidAmount || 0).toLocaleString()} {currency}
              </span>
            </div>
            <div className="p-2 rounded-[8px] bg-white border border-amber-200">
              <span className="text-[10px] text-amber-800 block">المتبقي</span>
              <span className="font-black text-xs text-amber-800">
                {remainingBalance.toLocaleString()} {currency}
              </span>
            </div>
          </div>

          {payments.length > 0 && (
            <div className="mt-3 pt-2 border-t border-slate-200 space-y-1">
              <span className="text-[11px] font-bold text-[#64748B] block">سجل المدفوعات المسجلة:</span>
              {payments.map((p) => (
                <div key={p.id} className="flex justify-between items-center p-2 rounded bg-white border border-slate-100 text-[11px]">
                  <span>{p.paymentNumber} ({p.paymentMethod})</span>
                  <span className="font-bold text-emerald-600">{p.amount.toLocaleString()} {currency}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between pt-2">
          <Button variant="ghost" onClick={onClose}>
            إغلاق النافذة
          </Button>

          {remainingBalance > 0 && onOpenPayment && hasPermission('record_payments') && (
            <Button
              variant="primary"
              icon={<CreditCard className="w-4 h-4" />}
              onClick={() => onOpenPayment(booking)}
            >
              تسجيل دفعة جديدة ({remainingBalance.toLocaleString()} {currency})
            </Button>
          )}
        </div>
      </div>
    </Drawer>
  );
};
