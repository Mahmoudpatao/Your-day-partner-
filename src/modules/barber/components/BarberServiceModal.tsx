import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { BarberService, BarberServiceCategory, BarberLocationType } from '../types';
import { barberStorage } from '../services/barberStorage';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';

interface BarberServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  service?: BarberService | null;
  onSuccess: () => void;
}

export const BarberServiceModal: React.FC<BarberServiceModalProps> = ({
  isOpen,
  onClose,
  service,
  onSuccess,
}) => {
  const { currentBusiness, currentUser, currency } = useAuth();
  const branches = storage.getBranches(currentBusiness?.id);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<BarberServiceCategory>('groom_package');
  const [locationType, setLocationType] = useState<BarberLocationType>('shop');
  const [branchId, setBranchId] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('60');
  const [bufferBeforeMinutes, setBufferBeforeMinutes] = useState('15');
  const [bufferAfterMinutes, setBufferAfterMinutes] = useState('15');
  const [price, setPrice] = useState('1000');
  const [depositRequired, setDepositRequired] = useState('300');
  const [includedServicesText, setIncludedServicesText] = useState('');
  const [isGroomPackage, setIsGroomPackage] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (service) {
      setName(service.name);
      setDescription(service.description);
      setCategory(service.category);
      setLocationType(service.locationType);
      setBranchId(service.branchId || '');
      setDurationMinutes(String(service.durationMinutes));
      setBufferBeforeMinutes(String(service.bufferMinutesBefore));
      setBufferAfterMinutes(String(service.bufferMinutesAfter));
      setPrice(String(service.price));
      setDepositRequired(String(service.depositRequired));
      setIncludedServicesText((service.includedServices || []).join('\n'));
      setIsGroomPackage(service.isGroomPackage);
    } else {
      setName('');
      setDescription('');
      setCategory('groom_package');
      setLocationType('shop');
      setBranchId('');
      setDurationMinutes('60');
      setBufferBeforeMinutes('15');
      setBufferAfterMinutes('15');
      setPrice('1500');
      setDepositRequired('500');
      setIncludedServicesText('قص وتصفيف الشعر الاحترافي\nتهذيب اللحية بالبخار والمنشفة الساخنة\nتنظيف بشرة وماسك نضارة');
      setIsGroomPackage(true);
    }
    setError(null);
  }, [service, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      if (!name.trim()) {
        setError('يرجى إدخال اسم الخدمة أو الباقة.');
        return;
      }

      const numPrice = Number(price);
      if (isNaN(numPrice) || numPrice < 0) {
        setError('سعر الخدمة يجب أن يكون رقماً موجباً أو صفراً.');
        return;
      }

      const numDuration = Number(durationMinutes);
      if (isNaN(numDuration) || numDuration <= 0) {
        setError('مدة الخدمة يجب أن تكون أكبر من صفر بالدقائق.');
        return;
      }

      const includedServices = includedServicesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const payload: BarberService = {
        id: service ? service.id : `srv_barb_${Date.now()}`,
        providerId: currentBusiness?.providerId || 'prov_egypt_1',
        businessId: currentBusiness?.id || 'biz_barber_1',
        branchId: branchId || undefined,
        name: name.trim(),
        description: description.trim(),
        category,
        locationType,
        durationMinutes: numDuration,
        bufferMinutesBefore: Math.max(0, Number(bufferBeforeMinutes) || 0),
        bufferMinutesAfter: Math.max(0, Number(bufferAfterMinutes) || 0),
        price: numPrice,
        depositRequired: Math.max(0, Number(depositRequired) || 0),
        includedServices,
        isGroomPackage,
        active: true,
        createdAt: service ? service.createdAt : new Date().toISOString(),
      };

      barberStorage.saveService(payload, currentUser?.id);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'حدث خطأ أثناء حفظ الخدمة.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={service ? 'تعديل الخدمة أو الباقة' : 'إضافة خدمة أو باقة عريس جديدة'}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-right" dir="rtl">
        {error && (
          <div className="p-3 text-sm bg-rose-50 text-rose-700 border border-rose-200 rounded-lg">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="اسم الخدمة أو الباقة *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثال: باقة العريس الملكية VIP"
            required
          />

          <Select
            label="التصنيف الرئيسي *"
            value={category}
            onChange={(e) => setCategory(e.target.value as BarberServiceCategory)}
            options={[
              { value: 'groom_package', label: 'باقة متكاملة لتجهيز العريس (Groom Package)' },
              { value: 'combo', label: 'كومبو شعر ولحية (Hair & Beard Combo)' },
              { value: 'haircut', label: 'قص وتصفيف الشعر (Haircut & Styling)' },
              { value: 'beard', label: 'حلاقة وتهذيب اللحية (Beard Grooming)' },
              { value: 'skin_care', label: 'عناية وتنظيف البشرة (Skin Care)' },
              { value: 'styling', label: 'تصفيف واستشوار خاص (Styling)' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Select
            label="مكان تقديم الخدمة *"
            value={locationType}
            onChange={(e) => setLocationType(e.target.value as BarberLocationType)}
            options={[
              { value: 'shop', label: 'داخل صالون الحلاقة (In-Shop)' },
              { value: 'home_visit', label: 'زيارة منزلية أو فندق (Home / Hotel Visit)' },
              { value: 'venue', label: 'في قاعة الزفاف مباشرة (Venue)' },
              { value: 'both', label: 'متاح في الصالون وخارجياً (Both)' },
            ]}
          />

          <Select
            label="الفرع المتاح فيه"
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            options={[
              { value: '', label: 'كافة الفروع' },
              ...branches.map((b) => ({ value: b.id, label: b.name })),
            ]}
          />

          <div className="flex items-center gap-2 pt-6">
            <input
              type="checkbox"
              id="isGroomPackage"
              checked={isGroomPackage}
              onChange={(e) => setIsGroomPackage(e.target.checked)}
              className="w-4 h-4 text-[#582F8E] rounded border-slate-300 focus:ring-[#582F8E]"
            />
            <label htmlFor="isGroomPackage" className="text-xs font-semibold text-slate-700 cursor-pointer">
              تمييز كباقة عريس رسمية (VIP Groom)
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
          <Input
            label="المدة (بالدقائق) *"
            type="number"
            min="5"
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(e.target.value)}
            required
          />

          <Input
            label="عازل ما قبل (تعقيم وتجهيز)"
            type="number"
            min="0"
            value={bufferBeforeMinutes}
            onChange={(e) => setBufferBeforeMinutes(e.target.value)}
          />

          <Input
            label="عازل ما بعد (تنظيف)"
            type="number"
            min="0"
            value={bufferAfterMinutes}
            onChange={(e) => setBufferAfterMinutes(e.target.value)}
          />

          <Input
            label={`السعر (${currency}) *`}
            type="number"
            min="0"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label={`العربون المطلوب للتأكيد (${currency})`}
            type="number"
            min="0"
            value={depositRequired}
            onChange={(e) => setDepositRequired(e.target.value)}
            placeholder="مثال: 500"
          />

          <Textarea
            label="الوصف والشرح التسويقي"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            placeholder="تفاصيل ما تتضمنه الباقة ولماذا هي الخيار الأفضل للعريس..."
          />
        </div>

        <Textarea
          label="الخدمات المشمولة في الباقة (اكتب كل خدمة في سطر منفصل)"
          value={includedServicesText}
          onChange={(e) => setIncludedServicesText(e.target.value)}
          rows={3}
          placeholder="قص وتصفيف الشعر&#10;تهذيب الذقن بالمناشف الساخنة&#10;ماسك كولاجين وماسك الذهب"
        />

        <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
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
