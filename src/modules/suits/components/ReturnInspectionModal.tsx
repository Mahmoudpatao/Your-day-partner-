import React, { useState } from 'react';
import { ShieldAlert, CheckCircle, AlertTriangle, Sparkles, RefreshCw, RotateCcw } from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { SuitReturnCondition, SuitReturnRecord, SuitReturnStatus } from '../types';
import { suitStorage } from '../services/suitStorage';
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

  const suitDetails = booking.suitDetails;
  const depositAmount = suitDetails?.depositAmount || 4000;
  const expectedReturnDate = suitDetails?.rentalEndDate || suitDetails?.expectedReturnDate || booking.eventDate;

  const todayStr = new Date().toISOString().split('T')[0];
  const [actualReturnDate, setActualReturnDate] = useState(todayStr);
  const [condition, setCondition] = useState<SuitReturnCondition>('perfect');
  const [cleaningStatus, setCleaningStatus] = useState<'not_needed' | 'in_cleaning' | 'completed'>('in_cleaning');
  const [repairStatus, setRepairStatus] = useState<'not_needed' | 'in_repair' | 'completed'>('not_needed');
  const [damageNotes, setDamageNotes] = useState('');
  const [missingAccessoryNotes, setMissingAccessoryNotes] = useState('');

  // Charges
  const [lateFee, setLateFee] = useState('0');
  const [damageFee, setDamageFee] = useState('0');
  const [cleaningFee, setCleaningFee] = useState('0');
  const [repairFee, setRepairFee] = useState('0');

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

  const totalDeductions =
    (Number(lateFee) || 0) +
    (Number(damageFee) || 0) +
    (Number(cleaningFee) || 0) +
    (Number(repairFee) || 0);

  const depositRefundAmount = Math.max(0, depositAmount - totalDeductions);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasPermission('suit.manage_returns')) {
      setErrorMsg('غير مصرح لك بتسجيل مرتجعات وفحص بدلات العريس (صلاحية suit.manage_returns مطلوبة).');
      return;
    }
    if (!suitDetails?.suitId) {
      setErrorMsg('بيانات البدلة غير مكتملة في هذا العقد.');
      return;
    }

    if (!currentBusiness?.id) {
      setErrorMsg('سياق المنشأة غير محدد، يرجى اختيار المنشأة أولاً.');
      return;
    }

    let returnStatus: SuitReturnStatus = 'returned';
    if (condition === 'damaged' || condition === 'torn' || repairStatus === 'in_repair') {
      returnStatus = 'damaged';
    } else if (cleaningStatus === 'in_cleaning') {
      returnStatus = 'cleaning';
    } else {
      returnStatus = 'ready_again';
    }

    const returnRecord: SuitReturnRecord = {
      id: 'ret_suit_' + Date.now(),
      businessId: currentBusiness.id,
      branchId: booking.branchId,
      bookingId: booking.id,
      suitId: suitDetails.suitId,
      customerId: booking.customerId,
      expectedReturnDate,
      actualReturnDate,
      returnStatus,
      condition,
      damageNotes,
      cleaningStatus,
      repairStatus,
      lateDays,
      lateCharge: Number(lateFee) || 0,
      damageCharge: Number(damageFee) || 0,
      cleaningCharge: Number(cleaningFee) || 0,
      repairCharge: Number(repairFee) || 0,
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

    suitStorage.saveReturn(returnRecord);

    // Update Core booking suitDetails return information
    const updatedBooking: Booking = {
      ...booking,
      status: 'completed',
      suitDetails: {
        ...suitDetails,
        returnStatus,
        actualReturnDate,
        conditionOnReturn: condition,
        damageNotes: damageNotes || missingAccessoryNotes,
        lateDays,
        lateCharge: Number(lateFee) || 0,
        damageCharge: Number(damageFee) || 0,
        cleaningCharge: Number(cleaningFee) || 0,
        repairCharge: Number(repairFee) || 0,
        additionalChargesTotal: totalDeductions,
        depositRefundedAmount: depositRefundAmount,
        depositRefundStatus:
          depositRefundAmount >= depositAmount
            ? 'fully_refunded'
            : depositRefundAmount > 0
            ? 'partially_refunded'
            : 'forfeited',
      },
    };

    try {
      storage.saveBooking(updatedBooking);

      setSuccessMsg('تم تسجيل فحص واسترجاع بدلة العريس واعتماد تسوية التأمين بنجاح!');
      setTimeout(() => {
        onReturnProcessed();
        onClose();
      }, 1000);
    } catch (err: any) {
      setErrorMsg(err.message || 'حدث خطأ أثناء حفظ فحص الاسترجاع.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="فحص واسترجاع بدلة العريس وتسوية التأمين"
      subtitle={`عقد رقم [${booking.bookingNumber}] · البدلة: ${suitDetails?.suitName} (${suitDetails?.suitCode})`}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs text-[#1E293B]">
        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-[10px] text-rose-700 font-semibold flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-[10px] text-emerald-700 font-semibold flex items-center gap-2">
            <CheckCircle className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Return Dates Check */}
        <div className="p-3 bg-[#F8FAFC] rounded-[12px] border border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <span className="text-[10px] text-[#64748B] block">تاريخ الإعادة المتفق عليه في العقد:</span>
            <span className="font-mono font-bold text-xs text-[#1E293B]">{expectedReturnDate}</span>
          </div>

          <Input
            label="تاريخ الإعادة الفعلي للأتيليه *"
            type="date"
            value={actualReturnDate}
            onChange={(e) => {
              setActualReturnDate(e.target.value);
              const diff = Math.max(
                0,
                Math.round(
                  (new Date(e.target.value).getTime() - new Date(expectedReturnDate).getTime()) /
                    (1000 * 60 * 60 * 24)
                )
              );
              if (diff > 0) {
                setLateFee((diff * 500).toString()); // 500 EGP per day delay
              } else {
                setLateFee('0');
              }
            }}
            required
          />
        </div>

        {lateDays > 0 && (
          <div className="p-3 bg-amber-50 border border-amber-300 rounded-[10px] text-amber-800 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
            <span className="font-semibold text-xs">
              تأخير بمقدار ({lateDays}) يوم عن الموعد المحدد. تم احتساب غرامة تأخير تقديرية بقيمة ({lateDays * 500} {currency}).
            </span>
          </div>
        )}

        {/* Condition & Status */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Select
            label="حالة فحص البدلة عند الاستلام *"
            value={condition}
            onChange={(e) => setCondition(e.target.value as SuitReturnCondition)}
            options={[
              { value: 'perfect', label: 'حالة ممتازة ومثالية (Perfect)' },
              { value: 'minor_wear', label: 'استخدام خفيف طبيعي (تحتاج كي فقط)' },
              { value: 'stained', label: 'بقع تستدعي تنظيف متخصص' },
              { value: 'torn', label: 'تمزق في البطانة أو القماش' },
              { value: 'damaged', label: 'تلف يحتاج خصم من التأمين' },
              { value: 'missing_items', label: 'ملحق أو إكسسوار مفقود' },
            ]}
            required
          />

          <Select
            label="حالة التنظيف والتعقيم *"
            value={cleaningStatus}
            onChange={(e) => setCleaningStatus(e.target.value as any)}
            options={[
              { value: 'in_cleaning', label: 'إرسال للمغسلة للتنظيف الجاف' },
              { value: 'completed', label: 'تم التنظيف ومعقمة وجاهزة' },
              { value: 'not_needed', label: 'لا تحتاج تنظيف إضافي' },
            ]}
            required
          />

          <Select
            label="حالة الصيانة والترميم *"
            value={repairStatus}
            onChange={(e) => setRepairStatus(e.target.value as any)}
            options={[
              { value: 'not_needed', label: 'لا تحتاج صيانة' },
              { value: 'in_repair', label: 'إرسال للترزي للصيانة' },
              { value: 'completed', label: 'تمت الصيانة بنجاح' },
            ]}
            required
          />
        </div>

        {/* Charges Inputs */}
        <div className="p-3 bg-rose-50/50 rounded-[12px] border border-rose-100 space-y-2">
          <span className="font-bold text-xs text-[#1E293B] block">
            الرسوم والغرامات المقتطعة من التأمين المسترد ({currency}):
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <Input
              label="غرامة التأخير"
              type="number"
              value={lateFee}
              onChange={(e) => setLateFee(e.target.value)}
            />
            <Input
              label="رسوم التلفيات"
              type="number"
              value={damageFee}
              onChange={(e) => setDamageFee(e.target.value)}
            />
            <Input
              label="تنظيف إضافي"
              type="number"
              value={cleaningFee}
              onChange={(e) => setCleaningFee(e.target.value)}
            />
            <Input
              label="تكلفة إصلاح"
              type="number"
              value={repairFee}
              onChange={(e) => setRepairFee(e.target.value)}
            />
          </div>
        </div>

        {/* Security Deposit Settlement Summary */}
        <div className="p-3 bg-[#F8FAFC] rounded-[12px] border border-[#E2E8F0] space-y-1.5 text-xs">
          <div className="flex justify-between text-[#64748B]">
            <span>قيمة التأمين المسترد في العقد (Security Deposit):</span>
            <span className="font-bold text-[#1E293B]">{depositAmount.toLocaleString()} {currency}</span>
          </div>
          <div className="flex justify-between text-rose-700">
            <span>إجمالي الاستقطاعات والغرامات:</span>
            <span className="font-bold">- {totalDeductions.toLocaleString()} {currency}</span>
          </div>
          <div className="flex justify-between text-sm font-extrabold text-emerald-800 pt-1.5 border-t border-[#E2E8F0]">
            <span>صافي المبلغ المسترد للعريس:</span>
            <span>{depositRefundAmount.toLocaleString()} {currency}</span>
          </div>
        </div>

        <Textarea
          label="ملاحظات الفحص وتقرير الاستلام"
          value={damageNotes}
          onChange={(e) => setDamageNotes(e.target.value)}
          placeholder="اكتب ملاحظات فحص البدلة، الأزرار، السحاب، وحالة قماش البنطلون والجاكيت..."
          rows={2}
        />

        <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-end gap-2">
          <Button variant="outline" type="button" onClick={onClose}>
            إلغاء
          </Button>
          <Button variant="primary" type="submit" icon={<CheckCircle className="w-4 h-4" />}>
            اعتماد الاسترجاع وتسوية التأمين
          </Button>
        </div>
      </form>
    </Modal>
  );
};
