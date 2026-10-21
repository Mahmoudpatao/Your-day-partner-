import React, { useState, useEffect } from 'react';
import { Sparkles, CheckCircle2, AlertTriangle, Layers, Plus, Trash2 } from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { AtelierAccessoryItem, AtelierAccessoryCategory } from '../types/v2';
import { dressV2Storage } from '../services/dressV2Storage';
import { dressStorage } from '../services/dressStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';

interface AccessoryItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  accessory?: AtelierAccessoryItem | null;
  onSaved?: () => void;
}

const CATEGORY_LABELS: Record<AtelierAccessoryCategory, string> = {
  veil: 'طرحة زفاف (Veil)',
  tiara: 'تاج ملكي (Tiara)',
  crown: 'تاج دائري (Crown)',
  gloves: 'قفازات زفاف (Gloves)',
  belt: 'حزام خصر كريستال (Belt)',
  jewelry_set: 'طقم مجوهرات زركون (Jewelry Set)',
  earrings: 'حلق عروس (Earrings)',
  necklace: 'كوليه زفاف (Necklace)',
  shawl: 'شال أو كاب (Shawl)',
  bolero: 'بوليرو دانتيل (Bolero)',
  petticoat: 'جيبونة / بتيكوت (Petticoat)',
  hair_accessory: 'هيدبيس وتوك شعر (Hair Piece)',
  shoes: 'حذاء زفاف (Shoes)',
  bridal_bag: 'حقيبة عروس (Bridal Bag)',
};

