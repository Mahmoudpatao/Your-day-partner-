import React, { useState, useEffect } from 'react';
import { Sparkles, Image } from 'lucide-react';
import { WeddingDecoration } from '../types';
import { useAuth } from '../../../context/AuthContext';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { Input, Textarea } from '../../../components/common/FormInputs';

interface DecorationModalProps {
  isOpen: boolean;
  onClose: () => void;
  decorToEdit?: WeddingDecoration | null;
  onSave: (decor: WeddingDecoration) => void;
}

export const DecorationModal: React.FC<DecorationModalProps> = ({
  isOpen,
  onClose,
  decorToEdit,
  onSave,
}) => {
  const { currentBusiness, currency } = useAuth();

  const [name, setName] = useState('');
  const [theme, setTheme] = useState('');
  const [image, setImage] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('28000');
  const [additionalPrice, setAdditionalPrice] = useState('0');
  const [includedInPackage, setIncludedInPackage] = useState(false);

  useEffect(() => {
    if (decorToEdit) {
      setName(decorToEdit.name);
      setTheme(decorToEdit.theme);
      setImage(decorToEdit.image);
      setDescription(decorToEdit.description);
      setPrice(decorToEdit.price.toString());
      setAdditionalPrice(decorToEdit.additionalPrice.toString());
      setIncludedInPackage(decorToEdit.includedInPackage);
    } else {
      setName('');
      setTheme('ملكي أبيض وفضي');
      setImage('https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=800&q=80');
      setDescription('');
      setPrice('28000');
      setAdditionalPrice('0');
      setIncludedInPackage(false);
    }
  }, [decorToEdit, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !price) return;

    const decorData: WeddingDecoration = {
      id: decorToEdit?.id || 'decor_' + Date.now(),
      businessId: currentBusiness?.id || 'biz_hall_1',
      name,
      theme,
      description,
      image: image || 'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=800&q=80',
      price: parseFloat(price) || 0,
      additionalPrice: parseFloat(additionalPrice) || 0,
      includedInPackage,
      isAvailable: true,
    };

    onSave(decorData);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={decorToEdit ? 'تعديل تصميم الكوشة والديكور' : 'إضافة تصميم كوشة وديكور جديد'}
      subtitle="تحديد الثيم، الزهور الطبيعية، ديكور المسرح، والأسعار"
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="اسم تصميم الكوشة / الديكور *"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="مثال: كوشة المرايا الملكية وزهور الليليوم"
        />

        <Input
          label="الثيم العام ونمط الألوان"
          value={theme}
          onChange={(e) => setTheme(e.target.value)}
          placeholder="مثال: ملكي كلاسيك أبيض وفضي"
        />

        <div className="grid grid-cols-2 gap-3">
          <Input
            label={`سعر التصميم (${currency}) *`}
            type="number"
            required
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="28000"
          />
          <Input
            label={`سعر إضافي للترقية (${currency})`}
            type="number"
            value={additionalPrice}
            onChange={(e) => setAdditionalPrice(e.target.value)}
            placeholder="0"
          />
        </div>

        <Input
          label="رابط صورة الكوشة"
          value={image}
          onChange={(e) => setImage(e.target.value)}
          placeholder="https://..."
        />

        <Textarea
          label="تفاصيل الديكور والإضاءة والزهور"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="شرح نوع الزهور المستخدمة، خامات المسرح، الإضاءات الموجهة..."
        />

        <label className="flex items-center gap-2 text-xs font-bold text-[#1E293B] cursor-pointer">
          <input
            type="checkbox"
            checked={includedInPackage}
            onChange={(e) => setIncludedInPackage(e.target.checked)}
            className="accent-[#582F8E] rounded"
          />
          مشمولة ضمن الباقات الملكية الأساسية
        </label>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
          <Button variant="ghost" onClick={onClose} type="button">
            إلغاء
          </Button>
          <Button variant="primary" type="submit">
            {decorToEdit ? 'حفظ التعديلات' : 'إضافة الديكور'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
