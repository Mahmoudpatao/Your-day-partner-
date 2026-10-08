import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { DJPackage, DJGenre, DJ_GENRE_LABELS } from '../types';
import { djStorage } from '../services/djStorage';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { AlertCircle, Plus, Trash2, Mic, Clock, Sparkles } from 'lucide-react';

interface PackageModalProps {
  isOpen: boolean;
  onClose: () => void;
  packageToEdit?: DJPackage | null;
  onSaved: () => void;
}

const ALL_GENRES: DJGenre[] = [
  'arabic',
  'egyptian',
  'shaabi',
  'mahraganat',
  'pop',
  'international',
  'house',
  'edm',
  'rnb',
  'oldies',
  'mixed',
];

export const PackageModal: React.FC<PackageModalProps> = ({
  isOpen,
  onClose,
  packageToEdit,
  onSaved,
}) => {
  const { currentBusiness, currentBranchId, currency, hasPermission } = useAuth();

  const [name, setName] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [description, setDescription] = useState('');
  const [durationHours, setDurationHours] = useState('5');
  const [basePrice, setBasePrice] = useState('20000');
  const [soundEquipmentSummary, setSoundEquipmentSummary] = useState('');
  const [lightingEquipmentSummary, setLightingEquipmentSummary] = useState('');
  const [mcIncluded, setMcIncluded] = useState(false);
  const [defaultMcName, setDefaultMcName] = useState('');
  const [setupMinutes, setSetupMinutes] = useState('60');
  const [teardownMinutes, setTeardownMinutes] = useState('45');
  const [genres, setGenres] = useState<DJGenre[]>(['arabic', 'egyptian', 'shaabi', 'pop', 'mixed']);
  const [includedServices, setIncludedServices] = useState<string[]>([
    'دي جي محترف طوال فقرات الحفل',
    'تجهيز زفة الدخول ورقصة السلو والرقصة الأولى',
    'نظام صوت احترافي وميكروفونات لاسلكية',
  ]);
  const [newServiceInput, setNewServiceInput] = useState('');
  const [branchId, setBranchId] = useState('');
  const [active, setActive] = useState(true);
  const [featured, setFeatured] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const branches = storage.getBranches(currentBusiness?.id);

  useEffect(() => {
    if (packageToEdit) {
      setName(packageToEdit.name);
      setNameEn(packageToEdit.nameEn || '');
      setDescription(packageToEdit.description);
      setDurationHours(String(packageToEdit.durationHours));
      setBasePrice(String(packageToEdit.basePrice));
      setSoundEquipmentSummary(packageToEdit.soundEquipmentSummary || '');
      setLightingEquipmentSummary(packageToEdit.lightingEquipmentSummary || '');
      setMcIncluded(!!packageToEdit.mcIncluded);
      setDefaultMcName(packageToEdit.defaultMcName || '');
      setSetupMinutes(String(packageToEdit.setupMinutes || 60));
      setTeardownMinutes(String(packageToEdit.teardownMinutes || 45));
      setGenres(packageToEdit.genres || []);
      setIncludedServices(packageToEdit.includedServices || []);
      setBranchId(packageToEdit.branchId || '');
      setActive(packageToEdit.active !== false);
      setFeatured(!!packageToEdit.featured);
    } else {
      setName('');
      setNameEn('');
      setDescription('');
      setDurationHours('5');
      setBasePrice('18000');
      setSoundEquipmentSummary('2x Active Speakers (2000W) + Pioneer DJ Mixer + 2x Shure Mics');
      setLightingEquipmentSummary('4x LED Par Cans + 2x Moving Heads Beam');
      setMcIncluded(false);
      setDefaultMcName('');
      setSetupMinutes('60');
      setTeardownMinutes('45');
      setGenres(['arabic', 'egyptian', 'shaabi', 'pop', 'mixed']);
      setIncludedServices([
        'دي جي محترف ومتمكن طوال مدة الحفل',
        'تجهيز زفة الدخول وتنسيق أغنية السلو والكيك',
        'نظام صوت إيطالي نقي يغطي حتى 300 فرد',
        'ميكروفونات لاسلكية للتهاني والمأذون',
      ]);
      setBranchId(currentBranchId !== 'all' ? currentBranchId : '');
      setActive(true);
      setFeatured(false);
    }
    setErrorMsg(null);
  }, [packageToEdit, isOpen, currentBranchId, currentBusiness?.id]);

  const toggleGenre = (g: DJGenre) => {
    if (genres.includes(g)) {
      if (genres.length > 1) {
        setGenres(genres.filter((item) => item !== g));
      }
    } else {
      setGenres([...genres, g]);
    }
  };

  const handleAddService = () => {
    if (newServiceInput.trim()) {
      setIncludedServices([...includedServices, newServiceInput.trim()]);
      setNewServiceInput('');
    }
  };

  const handleRemoveService = (index: number) => {
    setIncludedServices(includedServices.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // Permission enforcement
    if (!hasPermission('dj.manage_packages') && !hasPermission('dj.create')) {
      setErrorMsg('غير مصرح لك بإضافة أو تعديل باقات الدي جي.');
      return;
    }

    if (!name.trim()) {
      setErrorMsg('يرجى إدخال اسم الباقة');
      return;
    }
    const priceNum = Number(basePrice);
    if (!priceNum || priceNum <= 0) {
      setErrorMsg('يرجى تحديد السعر الأساسي للباقة');
      return;
    }

    try {
      const pkgData: DJPackage = {
        id: packageToEdit?.id || `pkg_dj_${Date.now()}`,
        businessId: currentBusiness?.id || 'biz_dj_1',
        branchId: branchId || undefined,
        name: name.trim(),
        nameEn: nameEn.trim() || undefined,
        description: description.trim(),
        durationHours: Number(durationHours) || 4,
        basePrice: priceNum,
        includedServices,
        soundEquipmentSummary: soundEquipmentSummary.trim(),
        lightingEquipmentSummary: lightingEquipmentSummary.trim(),
        mcIncluded,
        defaultMcName: mcIncluded ? (defaultMcName.trim() || undefined) : undefined,
        setupMinutes: Number(setupMinutes) || 60,
        teardownMinutes: Number(teardownMinutes) || 45,
        genres,
        active,
        featured,
        createdAt: packageToEdit?.createdAt || new Date().toISOString(),
      };

      djStorage.savePackage(pkgData);
      onSaved();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'حدث خطأ أثناء حفظ الباقة');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={packageToEdit ? 'تعديل باقة الدي جي والترفيه' : 'إضافة باقة دي جي جديدة'}
      subtitle="تحديد مدة العرض، الأجهزة المشمولة، خدمات التقديم (MC)، وهوامش التجهيز"
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-[12px] text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="font-semibold">{errorMsg}</span>
          </div>
        )}

        {/* Name and English Name */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="اسم باقة الحفل (عربي) *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="باقة الزفاف الذهبية VIP"
            required
          />
          <Input
            label="اسم الباقة بالإنجليزية"
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            placeholder="Gold VIP Wedding Package"
          />
        </div>

        {/* Pricing, Duration, Branch */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label={`السعر الأساسي (${currency}) *`}
            type="number"
            min="1000"
            step="500"
            value={basePrice}
            onChange={(e) => setBasePrice(e.target.value)}
            required
          />
          <Input
            label="مدة العرض (بالساعات) *"
            type="number"
            min="1"
            max="12"
            value={durationHours}
            onChange={(e) => setDurationHours(e.target.value)}
            required
          />
          <Select
            label="الفرع المتاح فيه"
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            options={[
              { value: '', label: 'كافة فروع الشركة' },
              ...branches.map((b) => ({ value: b.id, label: b.name })),
            ]}
          />
        </div>

        {/* Buffers: Setup and Teardown */}
        <div className="p-3 bg-[#F8FAFC] rounded-[12px] border border-[#E2E8F0] space-y-2">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#582F8E]" />
            <span className="font-bold text-[#1E293B]">
              هوامش وقت التجهيز والفك (Buffers) - لمنع التعارض المزدوج
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="وقت التركيب والتجهيز قبل الحفل (بالدقائق)"
              type="number"
              min="0"
              step="15"
              value={setupMinutes}
              onChange={(e) => setSetupMinutes(e.target.value)}
            />
            <Input
              label="وقت الفك والتحميل بعد الحفل (بالدقائق)"
              type="number"
              min="0"
              step="15"
              value={teardownMinutes}
              onChange={(e) => setTeardownMinutes(e.target.value)}
            />
          </div>
        </div>

        {/* MC / Host Inclusion */}
        <div className="p-3 bg-[#F8FAFC] rounded-[12px] border border-[#E2E8F0] space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Mic className="w-4 h-4 text-[#582F8E]" />
              <div>
                <span className="font-bold text-[#1E293B] block">مقدم الحفل والفقرات (MC / Host)</span>
                <span className="text-[11px] text-[#64748B]">
                  هل تتضمن الباقة مقدم حفلات ومذيع زفة معتمد؟
                </span>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={mcIncluded}
                onChange={(e) => setMcIncluded(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#582F8E]"></div>
            </label>
          </div>

          {mcIncluded && (
            <div className="pt-2 border-t border-[#E2E8F0]">
              <Input
                label="اسم مقدم الحفل الافتراضي (MC Name)"
                value={defaultMcName}
                onChange={(e) => setDefaultMcName(e.target.value)}
                placeholder="أحمد نبيل (MC Ahmed Nabil)"
              />
            </div>
          )}
        </div>

        {/* Sound & Lighting equipment summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="ملخص عتاد الصوت المتضمن"
            value={soundEquipmentSummary}
            onChange={(e) => setSoundEquipmentSummary(e.target.value)}
            placeholder="سماعات RCF + مكسر بايونير + 2 مايك لاسلكي"
          />
          <Input
            label="ملخص تجهيزات الإضاءة والمؤثرات"
            value={lightingEquipmentSummary}
            onChange={(e) => setLightingEquipmentSummary(e.target.value)}
            placeholder="8 موفينج هيد بييم + ماكينة دخان سحابة"
          />
        </div>

        {/* Musical Genres */}
        <div>
          <label className="block text-xs font-semibold text-[#1E293B] mb-1.5">
            الأنماط الموسيقية الملائمة للباقة
          </label>
          <div className="flex flex-wrap gap-1.5 p-2 bg-[#F8FAFC] rounded-[10px] border border-[#E2E8F0]">
            {ALL_GENRES.map((g) => {
              const isSelected = genres.includes(g);
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => toggleGenre(g)}
                  className={`px-2 py-1 rounded text-[10px] font-bold transition-colors cursor-pointer border ${
                    isSelected
                      ? 'bg-[#582F8E] text-white border-transparent'
                      : 'bg-white text-[#475569] border-[#CBD5E1] hover:bg-purple-50'
                  }`}
                >
                  {DJ_GENRE_LABELS[g]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Included Services dynamic list */}
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-[#1E293B]">
            الخدمات والمزايا المشمولة في الباقة ({includedServices.length})
          </label>
          <div className="space-y-1.5 max-h-36 overflow-y-auto p-2 bg-[#F8FAFC] rounded-[10px] border border-[#E2E8F0]">
            {includedServices.map((srv, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-2 rounded-lg bg-white border border-[#E2E8F0]"
              >
                <span className="text-xs font-medium text-[#1E293B]">{srv}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveService(idx)}
                  className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2 mt-1">
            <Input
              value={newServiceInput}
              onChange={(e) => setNewServiceInput(e.target.value)}
              placeholder="إضافة ميزة جديدة (مثال: شاشة ليد مسرحية خلفية)..."
            />
            <Button type="button" variant="outline" onClick={handleAddService} className="shrink-0">
              <Plus className="w-4 h-4" />
              <span>إضافة</span>
            </Button>
          </div>
        </div>

        {/* Description */}
        <Textarea
          label="وصف وشروط الباقة"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="شرح تفصيلي لما يميز هذه الباقة وسعتها المناسبة من المعازيم..."
        />

        {/* Toggles: Active & Featured */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#E2E8F0]">
          <label className="flex items-center justify-between p-2.5 bg-[#F8FAFC] rounded-[10px] border border-[#E2E8F0] cursor-pointer">
            <span className="font-semibold text-[#1E293B]">تفعيل الباقة للحجز</span>
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="rounded text-[#582F8E] focus:ring-[#582F8E]"
            />
          </label>
          <label className="flex items-center justify-between p-2.5 bg-[#F8FAFC] rounded-[10px] border border-[#E2E8F0] cursor-pointer">
            <span className="font-semibold text-[#1E293B]">باقة مميزة الأكثر طلباً (VIP)</span>
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="rounded text-[#582F8E] focus:ring-[#582F8E]"
            />
          </label>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary">
            {packageToEdit ? 'حفظ تعديلات الباقة' : 'تسجيل الباقة'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