export const AccessoryItemModal: React.FC<AccessoryItemModalProps> = ({
  isOpen,
  onClose,
  accessory,
  onSaved,
}) => {
  const { currentBusiness, currentBranch, hasPermission } = useAuth();
  const branches = storage.getBranches(currentBusiness?.id);
  const dresses = dressStorage.getDresses(currentBusiness?.id);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [branchId, setBranchId] = useState('');
  const [category, setCategory] = useState<AtelierAccessoryCategory>('veil');
  const [description, setDescription] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [rentalPrice, setRentalPrice] = useState('2000');
  const [salePrice, setSalePrice] = useState('5000');
  const [depositAmount, setDepositAmount] = useState('1500');
  const [totalQuantity, setTotalQuantity] = useState('3');
  const [availableQuantity, setAvailableQuantity] = useState('2');
  const [condition, setCondition] = useState<AtelierAccessoryItem['condition']>('excellent');
  const [selectedDressIds, setSelectedDressIds] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setErrorMsg('');
      setSuccessMsg('');
      if (accessory) {
        setCode(accessory.code);
        setName(accessory.name);
        setNameEn(accessory.nameEn);
        setBranchId(accessory.branchId || '');
        setCategory(accessory.category);
        setDescription(accessory.description);
        setPhotoUrl(accessory.photoUrl);
        setRentalPrice(String(accessory.rentalPrice));
        setSalePrice(String(accessory.salePrice || ''));
        setDepositAmount(String(accessory.depositAmount));
        setTotalQuantity(String(accessory.totalQuantity));
        setAvailableQuantity(String(accessory.availableQuantity));
        setCondition(accessory.condition);
        setSelectedDressIds(accessory.recommendedWithDressIds || []);
      } else {
        setCode('ACC-' + Math.floor(100 + Math.random() * 900));
        setName('');
        setNameEn('');
        setBranchId(currentBranch?.id !== 'all' ? currentBranch?.id || '' : branches[0]?.id || '');
        setCategory('veil');
        setDescription('');
        setPhotoUrl('https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=600&q=80');
        setRentalPrice('2000');
        setSalePrice('5000');
        setDepositAmount('1500');
        setTotalQuantity('3');
        setAvailableQuantity('3');
        setCondition('new');
        setSelectedDressIds([]);
      }
    }
  }, [isOpen, accessory, currentBranch, branches]);

  const toggleDressRecommendation = (dressId: string) => {
    if (selectedDressIds.includes(dressId)) {
      setSelectedDressIds(selectedDressIds.filter((id) => id !== dressId));
    } else {
      setSelectedDressIds([...selectedDressIds, dressId]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasPermission('dress.create') && !hasPermission('dress.edit')) {
      setErrorMsg('غير مصرح لك بإضافة أو تعديل إكسسوارات الأتيليه.');
      return;
    }
    if (!currentBusiness?.id) {
      setErrorMsg('سياق المنشأة غير متوفر. لا يمكن حفظ الإكسسوار.');
      return;
    }
    const resolvedBranchId =
      branchId ||
      (currentBranch?.id !== 'all' ? currentBranch?.id : undefined) ||
      branches[0]?.id;

    if (!resolvedBranchId) {
      setErrorMsg('يرجى تحديد فرع الأتيليه التابع له الإكسسوار.');
      return;
    }
    if (!name || !code) {
      setErrorMsg('يرجى ملء اسم الإكسسوار والكود.');
      return;
    }

    const item: AtelierAccessoryItem = {
      id: accessory?.id || 'acc_' + Date.now(),
      businessId: currentBusiness.id,
      branchId: resolvedBranchId,
      code,
      name,
      nameEn: nameEn || name,
      category,
      description,
      photoUrl: photoUrl || 'https://images.unsplash.com/photo-1594552072238-b8a33785b261?auto=format&fit=crop&w=600&q=80',
      rentalPrice: Number(rentalPrice) || 0,
      salePrice: Number(salePrice) || undefined,
      depositAmount: Number(depositAmount) || 0,
      totalQuantity: Math.max(0, Number(totalQuantity) || 1),
      availableQuantity: Math.max(0, Math.min(Number(totalQuantity) || 1, Number(availableQuantity) || 1)),
      condition,
      recommendedWithDressIds: selectedDressIds,
      createdAt: accessory?.createdAt || new Date().toISOString(),
    };

    dressV2Storage.saveAtelierAccessory(item);
    setSuccessMsg('تم حفظ وتحديث الإكسسوار في المخزون بنجاح!');
    setTimeout(() => {
      onSaved?.();
      onClose();
    }, 700);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={accessory ? 'تعديل الإكسسوار والمخزون' : 'إضافة إكسسوار زفاف جديد للأتيليه'}
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-right font-['Cairo']">
        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <Input
            label="كود الإكسسوار (SKU) *"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
          />
          <div className="sm:col-span-2">
            <Input
              label="اسم الإكسسوار بالعربية *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. طرحة زفاف كاتدرائي ملكية مطرزة"
              required
            />
          </div>
          <div>
            <Select
              label="فرع الأتيليه *"
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              options={branches.map((b) => ({ value: b.id, label: b.name }))}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select
            label="فئة الإكسسوار *"
            value={category}
            onChange={(e) => setCategory(e.target.value as AtelierAccessoryCategory)}
            options={Object.entries(CATEGORY_LABELS).map(([k, v]) => ({ value: k, label: v }))}
          />
          <Select
            label="حالة القطعة الفنية"
            value={condition}
            onChange={(e) => setCondition(e.target.value as AtelierAccessoryItem['condition'])}
            options={[
              { value: 'new', label: 'جديد تماماً (New)' },
              { value: 'excellent', label: 'حالة ممتازة (Excellent)' },
              { value: 'good', label: 'حالة جيدة (Good)' },
              { value: 'needs_cleaning', label: 'يحتاج تنظيف وتعقيم' },
            ]}
          />
        </div>

        {/* Pricing & Stock */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 bg-[#F8FAFC] rounded-2xl border border-[#E2E8F0]">
          <Input
            label="سعر الإيجار (ج.م) *"
            type="number"
            value={rentalPrice}
            onChange={(e) => setRentalPrice(e.target.value)}
            required
          />
          <Input
            label="سعر البيع إن وجد"
            type="number"
            value={salePrice}
            onChange={(e) => setSalePrice(e.target.value)}
          />
          <Input
            label="مبلغ التأمين (ج.م) *"
            type="number"
            value={depositAmount}
            onChange={(e) => setDepositAmount(e.target.value)}
            required
          />
          <Input
            label="الكمية الكلية بالمخزون *"
            type="number"
            value={totalQuantity}
            onChange={(e) => setTotalQuantity(e.target.value)}
            required
          />
        </div>

        <Input
          label="رابط صورة الإكسسوار (URL)"
          value={photoUrl}
          onChange={(e) => setPhotoUrl(e.target.value)}
          placeholder="https://..."
        />

        <Textarea
          label="الوصف والمواصفات (الخامات والتطريز)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          placeholder="طول الطرحة، نوع الكريستال أو اللؤلؤ، المشط المعدني المستخدم..."
        />

        {/* Recommended with Dresses Pairing */}
        <div className="space-y-2 pt-2 border-t border-[#E2E8F0]">
          <span className="text-xs font-bold text-[#582F8E] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            توصيات الاقتران والتنسيق مع فساتين الزفاف (Recommended With):
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto p-2 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]">
            {dresses.map((d) => {
              const isChecked = selectedDressIds.includes(d.id);
              return (
                <label
                  key={d.id}
                  className={`p-2 rounded-lg border text-xs flex items-center gap-2 cursor-pointer transition-colors ${
                    isChecked
                      ? 'bg-purple-50/70 border-[#582F8E] text-[#582F8E] font-bold'
                      : 'bg-white border-[#E2E8F0] text-[#1E293B]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleDressRecommendation(d.id)}
                    className="accent-[#582F8E]"
                  />
                  <span>
                    {d.name} ({d.code})
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary" icon={<Sparkles className="w-4 h-4" />}>
            حفظ في كتالوج ومخزون الإكسسوارات
          </Button>
        </div>
      </form>
    </Modal>
  );
};
