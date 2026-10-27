import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Image, ShieldAlert, Sparkles, Ruler, Briefcase } from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { Suit, SuitCategory, SuitStatus, SuitGalleryItem, SuitGalleryViewType } from '../types';
import { suitStorage } from '../services/suitStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';

interface SuitModalProps {
  isOpen: boolean;
  onClose: () => void;
  suitToEdit?: Suit | null;
  onSaved: () => void;
}

const CATEGORY_OPTIONS: { value: SuitCategory; label: string }[] = [
  { value: 'classic', label: 'كلاسيك راقي (Classic)' },
  { value: 'tuxedo', label: 'تاكسيدو سهرة ملكي (Tuxedo)' },
  { value: 'slim_fit', label: 'سليم فيت عصري (Slim Fit)' },
  { value: 'modern_fit', label: 'مودرن فيت (Modern Fit)' },
  { value: 'three_piece', label: 'ثلاث قطع مع صدرية (Three Piece)' },
  { value: 'double_breasted', label: 'دبل بريستيد كلاسيك (Double Breasted)' },
  { value: 'wedding', label: 'بدلة زفاف كوتور (Wedding Groom)' },
  { value: 'formal', label: 'رسمي فاخر (Formal Luxury)' },
  { value: 'evening', label: 'سهرة بلاك تاي (Evening Black Tie)' },
];

const STATUS_OPTIONS: { value: SuitStatus; label: string }[] = [
  { value: 'available', label: 'متاح للحجز (Available)' },
  { value: 'reserved', label: 'محجوز لمناسبة (Reserved)' },
  { value: 'rented', label: 'مؤجر حالياً (Rented)' },
  { value: 'fitting', label: 'في البروفة (In Fitting)' },
  { value: 'alteration', label: 'قيد التعديل والخياطة (Alteration)' },
  { value: 'cleaning', label: 'تنظيف جاف وتعقيم (Cleaning)' },
  { value: 'maintenance', label: 'صيانة وترميم (Maintenance)' },
  { value: 'damaged', label: 'تالف بانتظار الفحص (Damaged)' },
  { value: 'inactive', label: 'مؤرشف (Inactive)' },
];

const AVAILABLE_SIZES = ['44', '46', '48', '50', '52', '54', '56', '58', '60'];

