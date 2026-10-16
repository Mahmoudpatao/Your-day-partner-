import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { FlowerService } from '../types';
import { flowerStorage } from '../services/flowerStorage';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';

interface FlowerServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  service?: FlowerService | null;
}

export const FlowerServiceModal: React.FC<FlowerServiceModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  service,
}) => {
  const { currentBusiness, currentUser, currency } = useAuth();
  const businessId = currentBusiness?.id || 'biz_flowers_1';
  const branches = storage.getBranches(businessId);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [serviceType, setServiceType] = useState<FlowerService['serviceType']>('venue_decoration');
  const [durationMinutes, setDurationMinutes] = useState('180');
  const [price, setPrice] = useState('3500');
  const [bufferMinutesBefore, setBufferMinutesBefore] = useState('30');
  const [bufferMinutesAfter, setBufferMinutesAfter] = useState('30');
  const [branchId, setBranchId] = useState('');
  const [active, setActive] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (service) {
      setName(service.name);
      setDescription(service.description);
      setServiceType(service.serviceType);
      setDurationMinutes(service.durationMinutes.toString());
      setPrice(service.price.toString());
      setBufferMinutesBefore(service.bufferMinutesBefore.toString());
      setBufferMinutesAfter(service.bufferMinutesAfter.toString());
      setBranchId(service.branchId || '');
      setActive(service.active);
    } else {
      setName('');
      setDescription('');
      setServiceType('venue_decoration');
      setDurationMinutes('180');
      setPrice('3500');
      setBufferMinutesBefore('30');
      setBufferMinutesAfter('30');
      setBranchId('');
      setActive(true);
    }
    setError(null);
  }, [service, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('يرجى إدخال اسم الخدمة');
      return;
    }

    const priceNum = parseFloat(price);
    if (isNaN(priceNum) || priceNum < 0) {
      setError('يرجى إدخال سعر صحيح للخدمة');
      return;
    }

    try {
      const serviceObj: FlowerService = {
        id: service?.id || `srv_fl_${Date.now()}`,
        providerId: currentBusiness?.providerId || 'prov_egypt_1',
        businessId,
        branchId: branchId || undefined,
        name: name.trim(),
        description: description.trim(),
        serviceType,
        durationMinutes: parseInt(durationMinutes, 10) || 60,
        price: priceNum,
        bufferMinutesBefore: parseInt(bufferMinutesBefore, 10) || 0,
        bufferMinutesAfter: parseInt(bufferMinutesAfter, 10) || 0,
        active,
        createdAt: service?.createdAt || new Date().toISOString(),
      };

      flowerStorage.saveService(serviceObj, currentUser?.id);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'حدث خطأ أثناء حفظ الخدمة');
    }
  };

  const branchOptions = [
    { value: '', label: 'جميع الفروع (شامل)' },
    ...branches.map((b) => ({ value: b.id, label: b.name })),
  ];

  const serviceTypeOptions = [
    { value: 'venue_decoration', label: 'تنسيق وديكور القاعة والمسرح' },
    { value: 'car_floral_setup', label: 'تزيين سيارة الزفاف بالورود' },
    { value: 'design_consultation', label: 'جلسة استشارة وتصميم باليتة الزهور' },
    { value: 'onsite_installation', label: 'تركيب الموقع والكوشة الميداني' },
    { value: 'dismantling_pickup', label: 'فك واسترجاع الفازات والأعمدة بعد الفرح' },
    { value: 'delivery', label: 'توصيل مبرد متخصص للمسكات والزهور' },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={service ? 'تعديل خدمة التنسيق والديكور' : 'إضافة خدمة تنسيق جديدة'}
      subtitle="إدارة خدمات الديكور الميداني، تجهيز القاعات، تزيين السيارات واللوجستيات"
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 text-xs bg-rose-50 text-rose-700 border border-rose-200 rounded-xl">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label="اسم الخدمة *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثال: تنسيق كوشة العروس والمسرح"
            required
          />
          <Select
            label="نوع الخدمة"
            value={serviceType}
            onChange={(e) => setServiceType(e.target.value as any)}
            options={serviceTypeOptions}
          />
        </div>

        <Textarea
          label="وصف الخدمة ومواصفات التنفيذ"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="تفاصيل التجهيز، نوع الستاندات المستخدمة وعدد العمالة الميدانية..."
          rows={2}
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Input
            label={`سعر الخدمة (${currency || 'ج.م'}) *`}
            type="number"
            min="0"
            step="10"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
          />
          <Input
            label="مدة التنفيذ (بالدقائق)"
            type="number"
            min="10"
            step="10"
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(e.target.value)}
          />
          <Select
            label="الفرع المخصص"
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            options={branchOptions}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
          <Input
            label="فترة التجهيز قبل (دقائق)"
            type="number"
            min="0"
            step="5"
            value={bufferMinutesBefore}
            onChange={(e) => setBufferMinutesBefore(e.target.value)}
          />
          <Input
            label="فترة الترتيب بعد (دقائق)"
            type="number"
            min="0"
            step="5"
            value={bufferMinutesAfter}
            onChange={(e) => setBufferMinutesAfter(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2 pt-2">
          <input
            type="checkbox"
            id="serviceActive"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            className="w-4 h-4 rounded text-[#582F8E] focus:ring-[#582F8E] border-slate-300"
          />
          <label htmlFor="serviceActive" className="text-xs text-[#1E293B] font-medium cursor-pointer">
            الخدمة نشطة ومتاحة للاختيار في عقود الزفاف
          </label>
        </div>

        <div className="flex items-center justify-end gap-2 pt-4 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary">
            {service ? 'تحديث الخدمة' : 'إضافة الخدمة'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
