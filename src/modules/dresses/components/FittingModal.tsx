import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { DressFitting, FittingStatus } from '../types';
import { dressStorage } from '../services/dressStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';

interface FittingModalProps {
  isOpen: boolean;
  onClose: () => void;
  fittingToEdit?: DressFitting | null;
  preselectedDressId?: string;
  onSaved: () => void;
}

const STAGE_OPTIONS = [
  { value: 'first_look', label: 'المعاينة الأولية والاختيار (First Look)' },
  { value: 'initial_measurements', label: 'أخذ القياسات والتعديلات الأولى' },
  { value: 'secondary_fit', label: 'بروفة المتابعة والتدقيق (Secondary Fit)' },
  { value: 'final_trial', label: 'البروفة النهائية والتجربة الكاملة' },
  { value: 'delivery_pickup', label: 'التسليم النهائي واستلام الفستان' },
];

const STATUS_OPTIONS: { value: FittingStatus; label: string }[] = [
  { value: 'scheduled', label: 'مجدول (Scheduled)' },
  { value: 'completed', label: 'مكتمل بنجاح (Completed)' },
  { value: 'requires_alteration', label: 'يحتاج تعديلات خياطة إضافية' },
  { value: 'rescheduled', label: 'معاد جدولته (Rescheduled)' },
  { value: 'cancelled', label: 'ملغي (Cancelled)' },
];

