import React, { useState, useEffect } from 'react';
import { Cake, Image } from 'lucide-react';
import { WeddingCake } from '../types';
import { useAuth } from '../../../context/AuthContext';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { Input, Textarea } from '../../../components/common/FormInputs';

interface CakeModalProps {
  isOpen: boolean;
  onClose: () => void;
  cakeToEdit?: WeddingCake | null;
  onSave: (cake: WeddingCake) => void;
}

export const CakeModal: React.FC<CakeModalProps> = ({
  isOpen,
  onClose,
  cakeToEdit,
  onSave,
}) => {
  const { currentBusiness, currency } = useAuth();

  const [name, setName] = useState('');
  const [image, setImage] = useState('');
  const [description, setDescription] = useState('');
  const [tiers, setTiers] = useState('4');
  const [servings, setServings] = useState('250');
  const [price, setPrice] = useState('7500');
  const [additionalPrice, setAdditionalPrice] = useState('0');
  const [includedInPackage, setIncludedInPackage] = useState(false);
  const [flavor, setFlavor] = useState('فانيليا فرنسية وشوكولاتة بلجيكية');

  useEffect(() => {
    if (cakeToEdit) {
      setName(cakeToEdit.name);
      setImage(cakeToEdit.image);
      setDescription(cakeToEdit.description);
      setTiers(cakeToEdit.tiers.toString());
      setServings(cakeToEdit.servings.toString());
      setPrice(cakeToEdit.price.toString());
      setAdditionalPrice(cakeToEdit.additionalPrice.toString());
      setIncludedInPackage(cakeToEdit.includedInPackage);
      setFlavor(cakeToEdit.flavor || '');
    } else {
      setName('');
      setImage('https://images.unsplash.com/photo-1535141192574-5d4897c13136?auto=format&fit=crop&w=800&q=80');
      setDescription('');
      setTiers('4');
      setServings('250');
      setPrice('7500');
      setAdditionalPrice('0');
      setIncludedInPackage(false);
      setFlavor('فانيليا فرنسية وشوكولاتة بلجيكية');
    }
  }, [cakeToEdit, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !price) return;

    const cakeData: WeddingCake = {
      id: cakeToEdit?.id || 'cake_' + Date.now(),
      businessId: currentBusiness?.id || 'biz_hall_1',
      name,
      image: image || 'https://images.unsplash.com/photo-1535141192574-5d4897c13136?auto=format&fit=crop&w=800&q=80',
      description,
      tiers: parseInt(tiers) || 3,
      servings: parseInt(servings) || 200,
      price: parseFloat(price) || 0,
      additionalPrice: parseFloat(additionalPrice) || 0,
      includedInPackage,
      flavor,
    };

    onSave(cakeData);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={cakeToEdit ? 'تعديل تورتة الزفاف' : 'إضافة تورتة زفاف جديدة'}
      subtitle="تحديد عدد الأدوار، سعة الحضور، النكهات، والأسعار"
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="اسم تورتة الزفاف *"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="مثال: تورتة اللؤلؤ الملكية - 5 أدوار"
        />

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="عدد الأدوار (Tiers)"
            type="number"
            value={tiers}
            onChange={(e) => setTiers(e.target.value)}
            placeholder="4"
          />
          <Input
            label="سعة التقديم (عدد الأفراد)"
            type="number"
            value={servings}
            onChange={(e) => setServings(e.target.value)}
            placeholder="250"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input
            label={`سعر التورتة (${currency}) *`}
            type="number"
            required
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="7500"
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
          label="النكهات والحشوات المميزة"
          value={flavor}
          onChange={(e) => setFlavor(e.target.value)}
          placeholder="مثال: ريد فيلفيت وشوكولاتة نوتيلا"
        />

        <Input
          label="رابط صورة التورتة"
          value={image}
          onChange={(e) => setImage(e.target.value)}
          placeholder="https://..."
        />

        <Textarea
          label="وصف تورتة الزفاف"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="شرح شكل التورتة والزهور والتزيين بالسكر..."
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
            {cakeToEdit ? 'حفظ التعديلات' : 'إضافة التورتة'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
