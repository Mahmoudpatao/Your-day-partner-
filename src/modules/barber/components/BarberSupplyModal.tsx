import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { BarberSupplyItem } from '../types';
import { barberStorage } from '../services/barberStorage';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';

interface BarberSupplyModalProps {
  isOpen: boolean;
  onClose: () => void;
  supply?: BarberSupplyItem | null;
  onSuccess: () => void;
}

export const BarberSupplyModal: React.FC<BarberSupplyModalProps> = ({
  isOpen,
  onClose,
  supply,
  onSuccess,
}) => {
  const { currentBusiness, currentBranchId, currentUser } = useAuth();
  const branches = storage.getBranches(currentBusiness?.id);

  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState<BarberSupplyItem['category']>('creams_gels');
  const [branchId, setBranchId] = useState('');
  const [quantity, setQuantity] = useState('10');
  const [minThreshold, setMinThreshold] = useState('3');
  const [unit, setUnit] = useState('عبوة');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (supply) {
      setName(supply.name);
      setBrand(supply.brand);
      setCategory(supply.category);
      setBranchId(supply.branchId || (branches[0]?.id || ''));
      setQuantity(String(supply.quantity));
      setMinThreshold(String(supply.minThreshold));
      setUnit(supply.unit);
      setNotes(supply.notes || '');
    } else {
      setName('');
      setBrand('Proraso / Wahl / Nishman');
      setCategory('creams_gels');
      setBranchId(currentBranchId !== 'all' ? currentBranchId : (branches[0]?.id || ''));
      setQuantity('10');
      setMinThreshold('3');
      setUnit('عبوة');
      setNotes('');
    }
    setError(null);
  }, [supply, isOpen, branches, currentBranchId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      if (!name.trim()) {
        setError('يرجى إدخال اسم المستحضر أو الأداة.');
        return;
      }

      const numQty = Number(quantity);
      const numMin = Number(minThreshold);

      const payload: BarberSupplyItem = {
        id: supply ? supply.id : `sup_barb_${Date.now()}`,
        providerId: currentBusiness?.providerId || 'prov_egypt_1',
        businessId: currentBusiness?.id || 'biz_barber_1',
        branchId: branchId || undefined,
        name: name.trim(),
        brand: brand.trim(),
        category,
        quantity: isNaN(numQty) ? 0 : numQty,
        minThreshold: isNaN(numMin) ? 1 : numMin,
        unit: unit.trim() || 'قطعة',
        status: numQty <= 0 ? 'out_of_stock' : numQty <= numMin ? 'low_stock' : 'in_stock',
        notes: notes.trim(),
      };

      barberStorage.saveSupplyItem(payload, currentUser?.id);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'حدث خطأ أثناء حفظ الأداة/المستحضر.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={supply ? 'تعديل الأداة أو المستحضر' : 'إضافة أداة أو مستحضر حلاقة'}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-right" dir="rtl">
        {error && (
          <div className="p-3 text-sm bg-rose-50 text-rose-700 border border-rose-200 rounded-lg">
            {error}
          </div>
        )}

        <Input
          label="اسم المستحضر أو الماكينة *"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="مثال: كريم حلاقة Proraso أو شفرات ديربي"
          required
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="الماركة / الشركة المصنعة"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            placeholder="مثال: Wahl, Proraso, Nishman"
          />

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#1E293B]">
              التصنيف *
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as any)}
              className="w-full bg-[#F5F5F5] hover:bg-[#F0F0F0] text-[#1E293B] text-xs rounded-[12px] border border-[#E2E8F0] py-2.5 px-3.5 focus:outline-none focus:ring-2 focus:ring-[#582F8E]/30 focus:border-[#582F8E]"
            >
              <option value="creams_gels">كريمات وجل ورغوة الحلاقة</option>
              <option value="clippers_blades">ماكينات حلاقة وشفرات ومقصات</option>
              <option value="shampoo_wax">شامبو وسيروم وواكس مصفف</option>
              <option value="sanitization">سوائل ومواد تعقيم الأدوات</option>
              <option value="facial_masks">ماسكات تنظيف ونضارة الوجه</option>
              <option value="towels_capes">مناشف ساخنة وبشاكير وفوط</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Input
            label="الكمية المتوفرة *"
            type="number"
            min="0"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            required
          />

          <Input
            label="حد النقص الحرج *"
            type="number"
            min="1"
            value={minThreshold}
            onChange={(e) => setMinThreshold(e.target.value)}
            required
          />

          <Input
            label="وحدة القياس"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            placeholder="عبوة, ماكينة, شفرة"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-[#1E293B]">
            الفرع المخصص
          </label>
          <select
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            className="w-full bg-[#F5F5F5] hover:bg-[#F0F0F0] text-[#1E293B] text-xs rounded-[12px] border border-[#E2E8F0] py-2.5 px-3.5 focus:outline-none focus:ring-2 focus:ring-[#582F8E]/30 focus:border-[#582F8E]"
          >
            <option value="">كافة الفروع</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        <Textarea
          label="ملاحظات إضافية"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          placeholder="تاريخ انتهاء الصلاحية أو كود المورد..."
        />

        <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary">
            {supply ? 'حفظ التعديلات' : 'إضافة'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
