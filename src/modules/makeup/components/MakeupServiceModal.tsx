import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { MakeupService, MakeupServiceCategory, ServiceLocationType, TargetAudience } from '../types';
import { makeupStorage } from '../services/makeupStorage';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';

interface MakeupServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  service?: MakeupService | null;
  onSuccess: () => void;
}

export const MakeupServiceModal: React.FC<MakeupServiceModalProps> = ({
  isOpen,
  onClose,
  service,
  onSuccess,
}) => {
  const { currentBusiness, currentUser } = useAuth();
  const branches = storage.getBranches(currentBusiness?.id);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<MakeupServiceCategory>('bridal');
  const [targetAudience, setTargetAudience] = useState<TargetAudience>('bride');
  const [locationType, setLocationType] = useState<ServiceLocationType>('both');
  const [branchId, setBranchId] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('240');
  const [bufferBefore, setBufferBefore] = useState('45');
  const [bufferAfter, setBufferAfter] = useState('45');
  const [price, setPrice] = useState('18000');
  const [depositRequired, setDepositRequired] = useState('5000');
  const [includedServicesText, setIncludedServicesText] = useState('');
  const [trialIncluded, setTrialIncluded] = useState(true);
  const [trialPrice, setTrialPrice] = useState('0');
  const [active, setActive] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (service) {
      setName(service.name);
      setDescription(service.description);
      setCategory(service.category);
      setTargetAudience(service.targetAudience);
      setLocationType(service.locationType);
      setBranchId(service.branchId || '');
      setDurationMinutes(String(service.durationMinutes));
      setBufferBefore(String(service.bufferMinutesBefore));
      setBufferAfter(String(service.bufferMinutesAfter));
      setPrice(String(service.price));
      setDepositRequired(String(service.depositRequired));
      setIncludedServicesText((service.includedServices || []).join('\n'));
      setTrialIncluded(service.trialSessionIncluded);
      setTrialPrice(String(service.trialSessionPrice || 0));
      setActive(service.active);
    } else {
      setName('');
      setDescription('');
      setCategory('bridal');
      setTargetAudience('bride');
      setLocationType('both');
      setBranchId('');
      setDurationMinutes('240');
      setBufferBefore('45');
      setBufferAfter('45');
      setPrice('15000');
      setDepositRequired('5000');
      setIncludedServicesText('بروفة مسبقة (Trial Session)\nتهيئة وترطيب عميق للبشرة\nرموش طبيعية 3D\nتسريحة شعر أو لفة طرحة\nحقيبة تاتش أب مجانية');
      setTrialIncluded(true);
      setTrialPrice('0');
      setActive(true);
    }
    setError(null);
  }, [service, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      if (!name.trim()) {
        setError('يرجى إدخال اسم الباقة أو الخدمة.');
        return;
      }

      const includedServices = includedServicesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const resolvedBusinessId = currentBusiness?.id || service?.businessId || '';
      const resolvedProviderId = service?.providerId || currentBusiness?.providerId || '';

      if (!resolvedBusinessId || !resolvedProviderId) {
        setError('تعذر تحديد سياق النشاط أو المزود.');
        return;
      }

      const serviceData: MakeupService = {
        id: service ? service.id : `srv_mu_${Date.now()}`,
        providerId: resolvedProviderId,
        businessId: resolvedBusinessId,
        branchId: branchId || undefined,
        name: name.trim(),
        description: description.trim(),
        category,
        targetAudience,
        locationType,
        durationMinutes: Math.max(15, parseInt(durationMinutes) || 60),
        bufferMinutesBefore: Math.max(0, parseInt(bufferBefore) || 0),
        bufferMinutesAfter: Math.max(0, parseInt(bufferAfter) || 0),
        price: Math.max(0, parseFloat(price) || 0),
        depositRequired: Math.max(0, parseFloat(depositRequired) || 0),
        includedServices,
        trialSessionIncluded: trialIncluded,
        trialSessionPrice: trialIncluded ? 0 : Math.max(0, parseFloat(trialPrice) || 0),
        active,
        createdAt: service?.createdAt || new Date().toISOString(),
      };

      makeupStorage.saveService(serviceData, currentUser?.id);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'حدث خطأ أثناء حفظ الباقة');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={service ? 'تعديل باقة التجميل' : 'إنشاء باقة تجميل / خدمة جديدة'}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label="اسم الباقة أو الخدمة *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثال: باقة العروس الملكية VIP"
            required
          />

          <Select
            label="تصنيف الخدمة *"
            value={category}
            onChange={(e) => setCategory(e.target.value as MakeupServiceCategory)}
            options={[
              { value: 'bridal', label: 'ميكب زفاف وعرائس (Bridal)' },
              { value: 'engagement', label: 'ميكب خطوبة وكتب كتاب (Engagement)' },
              { value: 'soiree', label: 'ميكب سواريه وسهرة (Soiree)' },
              { value: 'companion', label: 'مرافقات ووالدة العروس (Companions)' },
              { value: 'photoshoot', label: 'جلسات تصوير وفوتوسيشن (Photoshoot)' },
              { value: 'hair_styling', label: 'تسريحات شعر ولفات حجاب (Hair & Veiling)' },
              { value: 'skincare', label: 'عناية وترطيب بشرة العروس (Bridal Skincare)' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Select
            label="الفئة المستهدفة *"
            value={targetAudience}
            onChange={(e) => setTargetAudience(e.target.value as TargetAudience)}
            options={[
              { value: 'bride', label: 'العروس (Bride)' },
              { value: 'mother_of_bride', label: 'والدة العروس / العريس' },
              { value: 'bridesmaids', label: 'وصيفات العروس (Bridesmaids)' },
              { value: 'guest', label: 'ضيفة / مرافقة عامة' },
            ]}
          />

          <Select
            label="مكان تقديم الخدمة *"
            value={locationType}
            onChange={(e) => setLocationType(e.target.value as ServiceLocationType)}
            options={[
              { value: 'both', label: 'الصالون أو خارجي (Studio & Home/Venue)' },
              { value: 'studio', label: 'في الاستوديو / الصالون فقط (Studio Only)' },
              { value: 'home', label: 'منزلي / فندقي فقط (Home/Hotel Only)' },
              { value: 'venue', label: 'في قاعة الزفاف مباشرة (Venue Only)' },
            ]}
          />

          <Select
            label="الفرع المخصص"
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            options={[
              { value: '', label: 'متاح لجميع الفروع' },
              ...branches.map((b) => ({ value: b.id, label: b.name })),
            ]}
          />
        </div>

        {/* Time, Buffers & Pricing Engine */}
        <div className="p-3 bg-purple-50/50 rounded-2xl border border-purple-100 space-y-3">
          <div className="text-xs font-bold text-[#582F8E] flex items-center gap-1.5">
            <span>⏱️ مدة الجلسة والفترات العازلة لمنع التداخل (Buffer Times Engine)</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Input
              label="مدة الجلسة (بالدقائق) *"
              type="number"
              min="15"
              step="15"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              helperText={`${Math.floor(parseInt(durationMinutes || '0') / 60)} س و ${parseInt(durationMinutes || '0') % 60} د`}
            />

            <Input
              label="فترة عازلة قبل الجلسة (تجهيز وتعقيم) *"
              type="number"
              min="0"
              step="5"
              value={bufferBefore}
              onChange={(e) => setBufferBefore(e.target.value)}
              helperText="لتعقيم الفرش وتهيئة المكان"
            />

            <Input
              label="فترة عازلة بعد الجلسة (تنظيف وتوضيب) *"
              type="number"
              min="0"
              step="5"
              value={bufferAfter}
              onChange={(e) => setBufferAfter(e.target.value)}
              helperText="لتطهير الأدوات واستراحة الخبيرة"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            <Input
              label="السعر الأساسي للباقة (ج.م) *"
              type="number"
              min="0"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />

            <Input
              label="الحد الأدنى للعربون المطلوب (ج.م) *"
              type="number"
              min="0"
              value={depositRequired}
              onChange={(e) => setDepositRequired(e.target.value)}
            />
          </div>
        </div>

        {/* Trial Session Settings */}
        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-700 cursor-pointer flex items-center gap-2">
              <input
                type="checkbox"
                checked={trialIncluded}
                onChange={(e) => setTrialIncluded(e.target.checked)}
                className="w-4 h-4 rounded text-[#582F8E] focus:ring-[#582F8E]"
              />
              تتضمن جلسة بروفة مجانية مسبقة للعروس (Trial Session Included)
            </label>
          </div>

          {!trialIncluded && (
            <div className="pt-2">
              <Input
                label="سعر جلسة البروفة الاختيارية المنفصلة (ج.م)"
                type="number"
                min="0"
                value={trialPrice}
                onChange={(e) => setTrialPrice(e.target.value)}
                placeholder="2000"
              />
            </div>
          )}
        </div>

        <Textarea
          label="الخدمات والمزايا المشمولة في الباقة (اكتب كل خدمة في سطر)"
          value={includedServicesText}
          onChange={(e) => setIncludedServicesText(e.target.value)}
          rows={4}
          placeholder="جلسة بروفة مسبقة&#10;رموش طبيعية 3D&#10;تسريحة شعر أو لفة طرحة"
        />

        <Textarea
          label="وصف الباقة وتفاصيلها"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          placeholder="تفاصيل المنتجات والبراندات ومميزات الباقة..."
        />

        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-slate-700 cursor-pointer flex items-center gap-2">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="w-4 h-4 rounded text-[#582F8E] focus:ring-[#582F8E]"
            />
            الباقة نشطة ومتاحة للحجز والظهور
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <Button type="button" variant="ghost" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary">
            {service ? 'حفظ التعديلات' : 'إنشاء الباقة'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
