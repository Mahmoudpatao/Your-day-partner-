import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { CarAddon } from '../types';
import { carStorage } from '../services/carStorage';
import { useAuth } from '../../../context/AuthContext';

interface CarAddonModalProps {
  isOpen: boolean;
  onClose: () => void;
  addon?: CarAddon | null;
  onSuccess: () => void;
}

export const CarAddonModal: React.FC<CarAddonModalProps> = ({
  isOpen,
  onClose,
  addon,
  onSuccess,
}) => {
  const { currentBusiness, currency } = useAuth();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('1500');
  const [category, setCategory] = useState<'decoration' | 'flowers' | 'service' | 'vip'>('flowers');
  const [active, setActive] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (addon) {
      setName(addon.name);
      setDescription(addon.description || '');
      setPrice(String(addon.price));
      setCategory(addon.category);
      setActive(addon.active);
    } else {
      setName('');
      setDescription('');
      setPrice('1500');
      setCategory('flowers');
      setActive(true);
    }
    setError(null);
  }, [addon, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      if (!name.trim()) {
        setError('يرجى إدخال اسم الإضافة أو الخدمة.');
        return;
      }

      const addonData: CarAddon = {
        id: addon ? addon.id : `addon_${Date.now()}`,
        providerId: addon?.providerId || 'prov_egypt_1',
        businessId: currentBusiness?.id || 'biz_cars_1',
        name: name.trim(),
        description: description.trim() || undefined,
        price: Math.max(0, parseFloat(price) || 0),
        category,
        active,
      };

      carStorage.saveAddon(addonData);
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
      title={addon ? 'تعديل التجهيز أو الإضافة' : 'إضافة تجهيز أو زينة سيارة جديدة'}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl font-medium">
            {error}
          </div>
        )}

        <Input
          label="اسم الإضافة أو التزيين *"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="مثال: بوكيه ورد طبيعي للكبوت، مشروب فوار مثلج"
          required
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Select
            label="تصنيف الخدمة *"
            value={category}
            onChange={(e) => setCategory(e.target.value as any)}
            options={[
              { value: 'flowers', label: 'تزيين بالورود الطبيعية (Flowers)' },
              { value: 'decoration', label: 'أشرطة وزينة كلاسيكية (Decoration)' },
              { value: 'vip', label: 'ضيافة ومراسم VIP (Hospitality)' },
              { value: 'service', label: 'خدمات وتصوير إضافية (Services)' },
            ]}
          />
          <Input
            label={`سعر الإضافة (${currency}) *`}
            type="number"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            min="0"
            required
          />
        </div>

        <Textarea
          label="الوصف والمواصفات"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="تفاصيل التثبيت الآمن، الخامات المستخدمة..."
          rows={3}
        />

        <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
          <Button variant="secondary" type="button" onClick={onClose}>
            إلغاء
          </Button>
          <Button variant="primary" type="submit">
            {addon ? 'حفظ التعديلات' : 'إضافة التجهيز'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
