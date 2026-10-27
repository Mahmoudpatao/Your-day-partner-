import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { MakeupSupplyItem } from '../types';
import { makeupStorage } from '../services/makeupStorage';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';

interface SupplyModalProps {
  isOpen: boolean;
  onClose: () => void;
  item?: MakeupSupplyItem | null;
  onSuccess: () => void;
}

export const SupplyModal: React.FC<SupplyModalProps> = ({
  isOpen,
  onClose,
  item,
  onSuccess,
}) => {
  const { currentBusiness, currentBranchId, currentUser } = useAuth();
  const branches = storage.getBranches(currentBusiness?.id);

  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState<'foundation' | 'lashes' | 'powder' | 'brushes' | 'skincare' | 'hygiene' | 'lipstick' | 'hair_product'>('foundation');
  const [branchId, setBranchId] = useState('');
  const [quantity, setQuantity] = useState('10');
  const [minThreshold, setMinThreshold] = useState('3');
  const [unit, setUnit] = useState('عبوة');
  const [expirationDate, setExpirationDate] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (item) {
      setName(item.name);
      setBrand(item.brand);
      setCategory(item.category);
      setBranchId(item.branchId || (branches[0]?.id || ''));
      setQuantity(String(item.quantity));
      setMinThreshold(String(item.minThreshold));
      setUnit(item.unit);
      setExpirationDate(item.expirationDate || '');
      setNotes(item.notes || '');
    } else {
      setName('');
      setBrand('Huda Beauty');
      setCategory('foundation');
      setBranchId(currentBranchId !== 'all' ? currentBranchId : (branches[0]?.id || ''));
      setQuantity('10');
      setMinThreshold('4');
      setUnit('عبوة');
      setExpirationDate('2027-12-31');
      setNotes('');
    }
    setError(null);
  }, [item, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      if (!name.trim() || !brand.trim()) {
        setError('يرجى إدخال اسم المستحضر والماركة / البراند.');
        return;
      }

      const q = Math.max(0, parseInt(quantity) || 0);
      const th = Math.max(0, parseInt(minThreshold) || 0);

      const resolvedBusinessId = currentBusiness?.id || item?.businessId || '';
      const resolvedProviderId = item?.providerId || currentBusiness?.providerId || '';

      if (!resolvedBusinessId || !resolvedProviderId) {
        setError('تعذر تحديد سياق النشاط أو المزود.');
        return;
      }

      const supplyData: MakeupSupplyItem = {
        id: item ? item.id : `sup_${Date.now()}`,
        providerId: resolvedProviderId,
        businessId: resolvedBusinessId,
        branchId: branchId || undefined,
        name: name.trim(),
        brand: brand.trim(),
        category,
        quantity: q,
        minThreshold: th,
        unit: unit.trim() || 'قطعة',
        expirationDate: expirationDate || undefined,
        status: q <= 0 ? 'out_of_stock' : q <= th ? 'low_stock' : 'in_stock',
        notes: notes.trim() || undefined,
      };

      makeupStorage.saveSupplyItem(supplyData, currentUser?.id);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'حدث خطأ أثناء حفظ بيانات المستحضر');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={item ? 'تعديل بيانات المستحضر / الأداة' : 'إضافة مستحضر جديد لحقيبة التجميل (Kit & Supplies)'}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label="اسم المستحضر / الأداة *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثال: فاونديشن دبل وير"
            required
          />

          <Input
            label="الماركة / البراند *"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            placeholder="Estée Lauder, MAC, Huda Beauty..."
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Select
            label="التصنيف *"
            value={category}
            onChange={(e) => setCategory(e.target.value as any)}
            options={[
              { value: 'foundation', label: 'كريمات أساس وكونسيلر (Foundation & Concealer)' },
              { value: 'powder', label: 'بودرة وبلاشر وآيشادو (Powder & Palette)' },
              { value: 'lashes', label: 'رموش ولاصق رموش (Lashes & Glue)' },
              { value: 'lipstick', label: 'أحمر شفاه ومحددات (Lipsticks)' },
              { value: 'skincare', label: 'عناية وترطيب وسيروم (Skincare Prep)' },
              { value: 'hygiene', label: 'تعقيم وتطهير وفرش (Hygiene & Brushes)' },
              { value: 'hair_product', label: 'مثبتات شعر وإكستنشن (Hair Styling)' },
              { value: 'brushes', label: 'فرش وإسفنجات تجميل (Brushes & Sponges)' },
            ]}
          />

          <Select
            label="الفرع المخصص"
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            options={[
              { value: '', label: 'متاح لكافة الفروع' },
              ...branches.map((b) => ({ value: b.id, label: b.name })),
            ]}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Input
            label="الكمية المتوفرة *"
            type="number"
            min="0"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />

          <Input
            label="حد التنبيه الأدنى *"
            type="number"
            min="1"
            value={minThreshold}
            onChange={(e) => setMinThreshold(e.target.value)}
            helperText="لتنبيه انخفاض المخزون"
          />

          <Input
            label="وحدة القياس"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            placeholder="عبوة، قطعة، زوج"
          />
        </div>

        <Input
          label="تاريخ انتهاء الصلاحية (Expiry Date)"
          type="date"
          value={expirationDate}
          onChange={(e) => setExpirationDate(e.target.value)}
        />

        <Textarea
          label="ملاحظات الاستخدام ودرجات الألوان"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          placeholder="أرقام الدرجات المتاحة وملاحظات التعقيم..."
        />

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <Button type="button" variant="ghost" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary">
            {item ? 'حفظ التعديلات' : 'إضافة للحقيبة'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
