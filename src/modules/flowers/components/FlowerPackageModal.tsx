import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { FlowerPackage } from '../types';
import { flowerStorage } from '../services/flowerStorage';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';

interface FlowerPackageModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  pkg?: FlowerPackage | null;
}

export const FlowerPackageModal: React.FC<FlowerPackageModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  pkg,
}) => {
  const { currentBusiness, currentUser, currency } = useAuth();
  const businessId = currentBusiness?.id || 'biz_flowers_1';
  const branches = storage.getBranches(businessId);
  const arrangements = flowerStorage.getArrangements(businessId);
  const services = flowerStorage.getServices(businessId);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [tier, setTier] = useState<FlowerPackage['tier']>('gold');
  const [price, setPrice] = useState('15000');
  const [depositRequired, setDepositRequired] = useState('5000');
  const [estimatedPreparationHours, setEstimatedPreparationHours] = useState('8');
  const [branchId, setBranchId] = useState('');
  const [selectedArrangementIds, setSelectedArrangementIds] = useState<string[]>([]);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [active, setActive] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (pkg) {
      setName(pkg.name);
      setDescription(pkg.description);
      setTier(pkg.tier);
      setPrice(pkg.price.toString());
      setDepositRequired(pkg.depositRequired.toString());
      setEstimatedPreparationHours(pkg.estimatedPreparationHours.toString());
      setBranchId(pkg.branchId || '');
      setSelectedArrangementIds(pkg.includedArrangementIds || []);
      setSelectedServiceIds(pkg.includedServiceIds || []);
      setActive(pkg.active);
    } else {
      setName('');
      setDescription('');
      setTier('gold');
      setPrice('15000');
      setDepositRequired('5000');
      setEstimatedPreparationHours('8');
      setBranchId('');
      setSelectedArrangementIds([]);
      setSelectedServiceIds([]);
      setActive(true);
    }
    setError(null);
  }, [pkg, isOpen]);

  const toggleArrangement = (id: string) => {
    setSelectedArrangementIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleService = (id: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('يرجى إدخال اسم الباقة');
      return;
    }

    const priceNum = parseFloat(price);
    const depositNum = parseFloat(depositRequired);
    if (isNaN(priceNum) || priceNum <= 0) {
      setError('يرجى إدخال سعر صحيح للباقة');
      return;
    }

    // Build itemsSummary from selected arrangements & services
    const itemsSummary: string[] = [
      ...arrangements.filter((a) => selectedArrangementIds.includes(a.id)).map((a) => a.name),
      ...services.filter((s) => selectedServiceIds.includes(s.id)).map((s) => s.name),
    ];

    try {
      const pkgObj: FlowerPackage = {
        id: pkg?.id || `pkg_fl_${Date.now()}`,
        providerId: currentBusiness?.providerId || 'prov_egypt_1',
        businessId,
        branchId: branchId || undefined,
        name: name.trim(),
        description: description.trim(),
        tier,
        includedArrangementIds: selectedArrangementIds,
        includedServiceIds: selectedServiceIds,
        itemsSummary,
        price: priceNum,
        depositRequired: isNaN(depositNum) ? Math.round(priceNum * 0.3) : depositNum,
        estimatedPreparationHours: parseFloat(estimatedPreparationHours) || 6,
        active,
        createdAt: pkg?.createdAt || new Date().toISOString(),
      };

      flowerStorage.savePackage(pkgObj, currentUser?.id);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'حدث خطأ أثناء حفظ الباقة');
    }
  };

  const branchOptions = [
    { value: '', label: 'جميع الفروع (شامل)' },
    ...branches.map((b) => ({ value: b.id, label: b.name })),
  ];

  const tierOptions = [
    { value: 'silver', label: 'الباقة الفضية (Silver)' },
    { value: 'gold', label: 'الباقة الذهبية (Gold)' },
    { value: 'royal_vip', label: 'الباقة الملكية (Royal VIP)' },
    { value: 'custom', label: 'باقة مصممة خصيصاً (Custom)' },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={pkg ? 'تعديل باقة زهور الزفاف' : 'إنشاء باقة زفاف متكاملة'}
      subtitle="تجميع مسكات العروس، كوشة القاعة، طاولات المعازيم والسيارة في باقة موحدة"
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 text-xs bg-rose-50 text-rose-700 border border-rose-200 rounded-xl">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label="اسم الباقة *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثال: الباقة الملكية المتكاملة للزفاف"
            required
          />
          <Select
            label="مستوى الباقة (Tier)"
            value={tier}
            onChange={(e) => setTier(e.target.value as any)}
            options={tierOptions}
          />
        </div>

        <Textarea
          label="وصف الباقة ومميزاتها"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="تشمل باقة العروس الطبيعية مع 10 سنتربيس وطوق السيارة..."
          rows={2}
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Input
            label={`سعر الباقة الإجمالي (${currency || 'ج.م'}) *`}
            type="number"
            min="0"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
          />
          <Input
            label={`العربون المطلوب (${currency || 'ج.م'}) *`}
            type="number"
            min="0"
            value={depositRequired}
            onChange={(e) => setDepositRequired(e.target.value)}
            required
          />
          <Input
            label="ساعات العمل والتحضير المقدرة"
            type="number"
            min="1"
            value={estimatedPreparationHours}
            onChange={(e) => setEstimatedPreparationHours(e.target.value)}
          />
        </div>

        <Select
          label="الفرع المخصص"
          value={branchId}
          onChange={(e) => setBranchId(e.target.value)}
          options={branchOptions}
        />

        {/* Arrangements Selector */}
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
          <h4 className="text-xs font-bold text-[#1E293B] mb-2">
            التنسيقات والمسكات المشمولة في الباقة ({selectedArrangementIds.length})
          </h4>
          <div className="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {arrangements.map((arr) => {
              const isSelected = selectedArrangementIds.includes(arr.id);
              return (
                <label
                  key={arr.id}
                  className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-colors ${
                    isSelected
                      ? 'border-[#582F8E] bg-[#582F8E]/5 text-[#582F8E] font-medium'
                      : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleArrangement(arr.id)}
                    className="w-3.5 h-3.5 rounded text-[#582F8E] focus:ring-[#582F8E]"
                  />
                  <div className="flex-1 truncate">
                    <span>{arr.name}</span>
                    <span className="text-[10px] text-slate-400 block">{arr.price} {currency || 'ج.م'}</span>
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        {/* Services Selector */}
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
          <h4 className="text-xs font-bold text-[#1E293B] mb-2">
            خدمات التنسيق والديكور المشمولة ({selectedServiceIds.length})
          </h4>
          <div className="max-h-32 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {services.map((srv) => {
              const isSelected = selectedServiceIds.includes(srv.id);
              return (
                <label
                  key={srv.id}
                  className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-colors ${
                    isSelected
                      ? 'border-[#582F8E] bg-[#582F8E]/5 text-[#582F8E] font-medium'
                      : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleService(srv.id)}
                    className="w-3.5 h-3.5 rounded text-[#582F8E] focus:ring-[#582F8E]"
                  />
                  <div className="flex-1 truncate">
                    <span>{srv.name}</span>
                    <span className="text-[10px] text-slate-400 block">{srv.price} {currency || 'ج.م'}</span>
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <input
            type="checkbox"
            id="packageActive"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            className="w-4 h-4 rounded text-[#582F8E] focus:ring-[#582F8E] border-slate-300"
          />
          <label htmlFor="packageActive" className="text-xs text-[#1E293B] font-medium cursor-pointer">
            الباقة نشطة ومتاحة للبيع والتعاقد في شاشة الحجوزات
          </label>
        </div>

        <div className="flex items-center justify-end gap-2 pt-4 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary">
            {pkg ? 'تحديث الباقة' : 'إنشاء الباقة'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
