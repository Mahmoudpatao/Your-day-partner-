import React, { useState } from 'react';
import {
  CalendarDays,
  Sparkles,
  User,
  Ruler,
  Scissors,
  Clock,
  CheckCircle,
  AlertTriangle,
  Receipt,
  CreditCard,
  RotateCcw,
} from 'lucide-react';
import { Drawer } from '../../../components/common/Drawer';
import { Button } from '../../../components/common/Button';
import { Booking } from '../../../types';
import { dressStorage } from '../services/dressStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { ReturnInspectionModal } from './ReturnInspectionModal';

interface DressBookingDetailsDrawerProps {
  booking: Booking | null;
  onClose: () => void;
  onOpenPayment?: (booking: Booking) => void;
  onUpdated?: () => void;
}

export const DressBookingDetailsDrawer: React.FC<DressBookingDetailsDrawerProps> = ({
  booking,
  onClose,
  onOpenPayment,
  onUpdated,
}) => {
  const { currency, hasPermission } = useAuth();
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);

  if (!booking || !booking.dressDetails) return null;

  const dressDetails = booking.dressDetails;
  const customers = storage.getCustomers();
  const customer = customers.find((c) => c.id === booking.customerId);
  const dress = dressStorage.getDressById(dressDetails.dressId);

  const remainingBalance = Math.max(0, booking.totalAmount - (booking.paidAmount || 0));

  return (
    <>
      <Drawer
        isOpen={!!booking}
        onClose={onClose}
        title={`عقد حجز فستان الزفاف [${booking.bookingNumber}]`}
        subtitle={`الفستان: ${dressDetails.dressName} | العروس: ${customer?.name || 'غير محدد'}`}
        width="lg"
      >
        <div className="space-y-6 text-xs text-[#1E293B]">
          {/* Status Bar */}
          <div className="p-4 rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between">
            <div>
              <span className="text-[11px] text-[#64748B] block">حالة العقد</span>
              <span className="font-bold text-sm text-[#582F8E]">{booking.status}</span>
            </div>
            <div>
              <span className="text-[11px] text-[#64748B] block">حالة الاسترجاع</span>
              <span className="font-bold text-xs px-2 py-0.5 rounded bg-purple-50 text-[#582F8E]">
                {dressDetails.returnStatus}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-[#64748B] block">السداد المالي</span>
              <span
                className={`font-bold text-xs px-2 py-0.5 rounded ${
                  booking.paymentStatus === 'paid'
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-amber-50 text-amber-700'
                }`}
              >
                {booking.paymentStatus}
              </span>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2E8F0]">
            {dressDetails.returnStatus === 'pending_return' && hasPermission('dress.manage_returns') && (
              <Button
                variant="primary"
                icon={<RotateCcw className="w-4 h-4" />}
                onClick={() => setIsReturnModalOpen(true)}
                className="flex-1"
              >
                فحص واسترجاع الفستان الآن
              </Button>
            )}
            {remainingBalance > 0 && hasPermission('record_payments') && onOpenPayment && (
              <Button
                variant="outline"
                icon={<CreditCard className="w-4 h-4 text-[#582F8E]" />}
                onClick={() => onOpenPayment(booking)}
              >
                سداد دفعة ({remainingBalance.toLocaleString()} {currency})
              </Button>
            )}
          </div>

          {/* Dress & Rental Period Overview */}
          <div className="p-4 rounded-[12px] bg-white border border-[#E2E8F0] space-y-3">
            <span className="font-bold text-sm text-[#1E293B] block">بيانات الفستان وفترة الإيجار</span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <span className="text-[11px] text-[#64748B] block">اسم الفستان والكود:</span>
                <span className="font-bold text-[#1E293B]">
                  {dressDetails.dressName} ({dressDetails.dressCode})
                </span>
              </div>
              <div>
                <span className="text-[11px] text-[#64748B] block">المقاس المعتمد:</span>
                <span className="font-extrabold text-[#582F8E]">{dressDetails.selectedSize}</span>
              </div>
              <div>
                <span className="text-[11px] text-[#64748B] block">التفصيل للمقاس الخاص:</span>
                <span className="font-bold text-[#1E293B]">
                  {dressDetails.isCustomFit ? 'نعم (قياس مخصص)' : 'مقاس قياسي'}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-[#64748B] block">تاريخ استلام الفستان:</span>
                <span className="font-bold text-emerald-700">{dressDetails.rentalStartDate}</span>
              </div>
              <div>
                <span className="text-[11px] text-[#64748B] block">تاريخ الإعادة المقرر:</span>
                <span className="font-bold text-amber-700">{dressDetails.rentalEndDate}</span>
              </div>
              <div>
                <span className="text-[11px] text-[#64748B] block">تاريخ الإعادة الفعلي:</span>
                <span className="font-bold text-[#1E293B]">
                  {dressDetails.actualReturnDate || 'قيد الاستخدام لدى العروس'}
                </span>
              </div>
            </div>

            {/* Custom Measurements */}
            {dressDetails.measurements && (
              <div className="pt-2 border-t border-[#F1F5F9] flex flex-wrap gap-2 text-[11px]">
                {dressDetails.measurements.bust && (
                  <span className="bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-1 rounded">
                    الصدر: <b>{dressDetails.measurements.bust} cm</b>
                  </span>
                )}
                {dressDetails.measurements.waist && (
                  <span className="bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-1 rounded">
                    الخصر: <b>{dressDetails.measurements.waist} cm</b>
                  </span>
                )}
                {dressDetails.measurements.hips && (
                  <span className="bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-1 rounded">
                    الأرداف: <b>{dressDetails.measurements.hips} cm</b>
                  </span>
                )}
                {dressDetails.measurements.length && (
                  <span className="bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-1 rounded">
                    الطول: <b>{dressDetails.measurements.length} cm</b>
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Alterations & Fitting Appointments */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 bg-[#F8FAFC] rounded-[10px] border border-[#E2E8F0] space-y-2">
              <span className="font-bold text-xs text-[#1E293B] flex items-center gap-1.5">
                <Scissors className="w-3.5 h-3.5 text-[#582F8E]" />
                التعديلات والخياطة
              </span>
              {dressDetails.alterationsDetails ? (
                <div className="space-y-1">
                  <span className="text-[#64748B] block">الأنواع:</span>
                  <span className="font-bold text-[#1E293B]">{dressDetails.alterationsDetails.types.join(' · ')}</span>
                  <p className="text-[#475569]">{dressDetails.alterationsDetails.description}</p>
                  <span className="text-[11px] font-semibold text-[#582F8E] block">
                    التكلفة: {dressDetails.alterationsDetails.cost.toLocaleString()} {currency}
                  </span>
                </div>
              ) : (
                <span className="text-[#64748B]">لا توجد تعديلات خياطة مخصصة.</span>
              )}
            </div>

            <div className="p-3 bg-[#F8FAFC] rounded-[10px] border border-[#E2E8F0] space-y-2">
              <span className="font-bold text-xs text-[#1E293B] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#582F8E]" />
                مواعيد البروفات
              </span>
              {dressDetails.fittingAppointmentDates && dressDetails.fittingAppointmentDates.length > 0 ? (
                <div className="space-y-1">
                  {dressDetails.fittingAppointmentDates.map((dt, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs font-bold text-[#582F8E]">
                      <span>البروفة {idx + 1}:</span>
                      <span>{dt}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <span className="text-[#64748B]">لم يتم تحديد مواعيد بروفات إضافية.</span>
              )}
            </div>
          </div>

          {/* Accessories Add-ons */}
          {dressDetails.selectedAccessories && dressDetails.selectedAccessories.length > 0 && (
            <div className="p-3 bg-white rounded-[10px] border border-[#E2E8F0] space-y-2">
              <span className="font-bold text-xs text-[#1E293B] block">الملحقات والإكسسوارات المسلمة للعروس</span>
              <div className="space-y-1">
                {dressDetails.selectedAccessories.map((acc, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs py-1 border-b border-[#F1F5F9] last:border-0">
                    <span className="font-semibold text-[#1E293B]">{acc.name}</span>
                    <span className="font-bold text-[#582F8E]">{acc.price.toLocaleString()} {currency}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Financial Breakdown */}
          <div className="p-4 rounded-[12px] bg-gradient-to-r from-purple-50 to-[#F8FAFC] border border-purple-200 space-y-3">
            <span className="font-bold text-sm text-[#1E293B] block">الملخص المالي والتحصيلات</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              <div className="bg-white p-2 rounded border border-[#E2E8F0]">
                <span className="text-[10px] text-[#64748B] block">إجمالي العقد</span>
                <span className="font-bold text-xs text-[#1E293B]">
                  {booking.totalAmount.toLocaleString()} {currency}
                </span>
              </div>
              <div className="bg-white p-2 rounded border border-[#E2E8F0]">
                <span className="text-[10px] text-[#64748B] block">المسدد حتى الآن</span>
                <span className="font-bold text-xs text-emerald-700">
                  {booking.paidAmount.toLocaleString()} {currency}
                </span>
              </div>
              <div className="bg-white p-2 rounded border border-[#E2E8F0]">
                <span className="text-[10px] text-[#64748B] block">المبلغ المتبقي</span>
                <span className="font-bold text-xs text-rose-700">
                  {remainingBalance.toLocaleString()} {currency}
                </span>
              </div>
              <div className="bg-white p-2 rounded border border-[#E2E8F0]">
                <span className="text-[10px] text-[#64748B] block">التأمين المسترد</span>
                <span className="font-bold text-xs text-[#582F8E]">
                  {dressDetails.depositAmount.toLocaleString()} {currency}
                </span>
              </div>
            </div>

            {/* Return Inspection Results if completed */}
            {dressDetails.returnStatus !== 'pending_return' && (
              <div className="p-3 bg-white rounded-[10px] border border-purple-200 space-y-1 text-xs">
                <span className="font-bold text-[#582F8E] block">تقرير استلام الفستان والتأمين:</span>
                <div className="flex items-center justify-between">
                  <span>حالة الفستان عند الاسترجاع:</span>
                  <span className="font-bold text-[#1E293B]">{dressDetails.conditionOnReturn}</span>
                </div>
                {dressDetails.damageNotes && (
                  <p className="text-amber-700 bg-amber-50 p-1.5 rounded">
                    ملاحظات التلف: {dressDetails.damageNotes}
                  </p>
                )}
                <div className="flex items-center justify-between font-bold text-emerald-700 pt-1 border-t border-[#E2E8F0]">
                  <span>المبلغ المسترد للعميل:</span>
                  <span>{dressDetails.depositRefundedAmount?.toLocaleString() || 0} {currency} ({dressDetails.depositRefundStatus})</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </Drawer>

      {/* Return Modal */}
      {isReturnModalOpen && (
        <ReturnInspectionModal
          isOpen={isReturnModalOpen}
          onClose={() => setIsReturnModalOpen(false)}
          booking={booking}
          onReturnProcessed={() => {
            if (onUpdated) onUpdated();
            onClose();
          }}
        />
      )}
    </>
  );
};
