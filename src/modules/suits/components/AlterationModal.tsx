import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { SuitAlteration, SuitAlterationStatus, SuitAlterationType } from '../types';
import { suitStorage } from '../services/suitStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';

interface AlterationModalProps {
  isOpen: boolean;
  onClose: () => void;
  alterationToEdit?: SuitAlteration | null;
  onSaved: () => void;
}

const ALTERATION_TYPE_OPTIONS: { type: SuitAlterationType; label: string }[] = [
  { type: 'shortening', label: 'تقصير البنطلون / الجاكيت' },
  { type: 'waist_adjustment', label: 'تضييق / توسيع خصر البنطلون' },
  { type: 'sleeve_adjustment', label: 'تعديل أكمام الجاكيت' },
  { type: 'jacket_adjustment', label: 'تجسيم / توسيع الجاكيت والأكتاف' },
  { type: 'trouser_adjustment', label: 'تعديل وسع وأرجل البنطلون' },
  { type: 'vest_adjustment', label: 'تعديل مقاس الصدرية الفيست' },
  { type: 'buttons_zipper', label: 'تغيير أزرار / تصليح سحاب' },
  { type: 'other', label: 'تعديل كوتور خاص' },
];

export const AlterationModal: React.FC<AlterationModalProps> = ({
  isOpen,
  onClose,
  alterationToEdit,
  onSaved,
}) => {
  const { currentProvider, currentBusiness, currency, hasPermission } = useAuth();
  const [errorMsg, setErrorMsg] = useState('');

  const suits = suitStorage.getSuits(currentBusiness?.id);
  const customers = storage.getCustomers(currentProvider?.id);
  const employees = storage.getEmployees(currentProvider?.id);
  const branches = storage.getBranches(currentBusiness?.id);

  const [suitId, setSuitId] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [branchId, setBranchId] = useState('');
  const [types, setTypes] = useState<SuitAlterationType[]>(['shortening', 'waist_adjustment']);
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [estimatedCost, setEstimatedCost] = useState('600');
  const [status, setStatus] = useState<SuitAlterationStatus>('requested');
  const [assignedEmployeeId, setAssignedEmployeeId] = useState('');
  const [dueDate, setDueDate] = useState('');

  useEffect(() => {
    if (alterationToEdit) {
      setSuitId(alterationToEdit.suitId);
      setCustomerId(alterationToEdit.customerId);
      setBranchId(alterationToEdit.branchId);
      setTypes(alterationToEdit.types || ['shortening']);
      setDescription(alterationToEdit.description);
      setNotes(alterationToEdit.notes || '');
      setEstimatedCost(alterationToEdit.estimatedCost.toString());
      setStatus(alterationToEdit.status);
      setAssignedEmployeeId(alterationToEdit.assignedEmployeeId);
      setDueDate(alterationToEdit.dueDate);
    } else {
      setSuitId(suits[0]?.id || '');
      setCustomerId(customers[0]?.id || '');
      setBranchId(branches[0]?.id || 'br_suits_mohandessin');
      setTypes(['shortening', 'waist_adjustment']);
      setDescription('تقصير بنطلون البدلة 2 سم وتجسيم خفيف في خصر الجاكيت');
      setNotes('');
      setEstimatedCost('600');
      setStatus('requested');
      setAssignedEmployeeId(employees[0]?.id || 'usr_employee_1');
      const defaultDue = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      setDueDate(defaultDue);
    }
  }, [alterationToEdit, isOpen, suits, customers, employees, branches]);

  const toggleType = (t: SuitAlterationType) => {
    setTypes((prev) => (prev.includes(t) ? prev.filter((item) => item !== t) : [...prev, t]));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasPermission('suit.manage_alterations')) {
      setErrorMsg('غير مصرح لك بإنشاء أو تعديل مهام الخياطة للبدلات (صلاحية suit.manage_alterations مطلوبة).');
      return;
    }
    if (!currentBusiness?.id) {
      setErrorMsg('سياق المنشأة غير محدد، يرجى اختيار المنشأة أولاً.');
      return;
    }
    if (!suitId || !customerId || !dueDate) return;

    const alterationData: SuitAlteration = {
      id: alterationToEdit ? alterationToEdit.id : 'alt_' + Date.now(),
      businessId: currentBusiness.id,
      branchId: branchId || branches[0]?.id || 'br_suits_mohandessin',
      suitId,
      customerId,
      types,
      description,
      notes,
      estimatedCost: Number(estimatedCost) || 0,
      status,
      assignedEmployeeId: assignedEmployeeId || employees[0]?.id || 'usr_employee_1',
      dueDate,
      createdAt: alterationToEdit ? alterationToEdit.createdAt : new Date().toISOString(),
    };

    suitStorage.saveAlteration(alterationData);
    onSaved();
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={alterationToEdit ? 'تعديل مهمة الخياطة والتعديل' : 'إضافة طلب تعديل وخياطة بدلة عريس'}
      subtitle="تحديد متطلبات الخياطة، التكلفة، والترزي المسؤول وموعد التسليم"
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
            label="بدلة الزفاف *"
            value={suitId}
            onChange={(e) => setSuitId(e.target.value)}
            options={suits.map((s) => ({ value: s.id, label: `${s.name} [${s.code}]` }))}
            required
          />
          <Select
            label="العريس / صاحب الحجز *"
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
            options={customers.map((c) => ({ value: c.id, label: `${c.name} (${c.phone})` }))}
            required
          />
        </div>

        {/* Alteration Types */}
        <div>
          <span className="text-[11px] font-bold text-[#1E293B] block mb-1.5">
            أنواع التعديل المطلوبة (حدد التعديلات):
          </span>
          <div className="flex flex-wrap gap-2">
            {ALTERATION_TYPE_OPTIONS.map((item) => {
              const isSelected = types.includes(item.type);
              return (
                <button
                  type="button"
                  key={item.type}
                  onClick={() => toggleType(item.type)}
                  className={`px-2.5 py-1 rounded-[8px] text-[11px] font-semibold transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#582F8E] text-white shadow-xs'
                      : 'bg-[#F8FAFC] text-[#64748B] border border-[#E2E8F0] hover:bg-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <Textarea
          label="وصف التعديلات المطلوبة بدقة *"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="مثال: تقصير بنطلون التاكسيدو 2 سم وتضييق خصر الجاكيت 1.5 سم..."
          rows={2}
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label={`التكلفة التقديرية (${currency})`}
            type="number"
            value={estimatedCost}
            onChange={(e) => setEstimatedCost(e.target.value)}
            required
          />
          <Select
            label="الترزي المسؤول *"
            value={assignedEmployeeId}
            onChange={(e) => setAssignedEmployeeId(e.target.value)}
            options={employees.map((e) => ({ value: e.id, label: e.name }))}
            required
          />
          <Input
            label="موعد التسليم النهائي *"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select
            label="الفرع *"
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            options={branches.map((b) => ({ value: b.id, label: b.name }))}
            required
          />
          <Select
            label="حالة التعديل *"
            value={status}
            onChange={(e) => setStatus(e.target.value as SuitAlterationStatus)}
            options={[
              { value: 'requested', label: 'مطلوب (جديد)' },
              { value: 'in_progress', label: 'قيد الخياطة' },
              { value: 'completed', label: 'تم الانتهاء وجاهز للتجربة' },
              { value: 'cancelled', label: 'ملغي' },
            ]}
            required
          />
        </div>

        <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-end gap-2">
          <Button variant="outline" type="button" onClick={onClose}>
            إلغاء
          </Button>
          <Button variant="primary" type="submit">
            {alterationToEdit ? 'حفظ التعديلات' : 'إسناد مهمة الخياطة'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