export const FittingModal: React.FC<FittingModalProps> = ({
  isOpen,
  onClose,
  fittingToEdit,
  preselectedDressId,
  onSaved,
}) => {
  const { currentProvider, currentBusiness, currentBranch, hasPermission } = useAuth();
  const [errorMsg, setErrorMsg] = useState('');

  const dresses = dressStorage.getDresses(currentBusiness?.id);
  const customers = storage.getCustomers(currentProvider?.id);
  const employees = storage.getEmployees(currentProvider?.id);
  const branches = storage.getBranches(currentBusiness?.id);

  const [customerId, setCustomerId] = useState('');
  const [dressId, setDressId] = useState('');
  const [branchId, setBranchId] = useState('');
  const [fittingDate, setFittingDate] = useState('');
  const [fittingTime, setFittingTime] = useState('16:00');
  const [fittingStage, setFittingStage] = useState<any>('initial_measurements');
  const [assignedEmployeeId, setAssignedEmployeeId] = useState('');
  const [status, setStatus] = useState<FittingStatus>('scheduled');
  const [nextFittingDate, setNextFittingDate] = useState('');
  const [fittingNotes, setFittingNotes] = useState('');

  // Measurements
  const [bust, setBust] = useState('');
  const [waist, setWaist] = useState('');
  const [hips, setHips] = useState('');
  const [length, setLength] = useState('');

  useEffect(() => {
    if (fittingToEdit) {
      setCustomerId(fittingToEdit.customerId);
      setDressId(fittingToEdit.dressId);
      setBranchId(fittingToEdit.branchId);
      setFittingDate(fittingToEdit.fittingDate);
      setFittingTime(fittingToEdit.fittingTime || '16:00');
      setFittingStage(fittingToEdit.fittingStage);
      setAssignedEmployeeId(fittingToEdit.assignedEmployeeId);
      setStatus(fittingToEdit.status);
      setNextFittingDate(fittingToEdit.nextFittingDate || '');
      setFittingNotes(fittingToEdit.fittingNotes || '');
      setBust(fittingToEdit.measurements?.bust?.toString() || '');
      setWaist(fittingToEdit.measurements?.waist?.toString() || '');
      setHips(fittingToEdit.measurements?.hips?.toString() || '');
      setLength(fittingToEdit.measurements?.length?.toString() || '');
    } else {
      setCustomerId(customers[0]?.id || '');
      setDressId(preselectedDressId || dresses[0]?.id || '');
      setBranchId(branches[0]?.id || '');
      const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      setFittingDate(tomorrow);
      setFittingTime('16:00');
      setFittingStage('initial_measurements');
      setAssignedEmployeeId(employees[0]?.id || '');
      setStatus('scheduled');
      setNextFittingDate('');
      setFittingNotes('');
      setBust('90');
      setWaist('68');
      setHips('98');
      setLength('158');
    }
  }, [fittingToEdit, preselectedDressId, isOpen, customers, dresses, branches, employees]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasPermission('dress.manage_fittings')) {
      setErrorMsg('غير مصرح لك بجدولة أو تعديل مواعيد البروفات (صلاحية dress.manage_fittings مطلوبة).');
      return;
    }
    if (!currentBusiness?.id) {
      setErrorMsg('سياق المنشأة غير متوفر. لا يمكن حفظ موعد البروفة.');
      return;
    }
    const resolvedBranchId =
      branchId ||
      (currentBranch?.id !== 'all' ? currentBranch?.id : undefined) ||
      branches[0]?.id;
    if (!resolvedBranchId) {
      setErrorMsg('يرجى تحديد فرع الأتيليه التابع له موعد البروفة.');
      return;
    }
    if (!customerId || !dressId || !fittingDate) return;

    const fittingData: DressFitting = {
      id: fittingToEdit ? fittingToEdit.id : 'fit_' + Date.now(),
      businessId: currentBusiness.id,
      branchId: resolvedBranchId,
      customerId,
      dressId,
      fittingDate,
      fittingTime,
      fittingStage,
      measurements: {
        bust: bust ? Number(bust) : undefined,
        waist: waist ? Number(waist) : undefined,
        hips: hips ? Number(hips) : undefined,
        length: length ? Number(length) : undefined,
      },
      fittingNotes,
      alterationRequirements: [],
      status,
      assignedEmployeeId: assignedEmployeeId || employees[0]?.id || 'usr_employee_1',
      nextFittingDate: nextFittingDate || undefined,
      createdAt: fittingToEdit ? fittingToEdit.createdAt : new Date().toISOString(),
    };

    dressStorage.saveFitting(fittingData);
    onSaved();
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={fittingToEdit ? 'تعديل موعد البروفة' : 'حجز موعد بروفة فستان جديد'}
      subtitle="تحديد وقت البروفة، القياسات، والمسؤولة عن تجهيز العروس"
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs text-[#1E293B]">
        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-[10px] text-rose-700 font-semibold">
            {errorMsg}
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select
            label="العروس / العميل *"
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
            options={customers.map((c) => ({ value: c.id, label: `${c.name} (${c.phone})` }))}
            required
          />
          <Select
            label="فستان الزفاف *"
            value={dressId}
            onChange={(e) => setDressId(e.target.value)}
            options={dresses.map((d) => ({ value: d.id, label: `${d.name} [${d.code}]` }))}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label="تاريخ البروفة *"
            type="date"
            value={fittingDate}
            onChange={(e) => setFittingDate(e.target.value)}
            required
          />
          <Input
            label="وقت البروفة *"
            type="time"
            value={fittingTime}
            onChange={(e) => setFittingTime(e.target.value)}
            required
          />
          <Select
            label="مرحلة البروفة"
            value={fittingStage}
            onChange={(e) => setFittingStage(e.target.value)}
            options={STAGE_OPTIONS}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Select
            label="الفرع *"
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            options={branches.map((b) => ({ value: b.id, label: b.name }))}
            required
          />
          <Select
            label="المسؤولة / مصففة المظهر"
            value={assignedEmployeeId}
            onChange={(e) => setAssignedEmployeeId(e.target.value)}
            options={employees.map((emp) => ({ value: emp.id, label: emp.name }))}
          />
          <Select
            label="حالة البروفة"
            value={status}
            onChange={(e) => setStatus(e.target.value as FittingStatus)}
            options={STATUS_OPTIONS}
          />
        </div>

        {/* Measurements Taken */}
        <div className="p-3 bg-[#F8FAFC] rounded-[10px] border border-[#E2E8F0] space-y-2">
          <span className="font-bold text-xs text-[#1E293B] block">القياسات المسجلة في البروفة (cm)</span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <Input label="الصدر" type="number" value={bust} onChange={(e) => setBust(e.target.value)} placeholder="90" />
            <Input label="الخصر" type="number" value={waist} onChange={(e) => setWaist(e.target.value)} placeholder="68" />
            <Input label="الأرداف" type="number" value={hips} onChange={(e) => setHips(e.target.value)} placeholder="98" />
            <Input label="الطول" type="number" value={length} onChange={(e) => setLength(e.target.value)} placeholder="158" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="موعد البروفة القادمة إن وجد"
            type="date"
            value={nextFittingDate}
            onChange={(e) => setNextFittingDate(e.target.value)}
          />
          <Textarea
            label="ملاحظات البروفة ورغبات العروس"
            value={fittingNotes}
            onChange={(e) => setFittingNotes(e.target.value)}
            placeholder="مثال: تفضيل تجربة طرحة أطول، تضييق الخصر قليلاً..."
            rows={2}
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary">
            {fittingToEdit ? 'حفظ التعديلات' : 'تأكيد حجز البروفة'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
