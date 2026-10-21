import React, { useState } from 'react';
import { ShieldAlert, CheckCircle, AlertTriangle, Sparkles, RefreshCw } from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { DressReturnCondition, DressReturnRecord, DressReturnStatus } from '../types';
import { dressStorage } from '../services/dressStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { Booking } from '../../../types';

interface ReturnInspectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  booking: Booking;
  onReturnProcessed: () => void;
}

export const ReturnInspectionModal: React.FC<ReturnInspectionModalProps> = ({
  isOpen,
  onClose,
  booking,
  onReturnProcessed,
}) => {
  const { currentBusiness, currency, currentUser, hasPermission } = useAuth();

  const dressDetails = booking.dressDetails;
  const depositAmount = dressDetails?.depositAmount || 5000;
  const expectedReturnDate = dressDetails?.rentalEndDate || dressDetails?.expectedReturnDate || booking.eventDate;

  const todayStr = new Date().toISOString().split('T')[0];
  const [actualReturnDate, setActualReturnDate] = useState(todayStr);
  const [condition, setCondition] = useState<DressReturnCondition>('perfect');
  const [cleaningStatus, setCleaningStatus] = useState<'not_needed' | 'in_cleaning' | 'completed'>('in_cleaning');
  const [damageNotes, setDamageNotes] = useState('');
  const [missingAccessoryNotes, setMissingAccessoryNotes] = useState('');

  // Fees
  const [lateFee, setLateFee] = useState('0');
  const [damageFee, setDamageFee] = useState('0');
  const [cleaningFee, setCleaningFee] = useState('0');

  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Calculate late days
  const lateDays = Math.max(
    0,
    Math.round(
      (new Date(actualReturnDate).getTime() - new Date(expectedReturnDate).getTime()) /
        (1000 * 60 * 60 * 24)
    )
  );

  const totalDeductions = (Number(lateFee) || 0) + (Number(damageFee) || 0) + (Number(cleaningFee) || 0);
  const depositRefundAmount = Math.max(0, depositAmount - totalDeductions);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasPermission('dress.manage_returns')) {
      setErrorMsg('غير مصرح لك بتسجيل مرتجعات وفحص فساتين الزفاف (صلاحية dress.manage_returns مطلوبة).');
      return;
    }
    if (!dressDetails?.dressId) {
      setErrorMsg('بيانات الفستان غير مكتملة في هذا العقد.');
      return;
    }
    if (!currentBusiness?.id) {
      setErrorMsg('سياق المنشأة غير متوفر. لا يمكن حفظ سجل الاسترجاع.');
      return;
    }

    let returnStatus: DressReturnStatus = 'returned';
    if (condition === 'damaged' || condition === 'torn') {
      returnStatus = 'damaged';
    } else if (lateDays > 0 && !damageFee) {
      returnStatus = 'late';
    } else if (cleaningStatus === 'in_cleaning') {
      returnStatus = 'cleaning';
    } else {
      returnStatus = 'ready_again';
    }

    const returnRecord: DressReturnRecord = {
      id: 'ret_' + Date.now(),
      businessId: currentBusiness.id,
      branchId: booking.branchId,
      bookingId: booking.id,
      dressId: dressDetails.dressId,
      customerId: booking.customerId,
      expectedReturnDate,
      actualReturnDate,
      returnStatus,
      condition,
      damageNotes,
      missingAccessoryNotes,
      cleaningStatus,
      lateDays,
      lateFee: Number(lateFee) || 0,
      damageFee: Number(damageFee) || 0,
      cleaningFee: Number(cleaningFee) || 0,
      additionalChargesTotal: totalDeductions,
      depositAmount,
      depositRefundedAmount: depositRefundAmount,
      depositRefundStatus:
        depositRefundAmount >= depositAmount
          ? 'fully_refunded'
          : depositRefundAmount > 0
          ? 'partially_refunded'
          : 'forfeited',
      inspectedByEmployeeId: currentUser?.id,
      createdAt: new Date().toISOString(),
    };

    dressStorage.saveReturn(returnRecord);

    // Update Core booking dressDetails return information
    const updatedBooking: Booking = {
      ...booking,
      status: 'completed',
      dressDetails: {
        ...dressDetails,
        returnStatus,
        actualReturnDate,
        conditionOnReturn: condition,
        damageNotes,
        lateFee: Number(lateFee) || 0,
        damageFee: Number(damageFee) || 0,
        cleaningFee: Number(cleaningFee) || 0,
        additionalChargesTotal: totalDeductions,
        depositRefundedAmount: depositRefundAmount,
        depositRefundStatus: returnRecord.depositRefundStatus,
      },
    };
    storage.saveBooking(updatedBooking);

    setSuccessMsg('تم اعتماد فحص واسترجاع فستان الزفاف وتسوية التأمين بنجاح!');
    setTimeout(() => {
      onReturnProcessed();
      onClose();
    }, 1200);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`فحص واسترجاع فستان الزفاف [${booking.bookingNumber}]`}
      subtitle={`الفستان: ${dressDetails?.dressName || '-'} | العميل: ${booking.customerId}`}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-5 text-xs text-[#1E293B]">
        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-[10px] text-rose-800 flex items-center gap-2 font-semibold">
            <ShieldAlert className="w-4 h-4 text-rose-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-[10px] text-emerald-800 flex items-center gap-2 font-semibold">
            <CheckCircle className="w-4 h-4 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Return Dates Check */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#F8FAFC] p-3 rounded-[12px] border border-[#E2E8F0]">
          <div>
            <span className="text-[11px] text-[#64748B] block">تاريخ الإعادة المتفق عليه</span>
            <span className="font-bold text-xs text-[#1E293B]">{expectedReturnDate}</span>
          </div>
          <div>
            <Input
              label="تاريخ الإعادة الفعلي للأتيليه *"
              type="date"
              value={actualReturnDate}
              onChange={(e) => setActualReturnDate(e.target.value)}
              required
            />
          </div>
          {lateDays > 0 && (
            <div className="sm:col-span-2 text-rose-700 bg-rose-50 p-2 rounded text-[11px] font-bold flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>تأخير بمقدار ({lateDays}) يوم عن موعد الإرجاع المقرر!</span>
            </div>
          )}
        </div>

        {/* Condition Assessment */}
        <div className="space-y-3">
          <span className="font-bold text-sm text-[#1E293B] block">معاينة حالة الفستان عند الاستلام</span>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="حالة الفستان والأقمشة *"
              value={condition}
              onChange={(e) => setCondition(e.target.value as DressReturnCondition)}
              options={[
                { value: 'perfect', label: 'حالة ممتازة وخالٍ من العيوب (Perfect)' },
                { value: 'minor_wear', label: 'استخدام طبيعي بسيط (Minor Wear)' },
                { value: 'stained', label: 'بقع تستدعي دراي كلين متخصص (Stained)' },
                { value: 'torn', label: 'تمزق في الدانتيل أو التول (Torn)' },
                { value: 'damaged', label: 'تلف يحتاج صيانة وإصلاح كوتور (Damaged)' },
                { value: 'missing_items', label: 'فقدان إكسسوار أو طرحة (Missing Items)' },
              ]}
              required
            />

            <Select
              label="حالة التنظيف والتعقيم المطلوب *"
              value={cleaningStatus}
              onChange={(e) => setCleaningStatus(e.target.value as DressReturnRecord['cleaningStatus'])}
              options={[
                { value: 'in_cleaning', label: 'إرسال للتنظيف الجاف والتعقيم (موصى به)' },
                { value: 'not_needed', label: 'لا يحتاج تنظيف (جاهز فوراً)' },
                { value: 'completed', label: 'تم التنظيف مسبقاً' },
              ]}
            />
          </div>

          <Textarea
            label="ملاحظات المعاينة الفنية وأماكن البقع أو التلف إن وجدت"
            value={damageNotes}
            onChange={(e) => setDamageNotes(e.target.value)}
            placeholder="مثال: بقعة عصير في الحاشية السفلية، أو فك خياطة سحاب الظهر..."
            rows={2}
          />

          <Input
            label="ملاحظات الملحقات والإكسسوارات المفقودة أو التالفة"
            value={missingAccessoryNotes}
            onChange={(e) => setMissingAccessoryNotes(e.target.value)}
            placeholder="مثال: تم تسليم الطرحة والجيبونة كاملة بدون تلف"
          />
        </div>

        {/* Financial Adjustments & Security Deposit */}
        <div className="p-4 rounded-[12px] bg-gradient-to-r from-purple-50 to-[#F8FAFC] border border-purple-200 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-sm text-[#1E293B]">تسوية مبلغ التأمين المسترد</span>
            <span className="text-xs font-bold text-[#582F8E] bg-white px-2 py-0.5 rounded shadow-xs">
              التأمين الأصلي: {depositAmount.toLocaleString()} {currency}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label={`غرامة التأخير (${currency})`}
              type="number"
              value={lateFee}
              onChange={(e) => setLateFee(e.target.value)}
              placeholder="0"
            />
            <Input
              label={`رسوم إصلاح التلف (${currency})`}
              type="number"
              value={damageFee}
              onChange={(e) => setDamageFee(e.target.value)}
              placeholder="0"
            />
            <Input
              label={`رسوم التنظيف الإضافي (${currency})`}
              type="number"
              value={cleaningFee}
              onChange={(e) => setCleaningFee(e.target.value)}
              placeholder="0"
            />
          </div>

          <div className="pt-2 border-t border-purple-200 flex items-center justify-between font-bold text-xs">
            <span className="text-rose-700">
              إجمالي الاستقطاعات: {totalDeductions.toLocaleString()} {currency}
            </span>
            <span className="text-emerald-700 bg-emerald-50 px-3 py-1 rounded-[8px] text-sm">
              المبلغ المسترد للعميل الآن: {depositRefundAmount.toLocaleString()} {currency}
            </span>
          </div>
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary">
            اعتماد الاسترجاع وتسوية التأمين
          </Button>
        </div>
      </form>
    </Modal>
  );
};
