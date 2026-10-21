import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Image, ShieldAlert, Sparkles, Ruler } from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { Dress, DressCategory, DressStatus, DressGalleryItem, DressGalleryViewType } from '../types';
import { dressStorage } from '../services/dressStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';

interface DressModalProps {
  isOpen: boolean;
  onClose: () => void;
  dressToEdit?: Dress | null;
  onSaved: () => void;
}

const CATEGORY_OPTIONS: { value: DressCategory; label: string }[] = [
  { value: 'princess', label: 'برنسيس / أميري (Princess)' },
  { value: 'a_line', label: 'إيه لاين (A-Line)' },
  { value: 'mermaid', label: 'حورية البحر (Mermaid)' },
  { value: 'ball_gown', label: 'كرة ملكية (Ball Gown)' },
  { value: 'sheath', label: 'عمودي مستقيم (Sheath)' },
  { value: 'empire', label: 'إمبراطوري (Empire)' },
  { value: 'minimal', label: 'بسيط كلاسيكي (Minimal)' },
  { value: 'classic', label: 'كلاسيكي فاخر (Classic Luxury)' },
  { value: 'modern', label: 'عصري حديث (Modern)' },
  { value: 'modest', label: 'محتشم فاخر (Modest)' },
  { value: 'hijab_friendly', label: 'محجبات راقي (Hijab-Friendly)' },
  { value: 'custom', label: 'كوتور خاص (Custom Couture)' },
];

const STATUS_OPTIONS: { value: DressStatus; label: string }[] = [
  { value: 'available', label: 'متاح للحجز (Available)' },
  { value: 'reserved', label: 'محجوز لمناسبة (Reserved)' },
  { value: 'rented', label: 'مؤجر حالياً (Rented)' },
  { value: 'fitting', label: 'في البروفة (In Fitting)' },
  { value: 'alteration', label: 'قيد التعديل والخياطة (Alteration)' },
  { value: 'cleaning', label: 'تنظيف جاف وتعقيم (Cleaning)' },
  { value: 'maintenance', label: 'صيانة وترميم (Maintenance)' },
  { value: 'sold', label: 'تم البيع (Sold)' },
  { value: 'archived', label: 'مؤرشف (Archived)' },
];

const AVAILABLE_SIZES = ['34', '36', '38', '40', '42', '44', '46', '48', '50+'];