export const SuitModal: React.FC<SuitModalProps> = ({
  isOpen,
  onClose,
  suitToEdit,
  onSaved,
}) => {
  const { currentProvider, currentBusiness, hasPermission, currency } = useAuth();
  const branches = storage.getBranches(currentBusiness?.id);
  const collections = suitStorage.getCollections(currentBusiness?.id);

  const canManagePricing = hasPermission('suit.manage_pricing');

  // Basic Details
  const [name, setName] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [code, setCode] = useState('');
  const [branchId, setBranchId] = useState('');
  const [designer, setDesigner] = useState('');
  const [brand, setBrand] = useState('');
  const [collectionId, setCollectionId] = useState('');
  const [category, setCategory] = useState<SuitCategory>('tuxedo');
  const [style, setStyle] = useState('');
  const [color, setColor] = useState('أسود فحمي ملكي');
  const [fabric, setFabric] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<SuitStatus>('available');

  // Sizing & Measurements
  const [selectedSizes, setSelectedSizes] = useState<string[]>(['48', '50', '52']);
  const [chest, setChest] = useState('104');
  const [waist, setWaist] = useState('88');
  const [shoulder, setShoulder] = useState('46');
  const [sleeveLength, setSleeveLength] = useState('64');
  const [jacketLength, setJacketLength] = useState('76');
  const [trouserWaist, setTrouserWaist] = useState('86');
  const [trouserLength, setTrouserLength] = useState('106');
  const [thigh, setThigh] = useState('60');
  const [neck, setNeck] = useState('41');
  const [measurementsNotes, setMeasurementsNotes] = useState('');

  // Pricing
  const [rentalPrice, setRentalPrice] = useState('9500');
  const [salePrice, setSalePrice] = useState('32000');
  const [depositAmount, setDepositAmount] = useState('4000');
  const [fittingFee, setFittingFee] = useState('0');
  const [alterationIncluded, setAlterationIncluded] = useState(true);

  // Gallery & Media
  const [coverImage, setCoverImage] = useState('');
  const [gallery, setGallery] = useState<SuitGalleryItem[]>([]);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [newImageCaption, setNewImageCaption] = useState('');
  const [newImageViewType, setNewImageViewType] = useState<SuitGalleryViewType>('front');

  // Notes & Tags
  const [fittingNotes, setFittingNotes] = useState('');
  const [careNotes, setCareNotes] = useState('');
  const [tags, setTags] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (suitToEdit) {
      setName(suitToEdit.name);
      setNameEn(suitToEdit.nameEn || '');
      setCode(suitToEdit.code);
      setBranchId(suitToEdit.branchId);
      setDesigner(suitToEdit.designer);
      setBrand(suitToEdit.brand || '');
      setCollectionId(suitToEdit.collectionId || '');
      setCategory(suitToEdit.category);
      setStyle(suitToEdit.style);
      setColor(suitToEdit.color);
      setFabric(suitToEdit.fabric);
      setDescription(suitToEdit.description);
      setStatus(suitToEdit.status);

      setSelectedSizes(suitToEdit.standardSizes || ['48', '50']);
      setChest(suitToEdit.measurements?.chest?.toString() || '');
      setWaist(suitToEdit.measurements?.waist?.toString() || '');
      setShoulder(suitToEdit.measurements?.shoulder?.toString() || '');
      setSleeveLength(suitToEdit.measurements?.sleeveLength?.toString() || '');
      setJacketLength(suitToEdit.measurements?.jacketLength?.toString() || '');
      setTrouserWaist(suitToEdit.measurements?.trouserWaist?.toString() || '');
      setTrouserLength(suitToEdit.measurements?.trouserLength?.toString() || '');
      setThigh(suitToEdit.measurements?.thigh?.toString() || '');
      setNeck(suitToEdit.measurements?.neck?.toString() || '');
      setMeasurementsNotes(suitToEdit.measurements?.notes || '');

      setRentalPrice(suitToEdit.pricing.rentalPrice.toString());
      setSalePrice(suitToEdit.pricing.salePrice ? suitToEdit.pricing.salePrice.toString() : '');
      setDepositAmount(suitToEdit.pricing.depositAmount.toString());
      setFittingFee(suitToEdit.pricing.fittingFee ? suitToEdit.pricing.fittingFee.toString() : '0');
      setAlterationIncluded(suitToEdit.pricing.alterationIncluded);

      setCoverImage(suitToEdit.coverImage);
      setGallery(suitToEdit.gallery || []);
      setFittingNotes(suitToEdit.fittingNotes || '');
      setCareNotes(suitToEdit.careNotes || '');
      setTags(suitToEdit.tags?.join(', ') || '');
    } else {
      setName('');
      setNameEn('');
      setCode('ST-NEW-' + Math.floor(100 + Math.random() * 900));
      setBranchId(branches[0]?.id || 'br_suits_mohandessin');
      setDesigner('أوسكار ميلانو');
      setBrand('Oscar Tuxedos');
      setCollectionId(collections[0]?.id || '');
      setCategory('tuxedo');
      setStyle('إيطالي كلاسيك شال فاخر');
      setColor('أسود فحمي ملكي');
      setFabric('صوف إيطالي سوبر 150 مع ياقة ساتان');
      setDescription('');
      setStatus('available');

      setSelectedSizes(['48', '50', '52']);
      setChest('104');
      setWaist('88');
      setShoulder('46');
      setSleeveLength('64');
      setJacketLength('76');
      setTrouserWaist('86');
      setTrouserLength('106');
      setThigh('60');
      setNeck('41');
      setMeasurementsNotes('سماحية خصر 4 سم للتوسيع بالبنطلون.');

      setRentalPrice('9500');
      setSalePrice('32000');
      setDepositAmount('4000');
      setFittingFee('0');
      setAlterationIncluded(true);

      setCoverImage('https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=800&q=80');
      setGallery([]);
      setFittingNotes('');
      setCareNotes('تنظيف جاف حصري (Dry Clean Only).');
      setTags('تاكسيدو, عريس, ملكي, إيطالي');
    }
    setErrorMsg('');
  }, [suitToEdit, isOpen, branches, collections]);

  const toggleSize = (size: string) => {
    setSelectedSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    );
  };

  const handleAddGalleryItem = () => {
    if (!newImageUrl) return;
    const item: SuitGalleryItem = {
      id: 'img_' + Date.now(),
      url: newImageUrl,
      caption: newImageCaption || 'صورة البدلة',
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
    if (suitToEdit ? !hasPermission('suit.edit') : !hasPermission('suit.create')) {
      setErrorMsg(`غير مصرح لك بـ ${suitToEdit ? 'تعديل بيانات' : 'إضافة'} بدلة عريس (صلاحية ${suitToEdit ? 'suit.edit' : 'suit.create'} مطلوبة).`);
      return;
    }

    if (!canManagePricing && !suitToEdit) {
      setErrorMsg('غير مصرح لك بتحديد أو تعديل أسعار وتأمين البدلات (صلاحية suit.manage_pricing مطلوبة).');
      return;
    }

    if (!name || !code || !branchId || !designer) {
      setErrorMsg('يرجى تعبئة كافة الحقول الإلزامية (اسم البدلة، الكود، الفرع، المصمم).');
      return;
    }

    if (selectedSizes.length === 0) {
      setErrorMsg('يرجى اختيار مقاس واحد على الأقل من المقاسات المتاحة للبدلة.');
      return;
    }

    if (!currentBusiness?.id || !currentProvider?.id) {
      setErrorMsg('سياق المنشأة والمزود غير محدد، يرجى اختيار المنشأة أولاً.');
      return;
    }

    const suitId = suitToEdit ? suitToEdit.id : 'suit_' + Date.now();

    const suitData: Suit = {
      id: suitId,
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
      color,
      fabric,
      description,
      standardSizes: selectedSizes,
      measurements: {
        chest: chest ? Number(chest) : undefined,
        waist: waist ? Number(waist) : undefined,
        shoulder: shoulder ? Number(shoulder) : undefined,
        sleeveLength: sleeveLength ? Number(sleeveLength) : undefined,
        jacketLength: jacketLength ? Number(jacketLength) : undefined,
        trouserWaist: trouserWaist ? Number(trouserWaist) : undefined,
        trouserLength: trouserLength ? Number(trouserLength) : undefined,
        thigh: thigh ? Number(thigh) : undefined,
        neck: neck ? Number(neck) : undefined,
        notes: measurementsNotes,
      },
      pricing: {
        rentalPrice: canManagePricing ? Number(rentalPrice) || 0 : (suitToEdit?.pricing.rentalPrice || 0),
        salePrice: canManagePricing && salePrice ? Number(salePrice) : suitToEdit?.pricing.salePrice,
        depositAmount: canManagePricing ? Number(depositAmount) || 0 : (suitToEdit?.pricing.depositAmount || 0),
        fittingFee: canManagePricing ? Number(fittingFee) || 0 : (suitToEdit?.pricing.fittingFee || 0),
        alterationIncluded,
      },
      status,
      coverImage: coverImage || 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=800&q=80',
      gallery,
      fittingNotes,
      careNotes,
      tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
      createdAt: suitToEdit ? suitToEdit.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    suitStorage.saveSuit(suitData);
    onSaved();
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={suitToEdit ? 'تعديل بيانات بدلة العريس' : 'إضافة بدلة عريس جديدة للكتالوج'}
      subtitle="إدارة المواصفات، المقاسات، أسعار الإيجار، وتفاصيل الخياطة والمعرض"
      maxWidth="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-6 text-xs text-[#1E293B]">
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
              label="اسم البدلة باللغة العربية *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: تاكسيدو الباشا الملكي شال لابيل"
              required
            />
            <Input
              label="الاسم باللغة الإنجليزية"
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              placeholder="e.g. Royal Shawl Tuxedo"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="كود البدلة / SKU *"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="ST-ROYAL-01"
              required
            />
            <Select
              label="الفرع المتاح به البدلة *"
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              options={branches.map((b) => ({ value: b.id, label: b.name }))}
              required
            />
            <Select
              label="حالة البدلة التشغيلية *"
              value={status}
              onChange={(e) => setStatus(e.target.value as SuitStatus)}
              options={STATUS_OPTIONS}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label="قصة وتصنيف البدلة *"
              value={category}
              onChange={(e) => setCategory(e.target.value as SuitCategory)}
              options={CATEGORY_OPTIONS}
              required
            />
            <Input
              label="المصمم أو دار الأزياء *"
              value={designer}
              onChange={(e) => setDesigner(e.target.value)}
              placeholder="أوسكار ميلانو / أرماندو"
              required
            />
            <Select
              label="المجموعة / الكولكشن"
              value={collectionId}
              onChange={(e) => setCollectionId(e.target.value)}
              options={[
                { value: '', label: 'بدون مجموعة محددة' },
                ...collections.map((c) => ({ value: c.id, label: `${c.name} (${c.seasonYear})` })),
              ]}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="الستايل والتصميم"
              value={style}
              onChange={(e) => setStyle(e.target.value)}
              placeholder="إيطالي كلاسيك شال فاخر"
            />
            <Input
              label="اللون الأساسي *"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              placeholder="أسود فحمي، كحلي، فيراني"
              required
            />
            <Input
              label="خامة القماش والنسيج"
              value={fabric}
              onChange={(e) => setFabric(e.target.value)}
              placeholder="صوف إيطالي سوبر 150 مع ساتان"
            />
          </div>

          <Textarea
            label="الوصف والمميزات"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="اكتب وصفاً جذاباً للبدلة ونوعية الياقة والأزرار المناسبة للزفاف..."
            rows={2}
          />
        </div>

        {/* Section 2: Standard Sizes & Groom Measurements */}
        <div className="space-y-3 pt-3 border-t border-[#E2E8F0]">
          <div className="flex items-center gap-1.5 text-sm font-bold text-[#1E293B]">
            <Ruler className="w-4 h-4 text-[#582F8E]" />
            <span>المقاسات المتوفرة والقياسات الأساسية للبدلة</span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1E293B] mb-1.5">
              المقاسات القياسية المتوفرة (اختر المقاسات المتوافرة في المخزون) *:
            </label>
            <div className="flex flex-wrap gap-2">
              {AVAILABLE_SIZES.map((size) => {
                const isSelected = selectedSizes.includes(size);
                return (
                  <button
                    type="button"
                    key={size}
                    onClick={() => toggleSize(size)}
                    className={`px-3 py-1.5 rounded-[10px] text-xs font-mono font-bold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#582F8E] text-white shadow-xs'
                        : 'bg-[#F8FAFC] text-[#64748B] border border-[#E2E8F0] hover:bg-slate-100'
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <Input
              label="محيط الصدر (Chest cm)"
              type="number"
              value={chest}
              onChange={(e) => setChest(e.target.value)}
              placeholder="104"
            />
            <Input
              label="محيط الخصر (Waist cm)"
              type="number"
              value={waist}
              onChange={(e) => setWaist(e.target.value)}
              placeholder="88"
            />
            <Input
              label="عرض الأكتاف (Shoulder cm)"
              type="number"
              value={shoulder}
              onChange={(e) => setShoulder(e.target.value)}
              placeholder="46"
            />
            <Input
              label="طول الكم (Sleeve cm)"
              type="number"
              value={sleeveLength}
              onChange={(e) => setSleeveLength(e.target.value)}
              placeholder="64"
            />
            <Input
              label="طول الجاكيت (Jacket Length cm)"
              type="number"
              value={jacketLength}
              onChange={(e) => setJacketLength(e.target.value)}
              placeholder="76"
            />
            <Input
              label="خصر البنطلون (Trouser Waist cm)"
              type="number"
              value={trouserWaist}
              onChange={(e) => setTrouserWaist(e.target.value)}
              placeholder="86"
            />
            <Input
              label="طول البنطلون (Trouser Length cm)"
              type="number"
              value={trouserLength}
              onChange={(e) => setTrouserLength(e.target.value)}
              placeholder="106"
            />
            <Input
              label="محيط الرقبة (Neck cm)"
              type="number"
              value={neck}
              onChange={(e) => setNeck(e.target.value)}
              placeholder="41"
            />
          </div>

          <Input
            label="ملاحظات القياس وإمكانية التوسيع / التضييق"
            value={measurementsNotes}
            onChange={(e) => setMeasurementsNotes(e.target.value)}
            placeholder="مثال: سماحية خياطة 4 سم للتوسيع بالبنطلون وتجسيم خفيف بالجاكيت"
          />
        </div>

        {/* Section 3: Pricing */}
        <div className="space-y-3 pt-3 border-t border-[#E2E8F0]">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-[#1E293B]">
              التسعير والتأمين المسترد ({currency})
            </span>
            {!canManagePricing && (
              <span className="text-[11px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded font-semibold flex items-center gap-1">
                <ShieldAlert className="w-3.5 h-3.5" />
                تعديل الأسعار يتطلب صلاحية إدارة التسعير (suit.manage_pricing)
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
              label={`قيمة التأمين المسترد (${currency}) *`}
              type="number"
              value={depositAmount}
              onChange={(e) => setDepositAmount(e.target.value)}
              disabled={!canManagePricing}
              required
            />
          </div>

          <div className="flex items-center gap-4 pt-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={alterationIncluded}
                onChange={(e) => setAlterationIncluded(e.target.checked)}
                className="w-4 h-4 text-[#582F8E] rounded focus:ring-purple-400"
              />
              <span className="text-xs font-semibold text-[#1E293B]">
                التعديلات القياسية (تقصير البنطلون والأكمام) مشمولة مجاناً في السعر
              </span>
            </label>
          </div>
        </div>

        {/* Section 4: Images & Gallery */}
        <div className="space-y-3 pt-3 border-t border-[#E2E8F0]">
          <div className="flex items-center gap-1.5 text-sm font-bold text-[#1E293B]">
            <Image className="w-4 h-4 text-[#582F8E]" />
            <span>الصور ومعرض البدلة</span>
          </div>

          <Input
            label="رابط الصورة الرئيسية (Cover Image URL) *"
            value={coverImage}
            onChange={(e) => setCoverImage(e.target.value)}
            placeholder="https://..."
            required
          />

          <div className="p-3 bg-[#F8FAFC] rounded-[12px] border border-[#E2E8F0] space-y-3">
            <span className="text-xs font-bold text-[#1E293B] block">إضافة صورة للمعرض:</span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <Input
                label=""
                placeholder="رابط الصورة https://..."
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
              />
              <Input
                label=""
                placeholder="الوصف (مثال: تفاصيل الياقة)"
                value={newImageCaption}
                onChange={(e) => setNewImageCaption(e.target.value)}
              />
              <div className="flex items-center gap-2">
                <Select
                  label=""
                  value={newImageViewType}
                  onChange={(e) => setNewImageViewType(e.target.value as SuitGalleryViewType)}
                  options={[
                    { value: 'front', label: 'أمامي كامل' },
                    { value: 'back', label: 'خلفي' },
                    { value: 'side', label: 'جانبي' },
                    { value: 'lapel_details', label: 'تفاصيل الياقة' },
                    { value: 'fabric_closeup', label: 'ملمس القماش' },
                    { value: 'vest_inner', label: 'الفيست والبطانة' },
                    { value: 'accessories', label: 'الإكسسوارات' },
                  ]}
                />
                <Button
                  type="button"
                  variant="outline"
                  icon={<Plus className="w-4 h-4" />}
                  onClick={handleAddGalleryItem}
                >
                  إضافة
                </Button>
              </div>
            </div>

            {gallery.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                {gallery.map((g) => (
                  <div key={g.id} className="relative group rounded-lg overflow-hidden border border-[#E2E8F0] bg-white h-24">
                    <img src={g.url} alt={g.caption} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-between p-2 text-white text-[10px]">
                      <span className="truncate">{g.caption}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveGalleryItem(g.id)}
                        className="p-1 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Section 5: Care Notes & Tags */}
        <div className="space-y-3 pt-3 border-t border-[#E2E8F0]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="تعليمات الغسيل والعناية"
              value={careNotes}
              onChange={(e) => setCareNotes(e.target.value)}
              placeholder="تنظيف جاف فقط، لا يتم الكي المباشر"
            />
            <Input
              label="الكلمات المفتاحية (Tags)"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="تاكسيدو, شال, عريس, أسود"
            />
          </div>
          <Textarea
            label="ملاحظات البروفة والتجربة"
            value={fittingNotes}
            onChange={(e) => setFittingNotes(e.target.value)}
            placeholder="ملاحظات تفيد الترزي واستشاري المظهر أثناء جلسة قياس العريس..."
            rows={2}
          />
        </div>

        {/* Footer Actions */}
        <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-end gap-2">
          <Button variant="outline" type="button" onClick={onClose}>
            إلغاء
          </Button>
          <Button variant="primary" type="submit">
            {suitToEdit ? 'حفظ التعديلات' : 'إضافة البدلة للكتالوج'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
