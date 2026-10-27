import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { MakeupAddon } from '../types';
import { makeupStorage } from '../services/makeupStorage';
import { useAuth } from '../../../context/AuthContext';

interface MakeupAddonModalProps {
  isOpen: boolean;
  onClose: () => void;
  addon?: MakeupAddon | null;
  onSuccess: () => void;
}

export const MakeupAddonModal: React.FC<MakeupAddonModalProps> = ({
  isOpen,
  onClose,
  addon,
  onSuccess,
}) => {
  const { currentBusiness, currentUser } = useAuth();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('1000');
  const [durationMinutes, setDurationMinutes] = useState('20');
  const [category, setCategory] = useState<'lashes' | 'hair' | 'skin' | 'touchup' | 'lenses' | 'nails'>('lashes');
  const [active, setActive] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (addon) {
      setName(addon.name);
      setDescription(addon.description || '');
      setPrice(String(addon.price));
      setDurationMinutes(String(addon.durationMinutes));
      setCategory(addon.category);
      setActive(addon.active);
    } else {
      setName('');
      setDescription('');
      setPrice('800');
      setDurationMinutes('15');
      setCategory('lashes');
      setActive(true);
    }
    setError(null);
  }, [addon, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      if (!name.trim()) {
        setError('يرجى إدخال اسم الإضافة.');
        return;
      }

      const resolvedBusinessId = currentBusiness?.id || addon?.businessId || '';
      const resolvedProviderId = addon?.providerId || currentBusiness?.providerId || '';

      if (!resolvedBusinessId || !resolvedProviderId) {
        setError('تعذر تحديد سياق النشاط أو المزود.');
        return;
      }

      const addonData: MakeupAddon = {
        id: addon ? addon.id : `adn_${Date.now()}`,
        providerId: resolvedProviderId,
        businessId: resolvedBusinessId,
        name: name.trim(),
        description: description.trim() || undefined,
        price: Math.max(0, parseFloat(price) || 0),
        durationMinutes: Math.max(0, parseInt(durationMinutes) || 0),
        category,
        active,
      };

      makeupStorage.saveAddon(addonData, currentUser?.id);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'حدث خطأ أثناء حفظ الإضافة');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={addon ? 'تعديل الإضافة التجميلية' : 'إضافة خدمة أو منتج تكميلي جديد'}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium">
            {error}
          </div>
        )}

        <Input
          label="اسم الإضافة أو الخدمة التكميلية *"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="مثال: رموش منك 3D، ماسك كوري، تاتش أب"
          required
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Select
            label="القسم *"
            value={category}
            onChange={(e) => setCategory(e.target.value as any)}
            options={[
              { value: 'lashes', label: 'رموش طبيعية 3D' },
              { value: 'skin', label: 'عناية وترطيب بشرة' },
              { value: 'hair', label: 'إكستنشن وتسريحات' },
              { value: 'touchup', label: 'مرافقة وتاتش أب' },
              { value: 'lenses', label: 'عدسات لاصقة' },
              { value: 'nails', label: 'أظافر ومانيكير' },
            ]}
          />

          <Input
            label="السعر (ج.م) *"
            type="number"
            min="0"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />

          <Input
            label="الوقت الإضافي (دقائق)"
            type="number"
            min="0"
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(e.target.value)}
          />
        </div>

        <Textarea
          label="وصف الإضافة وتفاصيلها"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          placeholder="شرح الخدمة أو نوع الخامات المستخدمة..."
        />

        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-slate-700 cursor-pointer flex items-center gap-2">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="w-4 h-4 rounded text-[#582F8E] focus:ring-[#582F8E]"
            />
            الإضافة مفعلة ومتاحة للحجز
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <Button type="button" variant="ghost" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary">
            {addon ? 'حفظ التعديلات' : 'إضافة الآن'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