export const DressModal: React.FC<DressModalProps> = ({
  isOpen,
  onClose,
  dressToEdit,
  onSaved,
}) => {
  const { currentProvider, currentBusiness, hasPermission, currency } = useAuth();
  const branches = storage.getBranches(currentBusiness?.id);
  const collections = dressStorage.getCollections(currentBusiness?.id);

  const canManagePricing = hasPermission('dress.manage_pricing');

  // Basic Details
  const [name, setName] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [code, setCode] = useState('');
  const [branchId, setBranchId] = useState('');
  const [designer, setDesigner] = useState('');
  const [brand, setBrand] = useState('');
  const [collectionId, setCollectionId] = useState('');
  const [category, setCategory] = useState<DressCategory>('ball_gown');
  const [style, setStyle] = useState('');
  const [fabric, setFabric] = useState('');
  const [colors, setColors] = useState('أوف وايت عاجي');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<DressStatus>('available');

  // Sizing & Measurements
  const [selectedSizes, setSelectedSizes] = useState<string[]>(['38', '40']);
  const [isCustomFit, setIsCustomFit] = useState(true);
  const [bust, setBust] = useState('90');
  const [waist, setWaist] = useState('68');
  const [hips, setHips] = useState('98');
  const [length, setLength] = useState('158');
  const [sleeveLength, setSleeveLength] = useState('60');
  const [shoulder, setShoulder] = useState('39');
  const [measurementsNotes, setMeasurementsNotes] = useState('');

  // Pricing
  const [rentalPrice, setRentalPrice] = useState('25000');
  const [salePrice, setSalePrice] = useState('75000');
  const [depositAmount, setDepositAmount] = useState('8000');
  const [fittingFee, setFittingFee] = useState('0');
  const [alterationIncluded, setAlterationIncluded] = useState(true);

  // Gallery & Media
  const [coverImage, setCoverImage] = useState('');
  const [gallery, setGallery] = useState<DressGalleryItem[]>([]);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [newImageCaption, setNewImageCaption] = useState('');
  const [newImageViewType, setNewImageViewType] = useState<DressGalleryViewType>('front');

  // Notes & Tags
  const [fittingNotes, setFittingNotes] = useState('');
  const [careNotes, setCareNotes] = useState('');
  const [tags, setTags] = useState('ملكي, لؤلؤ, دانتيل');

  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (dressToEdit) {
      setName(dressToEdit.name);
      setNameEn(dressToEdit.nameEn || '');
      setCode(dressToEdit.code);
      setBranchId(dressToEdit.branchId);
      setDesigner(dressToEdit.designer);
      setBrand(dressToEdit.brand || '');
      setCollectionId(dressToEdit.collectionId || '');
      setCategory(dressToEdit.category);
      setStyle(dressToEdit.style);
      setFabric(dressToEdit.fabric);
      setColors(dressToEdit.colors.join(', '));
      setDescription(dressToEdit.description);
      setStatus(dressToEdit.status);

      setSelectedSizes(dressToEdit.standardSizes || ['38']);
      setIsCustomFit(dressToEdit.isCustomFit);
      setBust(dressToEdit.measurements?.bust?.toString() || '');
      setWaist(dressToEdit.measurements?.waist?.toString() || '');
      setHips(dressToEdit.measurements?.hips?.toString() || '');
      setLength(dressToEdit.measurements?.length?.toString() || '');
      setSleeveLength(dressToEdit.measurements?.sleeveLength?.toString() || '');
      setShoulder(dressToEdit.measurements?.shoulder?.toString() || '');
      setMeasurementsNotes(dressToEdit.measurements?.notes || '');

      setRentalPrice(dressToEdit.pricing.rentalPrice.toString());
      setSalePrice(dressToEdit.pricing.salePrice?.toString() || '');
      setDepositAmount(dressToEdit.pricing.depositAmount.toString());
      setFittingFee(dressToEdit.pricing.fittingFee?.toString() || '0');
      setAlterationIncluded(dressToEdit.pricing.alterationIncluded ?? true);

      setCoverImage(dressToEdit.coverImage);
      setGallery(dressToEdit.gallery || []);
      setFittingNotes(dressToEdit.fittingNotes || '');
      setCareNotes(dressToEdit.careNotes || '');
      setTags(dressToEdit.tags?.join(', ') || '');
    } else {
      setName('');
      setNameEn('');
      setCode('DR-' + Math.floor(100 + Math.random() * 900));
      setBranchId(branches[0]?.id || '');
      setDesigner('أتيليه زفاف كوتور');
      setBrand('');
      setCollectionId(collections[0]?.id || '');
      setCategory('ball_gown');
      setStyle('تصميم ملكي فخم بتطريزات يدوية ناعمة');
      setFabric('دانتيل فرنسي مع ميكادو إيطالي');
      setColors('أوف وايت عاجي, لؤلؤي');
      setDescription('');
      setStatus('available');

      setSelectedSizes(['38', '40']);
      setIsCustomFit(true);
      setBust('90');
      setWaist('68');
      setHips('98');
      setLength('158');
      setSleeveLength('60');
      setShoulder('39');
      setMeasurementsNotes('');

      setRentalPrice('22000');
      setSalePrice('65000');
      setDepositAmount('8000');
      setFittingFee('0');
      setAlterationIncluded(true);

      setCoverImage('https://images.unsplash.com/photo-1594552072238-b8a33785b261?auto=format&fit=crop&w=800&q=80');
      setGallery([]);
      setFittingNotes('');
      setCareNotes('تنظيف جاف متخصص فقط.');
      setTags('فخم, ملكي, كوتور');
    }
    setErrorMsg('');
  }, [dressToEdit, isOpen, branches, collections]);

  const toggleSize = (size: string) => {
    setSelectedSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    );
  };

  const handleAddGalleryItem = () => {
    if (!newImageUrl) return;
    const item: DressGalleryItem = {
      id: 'img_' + Date.now(),
      url: newImageUrl,
      caption: newImageCaption || 'صورة الفستان',
      viewType: newImageViewType,
      displayOrder: gallery.length + 1,
    };
    setGallery([...gallery, item]);
    setNewImageUrl('');
    setNewImageCaption('');
  };

  const handleRemoveGalleryItem = (id: string) => {
    setGallery(gallery.filter((g) => g.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (dressToEdit ? !hasPermission('dress.edit') : !hasPermission('dress.create')) {
      setErrorMsg(`غير مصرح لك بـ ${dressToEdit ? 'تعديل بيانات' : 'إضافة'} فستان زفاف (صلاحية ${dressToEdit ? 'dress.edit' : 'dress.create'} مطلوبة).`);
      return;
    }
    if (!name || !code || !branchId || !designer) {
      setErrorMsg('يرجى تعبئة كافة الحقول الإلزامية (اسم الفستان، الكود، الفرع، المصمم).');
      return;
    }

    if (selectedSizes.length === 0) {
      setErrorMsg('يرجى اختيار مقاس واحد على الأقل من المقاسات المتاحة.');
      return;
    }

    if (!currentBusiness?.id || !currentProvider?.id) {
      setErrorMsg('سياق المنشأة أو مزود الخدمة غير متوفر. لا يمكن حفظ الفستان.');
      return;
    }

    if (!branchId) {
      setErrorMsg('يرجى تحديد فرع الأتيليه التابع له الفستان.');
      return;
    }

    const dressId = dressToEdit ? dressToEdit.id : 'dress_' + Date.now();

    const dressData: Dress = {
      id: dressId,
      providerId: currentProvider.id,
      businessId: currentBusiness.id,
      branchId,
      name,
      nameEn: nameEn || name,
      code,
      designer,
      brand,
      collectionId: collectionId || undefined,
      category,
      style,
      colors: colors.split(',').map((c) => c.trim()).filter(Boolean),
      fabric,
      description,
      standardSizes: selectedSizes,
      isCustomFit,
      measurements: {
        bust: bust ? Number(bust) : undefined,
        waist: waist ? Number(waist) : undefined,
        hips: hips ? Number(hips) : undefined,
        length: length ? Number(length) : undefined,
        sleeveLength: sleeveLength ? Number(sleeveLength) : undefined,
        shoulder: shoulder ? Number(shoulder) : undefined,
        notes: measurementsNotes,
      },
      pricing: {
        rentalPrice: canManagePricing ? Number(rentalPrice) || 0 : (dressToEdit?.pricing.rentalPrice || 0),
        salePrice: canManagePricing && salePrice ? Number(salePrice) : dressToEdit?.pricing.salePrice,
        depositAmount: canManagePricing ? Number(depositAmount) || 0 : (dressToEdit?.pricing.depositAmount || 0),
        fittingFee: canManagePricing ? Number(fittingFee) || 0 : (dressToEdit?.pricing.fittingFee || 0),
        alterationIncluded,
      },
      status,
      coverImage: coverImage || 'https://images.unsplash.com/photo-1594552072238-b8a33785b261?auto=format&fit=crop&w=800&q=80',
      gallery,
      fittingNotes,
      careNotes,
      tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
      createdAt: dressToEdit ? dressToEdit.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    dressStorage.saveDress(dressData);
    onSaved();
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={dressToEdit ? 'تعديل بيانات فستان الزفاف' : 'إضافة فستان زفاف جديد للكتالوج'}
      subtitle="إدارة المواصفات، المقاسات، أسعار الإيجار، ومعرض الصور"
      maxWidth="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-6 text-xs">
        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-[10px] text-rose-700 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Section 1: Basic Information */}
        <div className="space-y-3">
          <div className="flex items-center gap-1.5 text-sm font-bold text-[#1E293B]">
            <Sparkles className="w-4 h-4 text-[#582F8E]" />
            <span>البيانات الأساسية والفرع</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="اسم الفستان باللغة العربية *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: فستان لؤلؤة القصر الملكي"
              required
            />
            <Input
              label="اسم الفستان بالإنجليزية (Name in English)"
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              placeholder="e.g. Royal Pearl Gown"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="كود الفستان / SKU *"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="مثال: DR-ROY-01"
              required
            />
            <Select
              label="الفرع المتاح به الفستان *"
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              options={branches.map((b) => ({ value: b.id, label: b.name }))}
              required
            />
            <Select
              label="حالة الفستان الحالية *"
              value={status}
              onChange={(e) => setStatus(e.target.value as DressStatus)}
              options={STATUS_OPTIONS}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="المصمم (Designer) *"
              value={designer}
              onChange={(e) => setDesigner(e.target.value)}
              placeholder="مثال: هاني البحيري، سارة أنسي"
              required
            />
            <Input
              label="الماركة أو دار الأزياء"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="مثال: Zafaf Haute Couture"
            />
            <Select
              label="الكولكشن أو المجموعة"
              value={collectionId}
              onChange={(e) => setCollectionId(e.target.value)}
              options={[
                { value: '', label: 'بدون كولكشن محدد' },
                ...collections.map((c) => ({ value: c.id, label: c.name })),
              ]}
            />
          </div>
        </div>

        {/* Section 2: Style, Category & Fabrics */}
        <div className="space-y-3 pt-3 border-t border-[#E2E8F0]">
          <div className="flex items-center gap-1.5 text-sm font-bold text-[#1E293B]">
            <Sparkles className="w-4 h-4 text-[#582F8E]" />
            <span>التصنيف، الخامة والستايل</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="قصة وتصنيف الفستان *"
              value={category}
              onChange={(e) => setCategory(e.target.value as DressCategory)}
              options={CATEGORY_OPTIONS}
              required
            />
            <Input
              label="ستايل ووصف المظهر العام"
              value={style}
              onChange={(e) => setStyle(e.target.value)}
              placeholder="مثال: فستان ملكي مطرز باللؤلؤ مع ذيل طويل"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="نوع الأقمشة والخامات *"
              value={fabric}
              onChange={(e) => setFabric(e.target.value)}
              placeholder="مثال: دانتيل فرنسي، ميكادو إيطالي، ساتان دوقة"
              required
            />
            <Input
              label="الألوان المتوفرة (مفصولة بفاصلة)"
              value={colors}
              onChange={(e) => setColors(e.target.value)}
              placeholder="أوف وايت, عاجي, أبيض ناصع"
            />
          </div>

          <Textarea
            label="الوصف التسويقي والتفاصيل الجمالية"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="اشرح مواصفات الفستان بدقة، كورسيه النحت، التطريز، الذيل..."
            rows={2}
          />
        </div>

        {/* Section 3: Sizing & Measurements */}
        <div className="space-y-3 pt-3 border-t border-[#E2E8F0]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-sm font-bold text-[#1E293B]">
              <Ruler className="w-4 h-4 text-[#582F8E]" />
              <span>المقاسات والقياسات بالسنتيمتر (cm)</span>
            </div>
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#582F8E]">
              <input
                type="checkbox"
                checked={isCustomFit}
                onChange={(e) => setIsCustomFit(e.target.checked)}
                className="w-4 h-4 rounded text-[#582F8E] focus:ring-[#582F8E]"
              />
              <span>يقبل التعديل والتفصيل للمقاس الخاص</span>
            </label>
          </div>

          <div>
            <span className="text-[11px] font-semibold text-[#1E293B] block mb-1.5">
              المقاسات الجاهزة المتوفرة (اختر المقاسات):
            </span>
            <div className="flex flex-wrap gap-2">
              {AVAILABLE_SIZES.map((sz) => {
                const isSelected = selectedSizes.includes(sz);
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => toggleSize(sz)}
                    className={`px-3 py-1.5 rounded-[8px] text-xs font-bold transition-colors cursor-pointer border ${
                      isSelected
                        ? 'bg-[#582F8E] text-white border-[#582F8E]'
                        : 'bg-white text-[#475569] border-[#CBD5E1] hover:bg-slate-50'
                    }`}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 bg-[#F8FAFC] p-3 rounded-[12px] border border-[#E2E8F0]">
            <Input
              label="الصدر (Bust)"
              type="number"
              value={bust}
              onChange={(e) => setBust(e.target.value)}
              placeholder="90"
            />
            <Input
              label="الخصر (Waist)"
              type="number"
              value={waist}
              onChange={(e) => setWaist(e.target.value)}
              placeholder="68"
            />
            <Input
              label="الأرداف (Hips)"
              type="number"
              value={hips}
              onChange={(e) => setHips(e.target.value)}
              placeholder="98"
            />
            <Input
              label="الطول (Length)"
              type="number"
              value={length}
              onChange={(e) => setLength(e.target.value)}
              placeholder="158"
            />
            <Input
              label="الكم (Sleeve)"
              type="number"
              value={sleeveLength}
              onChange={(e) => setSleeveLength(e.target.value)}
              placeholder="60"
            />
            <Input
              label="الأكتاف (Shoulder)"
              type="number"
              value={shoulder}
              onChange={(e) => setShoulder(e.target.value)}
              placeholder="39"
            />
          </div>

          <Input
            label="ملاحظات القياس وإمكانية التوسيع / التضييق"
            value={measurementsNotes}
            onChange={(e) => setMeasurementsNotes(e.target.value)}
            placeholder="مثال: كورسيه قابل للشد حتى مقاس 36، وسماحية خصر 3 سم للتوسيع"
          />
        </div>

        {/* Section 4: Pricing */}
        <div className="space-y-3 pt-3 border-t border-[#E2E8F0]">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-[#1E293B]">
              التسعير والتأمين ({currency})
            </span>
            {!canManagePricing && (
              <span className="text-[11px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded font-semibold flex items-center gap-1">
                <ShieldAlert className="w-3.5 h-3.5" />
                تعديل الأسعار يتطلب صلاحية إدارة التسعير
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label={`سعر الإيجار الأساسي (${currency}) *`}
              type="number"
              value={rentalPrice}
              onChange={(e) => setRentalPrice(e.target.value)}
              disabled={!canManagePricing}
              required
            />
            <Input
              label={`سعر البيع إن وجد (${currency})`}
              type="number"
              value={salePrice}
              onChange={(e) => setSalePrice(e.target.value)}
              disabled={!canManagePricing}
              placeholder="اختياري"
            />
            <Input
              label={`مبلغ التأمين المسترد (${currency}) *`}
              type="number"
              value={depositAmount}
              onChange={(e) => setDepositAmount(e.target.value)}
              disabled={!canManagePricing}
              required
            />
          </div>

          <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#1E293B]">
            <input
              type="checkbox"
              checked={alterationIncluded}
              onChange={(e) => setAlterationIncluded(e.target.checked)}
              className="w-4 h-4 rounded text-[#582F8E] focus:ring-[#582F8E]"
            />
            <span>التعديلات القياسية مشمولة مجاناً ضمن باقة الإيجار</span>
          </label>
        </div>

        {/* Section 5: Media & Gallery */}
        <div className="space-y-3 pt-3 border-t border-[#E2E8F0]">
          <span className="text-sm font-bold text-[#1E293B] block">
            الصور ومعرض الفستان (Gallery)
          </span>

          <Input
            label="رابط الصورة الرئيسية (Cover Image URL) *"
            value={coverImage}
            onChange={(e) => setCoverImage(e.target.value)}
            placeholder="https://..."
            required
          />

          {/* Add gallery item */}
          <div className="p-3 bg-[#F8FAFC] rounded-[12px] border border-[#E2E8F0] space-y-2">
            <span className="text-[11px] font-bold text-[#1E293B] block">
              إضافة صور إضافية لمعرض الفستان (زاوية أمامية، خلفية، تفاصيل):
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <div className="sm:col-span-2">
                <Input
                  label="رابط الصورة"
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  placeholder="https://..."
                />
              </div>
              <Select
                label="نوع اللقطة"
                value={newImageViewType}
                onChange={(e) => setNewImageViewType(e.target.value as DressGalleryViewType)}
                options={[
                  { value: 'front', label: 'أمامية (Front)' },
                  { value: 'back', label: 'خلفية (Back)' },
                  { value: 'side', label: 'جانبية (Side)' },
                  { value: 'details', label: 'تفاصيل الذيل والتطريز' },
                  { value: 'fabric', label: 'خامة القماش والدانتيل' },
                  { value: 'accessories', label: 'مع الطرحة والإكسسوار' },
                ]}
              />
              <div className="flex items-end">
                <Button
                  type="button"
                  variant="outline"
                  icon={<Plus className="w-3.5 h-3.5" />}
                  onClick={handleAddGalleryItem}
                  className="w-full"
                >
                  إضافة
                </Button>
              </div>
            </div>
          </div>

          {/* Gallery Preview List */}
          {gallery.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
              {gallery.map((item) => (
                <div key={item.id} className="relative rounded-[8px] overflow-hidden border border-[#E2E8F0] group h-24 bg-slate-100">
                  <img src={item.url} alt={item.caption} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-between p-2">
                    <span className="text-[10px] text-white font-bold truncate">{item.caption}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveGalleryItem(item.id)}
                      className="p-1 rounded bg-rose-600 text-white hover:bg-rose-700"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 6: Care Notes & Tags */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#E2E8F0]">
          <Input
            label="تعليمات الغسيل والحفظ (Care Notes)"
            value={careNotes}
            onChange={(e) => setCareNotes(e.target.value)}
            placeholder="مثال: تنظيف جاف حصري، تفادي المكواة البخارية المباشرة"
          />
          <Input
            label="الوسوم والكلمات الدلالية (Tags)"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="ملكي, لؤلؤ, هاني البحيري, فخم"
          />
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-2 pt-4 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary">
            {dressToEdit ? 'حفظ التعديلات' : 'إضافة الفستان للكتالوج'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
