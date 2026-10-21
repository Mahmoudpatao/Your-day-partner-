import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { DressAlteration, AlterationStatus, AlterationType } from '../types';
import { dressStorage } from '../services/dressStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';

interface AlterationModalProps {
  isOpen: boolean;
  onClose: () => void;
  alterationToEdit?: DressAlteration | null;
  onSaved: () => void;
}

const ALTERATION_TYPE_LIST: { type: AlterationType; label: string }[] = [
  { type: 'waist', label: 'تضييق / توسيع الخصر' },
  { type: 'length', label: 'تقصير / ضبط طول الفستان' },
  { type: 'sleeve', label: 'تعديل أو تركيب أكمام' },
  { type: 'bust', label: 'ضبط الصدر وكب الفستان' },
  { type: 'shoulder', label: 'ضبط الأكتاف' },
  { type: 'zipper', label: 'تركيب/إصلاح سحاب أو أزرار' },
  { type: 'veil_attachment', label: 'تثبيت الطرحة والإكسسوار' },
  { type: 'cups_padding', label: 'حشوات كب الصدر' },
  { type: 'corset_tightening', label: 'شد وتعديل الكورسيه' },
  { type: 'custom', label: 'تعديل كوتور خاص' },
];

export const AlterationModal: React.FC<AlterationModalProps> = ({
  isOpen,
  onClose,
  alterationToEdit,
  onSaved,
}) => {
  const { currentProvider, currentBusiness, currentBranch, currency, hasPermission } = useAuth();
  const [errorMsg, setErrorMsg] = useState('');

  const dresses = dressStorage.getDresses(currentBusiness?.id);
  const customers = storage.getCustomers(currentProvider?.id);
  const employees = storage.getEmployees(currentProvider?.id);
  const branches = storage.getBranches(currentBusiness?.id);

  const [dressId, setDressId] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [branchId, setBranchId] = useState('');
  const [types, setTypes] = useState<AlterationType[]>(['waist', 'length']);
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [estimatedCost, setEstimatedCost] = useState('1000');
  const [status, setStatus] = useState<AlterationStatus>('pending');
  const [assignedEmployeeId, setAssignedEmployeeId] = useState('');
  const [dueDate, setDueDate] = useState('');

  useEffect(() => {
    if (alterationToEdit) {
      setDressId(alterationToEdit.dressId);
      setCustomerId(alterationToEdit.customerId);
      setBranchId(alterationToEdit.branchId);
      setTypes(alterationToEdit.types || ['waist']);
      setDescription(alterationToEdit.description);
      setNotes(alterationToEdit.notes || '');
      setEstimatedCost(alterationToEdit.estimatedCost.toString());
      setStatus(alterationToEdit.status);
      setAssignedEmployeeId(alterationToEdit.assignedEmployeeId);
      setDueDate(alterationToEdit.dueDate);
    } else {
      setDressId(dresses[0]?.id || '');
      setCustomerId(customers[0]?.id || '');
      setBranchId(branches[0]?.id || '');
      setTypes(['waist', 'length']);
      setDescription('تعديل مقاس الفستان ليناسب مقاسات العروس');
      setNotes('');
      setEstimatedCost('1200');
      setStatus('pending');
      setAssignedEmployeeId(employees[0]?.id || '');
      const defaultDue = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      setDueDate(defaultDue);
    }
  }, [alterationToEdit, isOpen, dresses, customers, employees, branches]);

  const toggleType = (t: AlterationType) => {
    setTypes((prev) => (prev.includes(t) ? prev.filter((item) => item !== t) : [...prev, t]));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasPermission('dress.manage_alterations')) {
      setErrorMsg('غير مصرح لك بإنشاء أو تعديل مهام التعديل والخياطة (صلاحية dress.manage_alterations مطلوبة).');
      return;
    }
    if (!currentBusiness?.id) {
      setErrorMsg('سياق المنشأة غير متوفر. لا يمكن حفظ مهمة التعديل.');
      return;
    }
    const resolvedBranchId =
      branchId ||
      (currentBranch?.id !== 'all' ? currentBranch?.id : undefined) ||
      branches[0]?.id;
    if (!resolvedBranchId) {
      setErrorMsg('يرجى تحديد فرع الأتيليه التابع له طلب التعديل.');
      return;
    }
    if (!dressId || !customerId || !dueDate) return;

    const alterationData: DressAlteration = {
      id: alterationToEdit ? alterationToEdit.id : 'alt_' + Date.now(),
      businessId: currentBusiness.id,
      branchId: resolvedBranchId,
      dressId,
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

    dressStorage.saveAlteration(alterationData);
    onSaved();
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={alterationToEdit ? 'تعديل مهمة الخياطة والتعديل' : 'إضافة طلب تعديل وخياطة جديد'}
      subtitle="تحديد متطلبات التعديل، التكلفة، والترزي المسؤول وموعد التسليم"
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
            label="فستان الزفاف *"
            value={dressId}
            onChange={(e) => setDressId(e.target.value)}
            options={dresses.map((d) => ({ value: d.id, label: `${d.name} [${d.code}]` }))}
            required
          />
          <Select
            label="العروس / صاحبة الحجز *"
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
            {ALTERATION_TYPE_LIST.map((item) => {
              const isSelected = types.includes(item.type);
              return (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => toggleType(item.type)}
                  className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold cursor-pointer border transition-colors ${
                    isSelected
                      ? 'bg-[#582F8E] text-white border-[#582F8E]'
                      : 'bg-white text-[#475569] border-[#CBD5E1] hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <Textarea
          label="تفاصيل التعديل الفنية والمواصفات *"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="مثال: تضييق الخصر 2.5 سم، تقصير الذيل 4 سم، تركيب كب مبطن ناعم"
          required
          rows={2}
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label={`التكلفة المقدرة (${currency}) *`}
            type="number"
            value={estimatedCost}
            onChange={(e) => setEstimatedCost(e.target.value)}
            required
          />
          <Input
            label="موعد التسليم النهائي (Due Date) *"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            required
          />
          <Select
            label="الترزي / الخياط المسؤول *"
            value={assignedEmployeeId}
            onChange={(e) => setAssignedEmployeeId(e.target.value)}
            options={employees.map((emp) => ({ value: emp.id, label: emp.name }))}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select
            label="حالة التعديل"
            value={status}
            onChange={(e) => setStatus(e.target.value as AlterationStatus)}
            options={[
              { value: 'pending', label: 'قيد الانتظار (Pending)' },
              { value: 'in_progress', label: 'جاري العمل بالورشة (In Progress)' },
              { value: 'completed', label: 'مكتمل وجاهز للبروفة (Completed)' },
              { value: 'cancelled', label: 'ملغي (Cancelled)' },
            ]}
          />
          <Input
            label="ملاحظات الحفظ والأقمشة"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="مثال: يرجى الاحتفاظ بزوائد القماش داخل كيس الفستان"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary">
            {alterationToEdit ? 'حفظ التعديلات' : 'تسجيل أمر التعديل'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
