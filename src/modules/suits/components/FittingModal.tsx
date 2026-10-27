import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { SuitFitting, SuitFittingStatus } from '../types';
import { suitStorage } from '../services/suitStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';

interface FittingModalProps {
  isOpen: boolean;
  onClose: () => void;
  fittingToEdit?: SuitFitting | null;
  preselectedSuitId?: string;
  onSaved: () => void;
}

const STAGE_OPTIONS = [
  { value: 'first_trial', label: 'البروفة الأولى وتجربة الموديل' },
  { value: 'measurements_taking', label: 'أخذ القياسات والتعديلات المطلوبة' },
  { value: 'final_fitting', label: 'البروفة النهائية والتجربة الكاملة مع الإكسسوارات' },
  { value: 'pickup_trial', label: 'التسليم النهائي واستلام البدلة' },
];

const STATUS_OPTIONS: { value: SuitFittingStatus; label: string }[] = [
  { value: 'scheduled', label: 'مجدول (Scheduled)' },
  { value: 'confirmed', label: 'مؤكد (Confirmed)' },
  { value: 'completed', label: 'مكتمل بنجاح (Completed)' },
  { value: 'cancelled', label: 'ملغي (Cancelled)' },
  { value: 'no_show', label: 'لم يحضر العريس (No Show)' },
];

