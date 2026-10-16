import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { BarberAddon } from '../types';
import { barberStorage } from '../services/barberStorage';
import { useAuth } from '../../../context/AuthContext';

interface BarberAddonModalProps {
  isOpen: boolean;
  onClose: () => void;
  addon?: BarberAddon | null;
  onSuccess: () => void;
}

export const BarberAddonModal: React.FC<BarberAddonModalProps> = ({
  isOpen,
  onClose,
  addon,
  onSuccess,
}) => {
  const { currentBusiness, currentUser, currency } = useAuth();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<BarberAddon['category']>('facial');
  const [price, setPrice] = useState('300');
  const [durationMinutes, setDurationMinutes] = useState('15');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (addon) {
      setName(addon.name);
      setDescription(addon.description || '');
      setCategory(addon.category);
      setPrice(String(addon.price));
      setDurationMinutes(String(addon.durationMinutes));
    } else {
      setName('');
      setDescription('');
      setCategory('facial');
      setPrice('300');
      setDurationMinutes('15');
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

      const numPrice = Number(price);
      if (isNaN(numPrice) || numPrice < 0) {
        setError('سعر الإضافة لا يمكن أن يكون سالباً.');
        return;
      }

      const numDuration = Number(durationMinutes);
      if (isNaN(numDuration) || numDuration < 0) {
        setError('مدة الإضافة لا يمكن أن تكون سالبة.');
        return;
      }

      const payload: BarberAddon = {
        id: addon ? addon.id : `adn_barb_${Date.now()}`,
        providerId: currentBusiness?.providerId || 'prov_egypt_1',
        businessId: currentBusiness?.id || 'biz_barber_1',
        name: name.trim(),
        description: description.trim(),
        category,
        price: numPrice,
        durationMinutes: numDuration,
        active: true,
      };

      barberStorage.saveAddon(payload, currentUser?.id);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'حدث خطأ أثناء حفظ الإضافة.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={addon ? 'تعديل الإضافة التجميلية' : 'إضافة خدمة أو ماسك إضافي للعريس'}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-right" dir="rtl">
        {error && (
          <div className="p-3 text-sm bg-rose-50 text-rose-700 border border-rose-200 rounded-lg">
            {error}
          </div>
        )}

        <Input
          label="اسم الإضافة *"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="مثال: ماسك الذهب الخالص عيار 24"
          required
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#1E293B]">
              تصنيف الإضافة *
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as any)}
              className="w-full bg-[#F5F5F5] hover:bg-[#F0F0F0] text-[#1E293B] text-xs rounded-[12px] border border-[#E2E8F0] py-2.5 px-3.5 focus:outline-none focus:ring-2 focus:ring-[#582F8E]/30 focus:border-[#582F8E]"
            >
              <option value="facial">ماسكات وتنظيف بشرة (Facial)</option>
              <option value="hair_treatment">علاج وترميم الشعر (Hair Treatment)</option>
              <option value="shave">شمع وحلاقة خاصة (Special Shave)</option>
              <option value="massage">مساج استرخائي (Head & Neck Massage)</option>
              <option value="styling">تثبيت وتصفيف إضافي (VIP Styling)</option>
            </select>
          </div>

          <Input
            label={`السعر (${currency}) *`}
            type="number"
            min="0"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
          />
        </div>

        <Input
          label="المدة الإضافية المقدرة (بالدقائق)"
          type="number"
          min="0"
          value={durationMinutes}
          onChange={(e) => setDurationMinutes(e.target.value)}
        />

        <Textarea
          label="الوصف والتفاصيل"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          placeholder="وصف مكونات الماسك أو الأثر التجميلي..."
        />

        <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary">
            {addon ? 'حفظ التعديلات' : 'إضافة'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
