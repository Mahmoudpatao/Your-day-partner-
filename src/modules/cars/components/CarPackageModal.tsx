import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { CarPackage, VehicleCategory } from '../types';
import { carStorage } from '../services/carStorage';
import { useAuth } from '../../../context/AuthContext';

interface CarPackageModalProps {
  isOpen: boolean;
  onClose: () => void;
  pkg?: CarPackage | null;
  onSuccess: () => void;
}

export const CarPackageModal: React.FC<CarPackageModalProps> = ({
  isOpen,
  onClose,
  pkg,
  onSuccess,
}) => {
  const { currentBusiness, currentBranchId, currency } = useAuth();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [vehicleCategory, setVehicleCategory] = useState<VehicleCategory>('luxury_sedan');
  const [durationHours, setDurationHours] = useState('6');
  const [includedHours, setIncludedHours] = useState('6');
  const [includedTrips, setIncludedTrips] = useState('3');
  const [driverIncluded, setDriverIncluded] = useState(true);
  const [basePrice, setBasePrice] = useState('12000');
  const [preparationBufferMinutes, setPreparationBufferMinutes] = useState('60');
  const [postTripBufferMinutes, setPostTripBufferMinutes] = useState('45');
  const [addonsText, setAddonsText] = useState('');
  const [active, setActive] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (pkg) {
      setName(pkg.name);
      setDescription(pkg.description);
      setVehicleCategory(pkg.vehicleCategory);
      setDurationHours(String(pkg.durationHours));
      setIncludedHours(String(pkg.includedHours));
      setIncludedTrips(String(pkg.includedTrips));
      setDriverIncluded(pkg.driverIncluded);
      setBasePrice(String(pkg.basePrice));
      setPreparationBufferMinutes(String(pkg.preparationBufferMinutes));
      setPostTripBufferMinutes(String(pkg.postTripBufferMinutes));
      setAddonsText(pkg.includedAddons.join('\n'));
      setActive(pkg.active);
    } else {
      setName('');
      setDescription('');
      setVehicleCategory('luxury_sedan');
      setDurationHours('6');
      setIncludedHours('6');
      setIncludedTrips('3');
      setDriverIncluded(true);
      setBasePrice('12000');
      setPreparationBufferMinutes('60');
      setPostTripBufferMinutes('45');
      setAddonsText('تزيين طبيعي بالورود للكبوت والمقابض\nشريط ساتان كلاسيكي أبيض\nسائق بزي رسمي كامل');
      setActive(true);
    }
    setError(null);
  }, [pkg, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      if (!name.trim()) {
        setError('يرجى إدخال اسم باقة الزفاف.');
        return;
      }

      const addons = addonsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const pkgData: CarPackage = {
        id: pkg ? pkg.id : `pkg_${Date.now()}`,
        providerId: pkg?.providerId || 'prov_egypt_1',
        businessId: currentBusiness?.id || 'biz_cars_1',
        branchId: currentBranchId !== 'all' ? currentBranchId : undefined,
        name: name.trim(),
        description: description.trim(),
        durationHours: Math.max(1, parseFloat(durationHours) || 6),
        includedHours: Math.max(1, parseFloat(includedHours) || 6),
        includedTrips: Math.max(1, parseInt(includedTrips) || 3),
        vehicleCategory,
        driverIncluded,
        basePrice: Math.max(0, parseFloat(basePrice) || 0),
        includedAddons: addons,
        preparationBufferMinutes: Math.max(0, parseInt(preparationBufferMinutes) || 60),
        postTripBufferMinutes: Math.max(0, parseInt(postTripBufferMinutes) || 45),
        active,
        createdAt: pkg?.createdAt || new Date().toISOString(),
      };

      carStorage.savePackage(pkgData);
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
      title={pkg ? 'تعديل باقة سيارات الزفاف' : 'إنشاء باقة زفاف جديدة'}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl font-medium">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label="اسم الباقة *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثال: باقة زفة العروسين الملكية"
            required
          />
          <Select
            label="فئة السيارة المخصصة *"
            value={vehicleCategory}
            onChange={(e) => setVehicleCategory(e.target.value as VehicleCategory)}
            options={[
              { value: 'luxury_sedan', label: 'سيدان فاخرة (Luxury Sedan)' },
              { value: 'premium_sedan', label: 'سيدان بريميوم (Premium Sedan)' },
              { value: 'suv', label: 'دفع رباعي فارهة (SUV)' },
              { value: 'wedding_classic', label: 'كلاسيك زفاف فينتاج (Classic Vintage)' },
              { value: 'limousine', label: 'ليموزين سترتش ممتدة (Limousine)' },
              { value: 'luxury_van', label: 'فان VIP للمواكب (Luxury Van)' },
              { value: 'convertible', label: 'كابورليه مكشوفة (Convertible)' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Input
            label={`السعر الأساسي للباقة (${currency}) *`}
            type="number"
            value={basePrice}
            onChange={(e) => setBasePrice(e.target.value)}
            min="0"
            required
          />
          <Input
            label="عدد الساعات المشمولة *"
            type="number"
            value={includedHours}
            onChange={(e) => setIncludedHours(e.target.value)}
            min="1"
            required
          />
          <Input
            label="عدد المشاوير / الوقفات المشمولة"
            type="number"
            value={includedTrips}
            onChange={(e) => setIncludedTrips(e.target.value)}
            min="1"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl">
          <Input
            label="هامش وقت تجهيز وتزيين السيارة (بالدقائق) *"
            type="number"
            value={preparationBufferMinutes}
            onChange={(e) => setPreparationBufferMinutes(e.target.value)}
            min="0"
            max="300"
            required
          />
          <Input
            label="هامش وقت عودة وفحص السيارة (بالدقائق) *"
            type="number"
            value={postTripBufferMinutes}
            onChange={(e) => setPostTripBufferMinutes(e.target.value)}
            min="0"
            max="300"
            required
          />
        </div>

        <div className="flex items-center gap-6 p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl">
          <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#1E293B]">
            <input
              type="checkbox"
              checked={driverIncluded}
              onChange={(e) => setDriverIncluded(e.target.checked)}
              className="w-4 h-4 text-[#582F8E] rounded focus:ring-[#582F8E]"
            />
            <span>السائق الخاص مشمول في سعر الباقة (Chauffeur Included)</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#1E293B]">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="w-4 h-4 text-[#582F8E] rounded focus:ring-[#582F8E]"
            />
            <span>الباقة نشطة ومتاحة للعرض</span>
          </label>
        </div>

        <Textarea
          label="المميزات والخدمات المشمولة (سطر لكل ميزة)"
          value={addonsText}
          onChange={(e) => setAddonsText(e.target.value)}
          placeholder="تزيين طبيعي بالورود للكبوت والمقابض&#10;شريط ساتان كلاسيكي أبيض"
          rows={3}
        />

        <Textarea
          label="وصف الباقة وشروطها"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="تفاصيل خط السير المقترح ومناطق التغطية..."
          rows={2}
        />

        <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
          <Button variant="secondary" type="button" onClick={onClose}>
            إلغاء
          </Button>
          <Button variant="primary" type="submit">
            {pkg ? 'حفظ التعديلات' : 'إنشاء الباقة'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
