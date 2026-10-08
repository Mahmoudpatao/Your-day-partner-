import React, { useState, useEffect } from 'react';
import { Music, Clock, Sparkles } from 'lucide-react';
import { WeddingEntertainment } from '../types';
import { useAuth } from '../../../context/AuthContext';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { Input, Textarea, Select } from '../../../components/common/FormInputs';

interface EntertainmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  entertainmentToEdit?: WeddingEntertainment | null;
  onSave: (ent: WeddingEntertainment) => void;
}

export const EntertainmentModal: React.FC<EntertainmentModalProps> = ({
  isOpen,
  onClose,
  entertainmentToEdit,
  onSave,
}) => {
  const { currentBusiness, currency } = useAuth();

  const [name, setName] = useState('');
  const [type, setType] = useState<WeddingEntertainment['type']>('traditional_zaffa');
  const [price, setPrice] = useState('12000');
  const [durationMinutes, setDurationMinutes] = useState('45');
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (entertainmentToEdit) {
      setName(entertainmentToEdit.name);
      setType(entertainmentToEdit.type);
      setPrice(entertainmentToEdit.price.toString());
      setDurationMinutes(entertainmentToEdit.durationMinutes.toString());
      setDescription(entertainmentToEdit.description);
    } else {
      setName('');
      setType('traditional_zaffa');
      setPrice('12000');
      setDurationMinutes('45');
      setDescription('');
    }
  }, [entertainmentToEdit, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !price) return;

    const entData: WeddingEntertainment = {
      id: entertainmentToEdit?.id || 'ent_' + Date.now(),
      businessId: currentBusiness?.id || 'biz_hall_1',
      name,
      type,
      price: parseFloat(price) || 0,
      durationMinutes: parseInt(durationMinutes) || 45,
      description,
      isAvailable: true,
    };

    onSave(entData);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={entertainmentToEdit ? 'تعديل الفقرة الفنية والزفة' : 'إضافة فقرة فنية / زفة جديدة'}
      subtitle="إدارة الزفات الاستعراضية، عروض الفاير شو، والدي جي"
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="اسم الفقرة أو الفرقة *"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="مثال: زفة النجوم الإسكندرانية والفرقة الاستعراضية"
        />

        <div className="grid grid-cols-2 gap-3">
          <Select
            label="نوع الفقرة *"
            value={type}
            onChange={(e) => setType(e.target.value as any)}
            options={[
              { value: 'traditional_zaffa', label: 'زفة فلكلورية ومزمار بلدي' },
              { value: 'dj', label: 'عرض دي جي وهندسة صوت' },
              { value: 'fire_show', label: 'فاير شو وسباركيلز بارد' },
              { value: 'live_band', label: 'فرقة موسيقية / ساكسفون لايف' },
              { value: 'singer', label: 'مطرب / فنان' },
              { value: 'dancer', label: 'استعراض ورقص فلكلوري' },
              { value: 'other', label: 'فقرة أخرى' },
            ]}
          />

          <Input
            label="المدة التقديرية (بالدقائق)"
            type="number"
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(e.target.value)}
            placeholder="45"
          />
        </div>

        <Input
          label={`سعر الفقرة (${currency}) *`}
          type="number"
          required
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="12000"
        />

        <Textarea
          label="وصف تفصيلي للفقرة وتجهيزاتها"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="عدد أفراد الفرقة، الأدوات الموسيقية، خط سير الزفة..."
        />

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
          <Button variant="ghost" onClick={onClose} type="button">
            إلغاء
          </Button>
          <Button variant="primary" type="submit">
            {entertainmentToEdit ? 'حفظ التعديلات' : 'إضافة الفقرة'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
