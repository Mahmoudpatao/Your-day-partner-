import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { AccessoryService, AccessoryServiceType } from '../types';

interface AccessoryServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (service: AccessoryService) => void;
  service?: AccessoryService | null;
  businessId: string;
  providerId: string;
  branchId?: string;
}

export const AccessoryServiceModal: React.FC<AccessoryServiceModalProps> = ({
  isOpen,
  onClose,
  onSave,
  service,
  businessId,
  providerId,
  branchId,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [serviceType, setServiceType] = useState<AccessoryServiceType>('fitting');
  const [price, setPrice] = useState<number>(500);
  const [durationMinutes, setDurationMinutes] = useState<number>(60);
  const [active, setActive] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (service) {
      setName(service.name || '');
      setDescription(service.description || '');
      setServiceType(service.serviceType || 'fitting');
      setPrice(service.price || 0);
      setDurationMinutes(service.durationMinutes || 60);
      setActive(service.active ?? true);
    } else {
      setName('');
      setDescription('');
      setServiceType('fitting');
      setPrice(600);
      setDurationMinutes(60);
      setActive(true);
    }
    setError(null);
  }, [service, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('اسم الخدمة مطلوب.');
      return;
    }
    if (price < 0) {
      setError('سعر الخدمة لا يمكن أن يكون سالباً.');
      return;
    }
    if (durationMinutes <= 0) {
      setError('مدة الخدمة يجب أن تكون أكبر من صفر.');
      return;
    }

    const savedService: AccessoryService = {
      id: service?.id || `srv_acc_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      providerId: service?.providerId || providerId || 'prov_egypt_1',
      businessId: service?.businessId || businessId || 'biz_accessories_1',
      branchId: service?.branchId || branchId,
      name: name.trim(),
      description: description.trim(),
      serviceType,
      price: Number(price),
      durationMinutes: Number(durationMinutes),
      active,
      createdAt: service?.createdAt || new Date().toISOString(),
    };

    onSave(savedService);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={service ? 'تعديل خدمة إكسسوارات' : 'إضافة خدمة جديدة'}
      subtitle="خدمات القياس والتنظيف والحفر والتوصيل الميداني"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
            {error}
          </div>
        )}

        <Input
          label="اسم الخدمة *"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="مثال: جلسة استشارة وقياس التاج مع الستايلست"
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Select
            label="نوع الخدمة *"
            value={serviceType}
            onChange={(e) => setServiceType(e.target.value as AccessoryServiceType)}
            options={[
              { value: 'fitting', label: 'جلسة قياس واستشارة (Fitting & Styling)' },
              { value: 'cleaning', label: 'تلميع وتعقيم مجوهرات (Ultrasonic Cleaning)' },
              { value: 'engraving', label: 'حفر ليزر مخصص للأسماء (Engraving)' },
              { value: 'delivery', label: 'توصيل مأمن واسترجاع (Delivery & Valet)' },
              { value: 'pickup', label: 'استلام مسبق من المعرض (Pickup)' },
              { value: 'styling_consultation', label: 'استشارة مظهر العروسين' },
              { value: 'packaging', label: 'تغليف هدايا وعلب فاخرة' },
              { value: 'repair', label: 'صيانة وترصيع أحجار (Repair)' },
            ]}
          />
          <Input
            label="السعر (ج.م) *"
            type="number"
            min="0"
            required
            value={price}
            onChange={(e) => setPrice(Number(e.target.value))}
          />
          <Input
            label="المدة التقديرية (بالدقائق) *"
            type="number"
            min="5"
            required
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(Number(e.target.value))}
          />
        </div>

        <Textarea
          label="تفاصيل الخدمة"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="شرح الخدمة والمميزات والشروط..."
        />

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary">
            {service ? 'حفظ التعديلات' : 'إضافة الخدمة'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