export const FittingModal: React.FC<FittingModalProps> = ({
  isOpen,
  onClose,
  fittingToEdit,
  preselectedSuitId,
  onSaved,
}) => {
  const { currentProvider, currentBusiness, hasPermission } = useAuth();
  const [errorMsg, setErrorMsg] = useState('');

  const suits = suitStorage.getSuits(currentBusiness?.id);
  const customers = storage.getCustomers(currentProvider?.id);
  const employees = storage.getEmployees(currentProvider?.id);
  const branches = storage.getBranches(currentBusiness?.id);

  const [customerId, setCustomerId] = useState('');
  const [suitId, setSuitId] = useState('');
  const [branchId, setBranchId] = useState('');
  const [fittingDate, setFittingDate] = useState('');
  const [fittingTime, setFittingTime] = useState('17:00');
  const [fittingStage, setFittingStage] = useState<any>('measurements_taking');
  const [assignedEmployeeId, setAssignedEmployeeId] = useState('');
  const [status, setStatus] = useState<SuitFittingStatus>('scheduled');
  const [nextFittingDate, setNextFittingDate] = useState('');
  const [fittingNotes, setFittingNotes] = useState('');

  // Groom measurements
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [chest, setChest] = useState('');
  const [waist, setWaist] = useState('');
  const [shoulder, setShoulder] = useState('');
  const [sleeveLength, setSleeveLength] = useState('');
  const [trouserWaist, setTrouserWaist] = useState('');
  const [trouserLength, setTrouserLength] = useState('');

  useEffect(() => {
    if (fittingToEdit) {
      setCustomerId(fittingToEdit.customerId);
      setSuitId(fittingToEdit.suitId);
      setBranchId(fittingToEdit.branchId);
      setFittingDate(fittingToEdit.fittingDate);
      setFittingTime(fittingToEdit.fittingTime || '17:00');
      setFittingStage(fittingToEdit.fittingStage);
      setAssignedEmployeeId(fittingToEdit.assignedEmployeeId);
      setStatus(fittingToEdit.status);
      setNextFittingDate(fittingToEdit.nextFittingDate || '');
      setFittingNotes(fittingToEdit.fittingNotes || '');
      setHeight(fittingToEdit.measurements?.height?.toString() || '');
      setWeight(fittingToEdit.measurements?.weight?.toString() || '');
      setChest(fittingToEdit.measurements?.chest?.toString() || '');
      setWaist(fittingToEdit.measurements?.waist?.toString() || '');
      setShoulder(fittingToEdit.measurements?.shoulder?.toString() || '');
      setSleeveLength(fittingToEdit.measurements?.sleeveLength?.toString() || '');
      setTrouserWaist(fittingToEdit.measurements?.trouserWaist?.toString() || '');
      setTrouserLength(fittingToEdit.measurements?.trouserLength?.toString() || '');
    } else {
      setCustomerId(customers[0]?.id || '');
      setSuitId(preselectedSuitId || suits[0]?.id || '');
      setBranchId(branches[0]?.id || 'br_suits_mohandessin');
      const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      setFittingDate(tomorrow);
      setFittingTime('17:00');
      setFittingStage('measurements_taking');
      setAssignedEmployeeId(employees[0]?.id || 'usr_employee_1');
      setStatus('scheduled');
      setNextFittingDate('');
      setFittingNotes('');
      setHeight('180');
      setWeight('78');
      setChest('104');
      setWaist('88');
      setShoulder('46');
      setSleeveLength('64');
      setTrouserWaist('86');
      setTrouserLength('106');
    }
  }, [fittingToEdit, preselectedSuitId, isOpen, customers, suits, branches, employees]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasPermission('suit.manage_fittings')) {
      setErrorMsg('غير مصرح لك بجدولة أو تعديل مواعيد بروفات العريس (صلاحية suit.manage_fittings مطلوبة).');
      return;
    }
    if (!currentBusiness?.id) {
      setErrorMsg('سياق المنشأة غير محدد، يرجى اختيار المنشأة أولاً.');
      return;
    }
    if (!customerId || !suitId || !fittingDate) return;

    const fittingData: SuitFitting = {
      id: fittingToEdit ? fittingToEdit.id : 'fit_' + Date.now(),
      businessId: currentBusiness.id,
      branchId: branchId || branches[0]?.id || 'br_suits_mohandessin',
      customerId,
      suitId,
      fittingDate,
      fittingTime,
      fittingStage,
      measurements: {
        height: height ? Number(height) : undefined,
        weight: weight ? Number(weight) : undefined,
        chest: chest ? Number(chest) : undefined,
        waist: waist ? Number(waist) : undefined,
        shoulder: shoulder ? Number(shoulder) : undefined,
        sleeveLength: sleeveLength ? Number(sleeveLength) : undefined,
        trouserWaist: trouserWaist ? Number(trouserWaist) : undefined,
        trouserLength: trouserLength ? Number(trouserLength) : undefined,
      },
      fittingNotes,
      status,
      assignedEmployeeId: assignedEmployeeId || employees[0]?.id || 'usr_employee_1',
      nextFittingDate: nextFittingDate || undefined,
      createdAt: fittingToEdit ? fittingToEdit.createdAt : new Date().toISOString(),
    };

    suitStorage.saveFitting(fittingData);
    onSaved();
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={fittingToEdit ? 'تعديل موعد بروفة البدلة' : 'حجز موعد بروفة بدلة عريس'}
      subtitle="تحديد وقت البروفة، قياسات العريس، والترزي المسؤول"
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
            label="العريس / العميل *"
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
            options={customers.map((c) => ({ value: c.id, label: `${c.name} (${c.phone})` }))}
            required
          />
          <Select
            label="بدلة الزفاف المطلوبة *"
            value={suitId}
            onChange={(e) => setSuitId(e.target.value)}
            options={suits.map((s) => ({ value: s.id, label: `${s.name} [${s.code}]` }))}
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
            label="الوقت *"
            type="time"
            value={fittingTime}
            onChange={(e) => setFittingTime(e.target.value)}
            required
          />
          <Select
            label="الفرع *"
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            options={branches.map((b) => ({ value: b.id, label: b.name }))}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Select
            label="مرحلة البروفة *"
            value={fittingStage}
            onChange={(e) => setFittingStage(e.target.value)}
            options={STAGE_OPTIONS}
            required
          />
          <Select
            label="الترزي / المسؤول *"
            value={assignedEmployeeId}
            onChange={(e) => setAssignedEmployeeId(e.target.value)}
            options={employees.map((emp) => ({ value: emp.id, label: emp.name }))}
            required
          />
          <Select
            label="حالة الموعد *"
            value={status}
            onChange={(e) => setStatus(e.target.value as SuitFittingStatus)}
            options={STATUS_OPTIONS}
            required
          />
        </div>

        {/* Groom Measurements recorded during fitting */}
        <div className="p-3 bg-[#F8FAFC] rounded-[12px] border border-[#E2E8F0] space-y-2">
          <span className="font-bold text-xs text-[#1E293B] block">قياسات العريس في هذه الجلسة:</span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <Input label="الطول (cm)" type="number" value={height} onChange={(e) => setHeight(e.target.value)} placeholder="180" />
            <Input label="الوزن (kg)" type="number" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="78" />
            <Input label="الصدر (cm)" type="number" value={chest} onChange={(e) => setChest(e.target.value)} placeholder="104" />
            <Input label="الخصر (cm)" type="number" value={waist} onChange={(e) => setWaist(e.target.value)} placeholder="88" />
            <Input label="الأكتاف (cm)" type="number" value={shoulder} onChange={(e) => setShoulder(e.target.value)} placeholder="46" />
            <Input label="الكم (cm)" type="number" value={sleeveLength} onChange={(e) => setSleeveLength(e.target.value)} placeholder="64" />
            <Input label="خصر البنطلون" type="number" value={trouserWaist} onChange={(e) => setTrouserWaist(e.target.value)} placeholder="86" />
            <Input label="طول البنطلون" type="number" value={trouserLength} onChange={(e) => setTrouserLength(e.target.value)} placeholder="106" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="موعد البروفة القادمة (إن وجد)"
            type="date"
            value={nextFittingDate}
            onChange={(e) => setNextFittingDate(e.target.value)}
          />
          <Input
            label="ملاحظات وتوجيهات للترزي"
            value={fittingNotes}
            onChange={(e) => setFittingNotes(e.target.value)}
            placeholder="مثال: ضبط خصر البنطلون 2 سم وتقصير الكم 1 سم"
          />
        </div>

        <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-end gap-2">
          <Button variant="outline" type="button" onClick={onClose}>
            إلغاء
          </Button>
          <Button variant="primary" type="submit">
            {fittingToEdit ? 'حفظ التعديلات' : 'تأكيد حجز البروفة'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
