import React, { useState, useEffect } from 'react';
import { Package, Plus, Trash2, Check, Sparkles } from 'lucide-react';
import { WeddingPackage, Hall } from '../types';
import { useAuth } from '../../../context/AuthContext';
import { hallStorage } from '../services/hallStorage';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { Input, Textarea, Select } from '../../../components/common/FormInputs';

interface PackageModalProps {
  isOpen: boolean;
  onClose: () => void;
  packageToEdit?: WeddingPackage | null;
  onSave: (pkg: WeddingPackage) => void;
  halls: Hall[];
}

export const PackageModal: React.FC<PackageModalProps> = ({
  isOpen,
  onClose,
  packageToEdit,
  onSave,
  halls,
}) => {
  const { currentBusiness, currency } = useAuth();
  const menus = hallStorage.getMenus(currentBusiness?.id);
  const cakes = hallStorage.getCakes(currentBusiness?.id);
  const decors = hallStorage.getDecorations(currentBusiness?.id);
  const entertainments = hallStorage.getEntertainments(currentBusiness?.id);
  const services = hallStorage.getServices(currentBusiness?.id);

  const [name, setName] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('120000');
  const [minGuests, setMinGuests] = useState('150');
  const [maxGuests, setMaxGuests] = useState('350');
  const [badgeText, setBadgeText] = useState('باقة VIP');
  const [menuId, setMenuId] = useState(menus[0]?.id || '');
  const [cakeId, setCakeId] = useState(cakes[0]?.id || '');
  const [decorationId, setDecorationId] = useState(decors[0]?.id || '');
  const [selectedHallIds, setSelectedHallIds] = useState<string[]>([]);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [selectedEntertainmentIds, setSelectedEntertainmentIds] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (packageToEdit) {
      setName(packageToEdit.name);
      setNameEn(packageToEdit.nameEn || '');
      setDescription(packageToEdit.description);
      setPrice(packageToEdit.price.toString());
      setMinGuests(packageToEdit.minGuests.toString());
      setMaxGuests(packageToEdit.maxGuests.toString());
      setBadgeText(packageToEdit.badgeText || '');
      setMenuId(packageToEdit.menuId || '');
      setCakeId(packageToEdit.cakeId || '');
      setDecorationId(packageToEdit.decorationId || '');
      setSelectedHallIds(packageToEdit.hallIds);
      setSelectedServiceIds(packageToEdit.includedServiceIds);
      setSelectedEntertainmentIds(packageToEdit.entertainmentIds || []);
      setIsActive(packageToEdit.isActive);
    } else {
      setName('');
      setNameEn('');
      setDescription('');
      setPrice('120000');
      setMinGuests('150');
      setMaxGuests('350');
      setBadgeText('باقة مميزة');
      setMenuId(menus[0]?.id || '');
      setCakeId(cakes[0]?.id || '');
      setDecorationId(decors[0]?.id || '');
      setSelectedHallIds(halls.map((h) => h.id));
      setSelectedServiceIds([]);
      setSelectedEntertainmentIds([]);
      setIsActive(true);
    }
  }, [packageToEdit, isOpen]);

  const toggleHall = (hId: string) => {
    setSelectedHallIds((prev) =>
      prev.includes(hId) ? prev.filter((id) => id !== hId) : [...prev, hId]
    );
  };

  const toggleService = (sId: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(sId) ? prev.filter((id) => id !== sId) : [...prev, sId]
    );
  };

  const toggleEntertainment = (eId: string) => {
    setSelectedEntertainmentIds((prev) =>
      prev.includes(eId) ? prev.filter((id) => id !== eId) : [...prev, eId]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !price) return;

    const pkgData: WeddingPackage = {
      id: packageToEdit?.id || 'pkg_' + Date.now(),
      businessId: currentBusiness?.id || 'biz_hall_1',
      hallIds: selectedHallIds,
      name,
      nameEn: nameEn || name,
      description,
      price: parseFloat(price) || 0,
      minGuests: parseInt(minGuests) || 100,
      maxGuests: parseInt(maxGuests) || 300,
      includedServiceIds: selectedServiceIds,
      menuId: menuId || undefined,
      cakeId: cakeId || undefined,
      decorationId: decorationId || undefined,
      entertainmentIds: selectedEntertainmentIds,
      isCustomizable: true,
      isActive,
      badgeText,
      createdAt: packageToEdit?.createdAt || new Date().toISOString(),
    };

    onSave(pkgData);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={packageToEdit ? 'تعديل باقة الزفاف' : 'إنشاء باقة زفاف متكاملة'}
      subtitle="تجهيز الباقات الشاملة للقاعات، البوفيه، الكوشة، التورتة، والزفة"
      maxWidth="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4 max-h-[75vh] overflow-y-auto px-1 py-1">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label="اسم الباقة بالعربية *"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثال: باقة الألماظ الملكية الشاملة"
          />
          <Input
            label="اسم الباقة بالإنجليزية"
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            placeholder="Example: Royal Diamond VIP Package"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Input
            label={`سعر الباقة الإجمالي (${currency}) *`}
            type="number"
            required
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="120000"
          />
          <Input
            label="الحد الأدنى لعدد الضيوف"
            type="number"
            value={minGuests}
            onChange={(e) => setMinGuests(e.target.value)}
            placeholder="150"
          />
          <Input
            label="الحد الأقصى لعدد الضيوف"
            type="number"
            value={maxGuests}
            onChange={(e) => setMaxGuests(e.target.value)}
            placeholder="350"
          />
        </div>

        <Input
          label="وسم تمييز الباقة (Badge Text)"
          value={badgeText}
          onChange={(e) => setBadgeText(e.target.value)}
          placeholder="مثال: الأكثر طلباً - VIP"
        />

        {/* Linked Hall Selection */}
        <div className="space-y-1.5">
          <span className="text-xs font-bold text-[#1E293B] block">
            القاعات المتاح بها هذه الباقة:
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {halls.map((hall) => {
              const isSelected = selectedHallIds.includes(hall.id);
              return (
                <button
                  type="button"
                  key={hall.id}
                  onClick={() => toggleHall(hall.id)}
                  className={`p-2.5 rounded-[10px] text-xs font-semibold text-start border transition-colors cursor-pointer flex items-center justify-between ${
                    isSelected
                      ? 'bg-[#F3EAFA] text-[#582F8E] border-[#582F8E]'
                      : 'bg-white text-[#475569] border-[#E2E8F0] hover:bg-slate-50'
                  }`}
                >
                  <span className="truncate">{hall.name}</span>
                  {isSelected && <Check className="w-4 h-4 shrink-0 text-[#582F8E]" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Menu, Cake, Decor Selection */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Select
            label="قائمة الطعام والبوفيه المرفقة"
            value={menuId}
            onChange={(e) => setMenuId(e.target.value)}
            options={[
              { value: '', label: 'بدون بوفيه مخصص' },
              ...menus.map((m) => ({ value: m.id, label: `${m.name} (${m.pricePerPerson} ${currency}/فرد)` })),
            ]}
          />

          <Select
            label="تورتة الزفاف المشمولة"
            value={cakeId}
            onChange={(e) => setCakeId(e.target.value)}
            options={[
              { value: '', label: 'بدون تورتة' },
              ...cakes.map((c) => ({ value: c.id, label: `${c.name} (${c.tiers} أدوار)` })),
            ]}
          />

          <Select
            label="الكوشة والديكور المشمول"
            value={decorationId}
            onChange={(e) => setDecorationId(e.target.value)}
            options={[
              { value: '', label: 'بدون كوشة محددة' },
              ...decors.map((d) => ({ value: d.id, label: d.name })),
            ]}
          />
        </div>

        {/* Included Services Checkboxes */}
        <div className="space-y-1.5">
          <span className="text-xs font-bold text-[#1E293B] block">
            الخدمات والتجهيزات الإضافية المشمولة:
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto p-2 bg-slate-50 rounded-[10px] border border-[#E2E8F0]">
            {services.map((srv) => {
              const isSelected = selectedServiceIds.includes(srv.id);
              return (
                <label
                  key={srv.id}
                  className="flex items-center gap-2 p-1.5 rounded hover:bg-white text-xs cursor-pointer text-[#1E293B]"
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleService(srv.id)}
                    className="accent-[#582F8E] rounded"
                  />
                  <span className="truncate">{srv.name}</span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Entertainment Checkboxes */}
        <div className="space-y-1.5">
          <span className="text-xs font-bold text-[#1E293B] block">
            الفقرات الفنية والزفات المشمولة:
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {entertainments.map((ent) => {
              const isSelected = selectedEntertainmentIds.includes(ent.id);
              return (
                <label
                  key={ent.id}
                  className="flex items-center gap-2 p-2 rounded-[8px] border border-[#E2E8F0] bg-white text-xs cursor-pointer text-[#1E293B]"
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleEntertainment(ent.id)}
                    className="accent-[#582F8E] rounded"
                  />
                  <span className="truncate">{ent.name}</span>
                </label>
              );
            })}
          </div>
        </div>

        <Textarea
          label="تفاصيل ومميزات الباقة"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="اكتب شرحاً للمزايا الحصرية للباقة..."
        />

        <div className="flex items-center justify-between pt-3 border-t border-[#E2E8F0]">
          <label className="flex items-center gap-2 text-xs font-bold text-[#1E293B] cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-[#582F8E] rounded"
            />
            تفعيل الباقة للحجوزات الجديدة
          </label>

          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={onClose} type="button">
              إلغاء
            </Button>
            <Button variant="primary" type="submit">
              {packageToEdit ? 'حفظ التعديلات' : 'إنشاء الباقة'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
