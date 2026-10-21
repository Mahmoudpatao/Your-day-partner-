import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { DJEquipmentItem, DJEquipmentCategory } from '../types';
import { djStorage } from '../services/djStorage';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { AlertCircle, Speaker, Lightbulb, Flame, Tv, Building } from 'lucide-react';

interface EquipmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  itemToEdit?: DJEquipmentItem | null;
  onSaved: () => void;
}

export const EquipmentModal: React.FC<EquipmentModalProps> = ({
  isOpen,
  onClose,
  itemToEdit,
  onSaved,
}) => {
  const { currentBusiness, currentBranchId, currency, hasPermission } = useAuth();

  const [name, setName] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [category, setCategory] = useState<DJEquipmentCategory>('sound');
  const [quantity, setQuantity] = useState('4');
  const [availableQuantity, setAvailableQuantity] = useState('4');
  const [rentalPrice, setRentalPrice] = useState('1500');
  const [powerWatt, setPowerWatt] = useState('1400');
  const [specs, setSpecs] = useState('');
  const [status, setStatus] = useState<DJEquipmentItem['status']>('available');
  const [branchId, setBranchId] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const branches = storage.getBranches(currentBusiness?.id);

  useEffect(() => {
    if (itemToEdit) {
      setName(itemToEdit.name);
      setNameEn(itemToEdit.nameEn || '');
      setCategory(itemToEdit.category);
      setQuantity(String(itemToEdit.quantity));
      setAvailableQuantity(String(itemToEdit.availableQuantity));
      setRentalPrice(String(itemToEdit.rentalPrice));
      setPowerWatt(itemToEdit.powerWatt ? String(itemToEdit.powerWatt) : '');
      setSpecs(itemToEdit.specs || '');
      setStatus(itemToEdit.status);
      setBranchId(itemToEdit.branchId || '');
    } else {
      setName('');
      setNameEn('');
      setCategory('sound');
      setQuantity('4');
      setAvailableQuantity('4');
      setRentalPrice('1500');
      setPowerWatt('1400');
      setSpecs('');
      setStatus('available');
      setBranchId(currentBranchId !== 'all' ? currentBranchId : '');
    }
    setErrorMsg(null);
  }, [itemToEdit, isOpen, currentBranchId, currentBusiness?.id]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // Permission enforcement
    if (!hasPermission('dj.manage_equipment')) {
      setErrorMsg('غير مصرح لك بإدارة معدات الصوت والإضاءة (صلاحية dj.manage_equipment مطلوبة).');
      return;
    }

    if (!name.trim()) {
      setErrorMsg('يرجى كتابة اسم المعدة أو الجهاز الفني');
      return;
    }

    const qNum = Number(quantity);
    const avNum = Number(availableQuantity);
    const priceNum = Number(rentalPrice);

    if (qNum <= 0) {
      setErrorMsg('يرجى تحديد الكمية الإجمالية');
      return;
    }
    if (avNum > qNum) {
      setErrorMsg('الكمية المتاحة لا يمكن أن تكون أكبر من الكمية الإجمالية');
      return;
    }

    try {
      const itemData: DJEquipmentItem = {
        id: itemToEdit?.id || `eq_${Date.now()}`,
        businessId: currentBusiness?.id || 'biz_dj_1',
        branchId: branchId || undefined,
        name: name.trim(),
        nameEn: nameEn.trim() || undefined,
        category,
        quantity: qNum,
        availableQuantity: avNum,
        rentalPrice: priceNum || 0,
        powerWatt: powerWatt ? Number(powerWatt) : undefined,
        specs: specs.trim() || undefined,
        status,
      };

      djStorage.saveEquipment(itemData);
      onSaved();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'حدث خطأ أثناء حفظ المعدة');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={itemToEdit ? 'تعديل بيانات جهاز أو عتاد فني' : 'إضافة معدات صوت / إضاءة جديدة'}
      subtitle="سجل الأجهزة الصوتية، المكسرات، الإضاءة المسرحية، والمؤثرات البصرية"
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-[12px] text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="font-semibold">{errorMsg}</span>
          </div>
        )}

        {/* Category selector */}
        <div>
          <label className="block text-xs font-semibold text-[#1E293B] mb-1.5">
            تصنيف المعدة الفنية *
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {[
              { id: 'sound', label: 'أنظمة صوت ومكسرات', icon: Speaker },
              { id: 'lighting', label: 'إضاءة وموفينج هيد', icon: Lightbulb },
              { id: 'effects', label: 'مؤثرات ودخان بارد', icon: Flame },
              { id: 'screens', label: 'شاشات ليد وبروجكتور', icon: Tv },
              { id: 'stage', label: 'ترسات وكابينات ستيج', icon: Building },
            ].map((cat) => {
              const Icon = cat.icon;
              const isSelected = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id as DJEquipmentCategory)}
                  className={`p-2 rounded-[10px] border flex items-center gap-2 font-bold cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[#582F8E] text-white border-transparent shadow-xs'
                      : 'bg-white text-[#475569] border-[#E2E8F0] hover:bg-purple-50/50'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isSelected ? 'text-white' : 'text-[#582F8E]'}`} />
                  <span className="text-[11px]">{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Name and English Name */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="اسم المعدة / الموديل (عربي) *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="سماعات لاين أري RCF HDL 20"
            required
          />
          <Input
            label="اسم الموديل بالإنجليزية"
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            placeholder="RCF HDL 20-A Line Array"
          />
        </div>

        {/* Quantity, Available, Rental Price */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label="الكمية الإجمالية بالمخزون *"
            type="number"
            min="1"
            value={quantity}
            onChange={(e) => {
              setQuantity(e.target.value);
              if (Number(availableQuantity) > Number(e.target.value)) {
                setAvailableQuantity(e.target.value);
              }
            }}
            required
          />
          <Input
            label="الكمية الجاهزة للإيجار *"
            type="number"
            min="0"
            max={quantity}
            value={availableQuantity}
            onChange={(e) => setAvailableQuantity(e.target.value)}
            required
          />
          <Input
            label={`سعر الإيجار كإضافة (${currency})`}
            type="number"
            min="0"
            step="100"
            value={rentalPrice}
            onChange={(e) => setRentalPrice(e.target.value)}
          />
        </div>

        {/* Wattage, Status, Branch */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label="القدرة الكهربائية (واط - W)"
            type="number"
            min="0"
            placeholder="1400"
            value={powerWatt}
            onChange={(e) => setPowerWatt(e.target.value)}
          />
          <Select
            label="الحالة التشغيلية *"
            value={status}
            onChange={(e) => setStatus(e.target.value as DJEquipmentItem['status'])}
            options={[
              { value: 'available', label: 'جاهز للاستخدام الفوري' },
              { value: 'in_use', label: 'قيد الاستخدام في حفل' },
              { value: 'maintenance', label: 'في الصيانة والفحص الدوري' },
            ]}
          />
          <Select
            label="الفرع المودع به"
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            options={[
              { value: '', label: 'كافة الفروع' },
              ...branches.map((b) => ({ value: b.id, label: b.name })),
            ]}
          />
        </div>

        {/* Specifications */}
        <Textarea
          label="المواصفات الفنية وتفاصيل التوصيل"
          rows={2}
          value={specs}
          onChange={(e) => setSpecs(e.target.value)}
          placeholder="المخارج، الترددات، مدى التغطية، أو متطلبات الكهرباء..."
        />

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary">
            {itemToEdit ? 'حفظ التعديلات' : 'تسجيل المعدة'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
