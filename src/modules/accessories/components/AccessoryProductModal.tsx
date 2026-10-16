import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { AccessoryProduct, AccessoryCategory, AccessoryMode, AccessoryGender } from '../types';

interface AccessoryProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (product: AccessoryProduct) => void;
  product?: AccessoryProduct | null;
  businessId: string;
  providerId: string;
  branchId?: string;
}

export const AccessoryProductModal: React.FC<AccessoryProductModalProps> = ({
  isOpen,
  onClose,
  onSave,
  product,
  businessId,
  providerId,
  branchId,
}) => {
  const [name, setName] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState<AccessoryCategory>('tiaras_crowns');
  const [subcategory, setSubcategory] = useState('');
  const [description, setDescription] = useState('');
  const [brand, setBrand] = useState('');
  const [material, setMaterial] = useState('');
  const [color, setColor] = useState('');
  const [size, setSize] = useState('');
  const [gender, setGender] = useState<AccessoryGender>('bridal');
  const [image, setImage] = useState('');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  const [mode, setMode] = useState<AccessoryMode>('both');
  const [salePrice, setSalePrice] = useState<number>(0);
  const [rentalPrice, setRentalPrice] = useState<number>(0);
  const [replacementCost, setReplacementCost] = useState<number>(0);
  const [depositAmount, setDepositAmount] = useState<number>(0);
  const [stockQuantity, setStockQuantity] = useState<number>(1);
  const [minStockThreshold, setMinStockThreshold] = useState<number>(1);
  const [isSerialized, setIsSerialized] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (product) {
      setName(product.name || '');
      setNameAr(product.nameAr || '');
      setSku(product.sku || '');
      setCategory(product.category || 'tiaras_crowns');
      setSubcategory(product.subcategory || '');
      setDescription(product.description || '');
      setBrand(product.brand || '');
      setMaterial(product.material || '');
      setColor(product.color || '');
      setSize(product.size || '');
      setGender(product.gender || 'bridal');
      setImage(product.image || '');
      setStatus(product.status || 'active');
      setMode(product.mode || 'both');
      setSalePrice(product.salePrice || 0);
      setRentalPrice(product.rentalPrice || 0);
      setReplacementCost(product.replacementCost || 0);
      setDepositAmount(product.depositAmount || 0);
      setStockQuantity(product.stockQuantity || 1);
      setMinStockThreshold(product.minStockThreshold || 1);
      setIsSerialized(!!product.isSerialized);
    } else {
      setName('');
      setNameAr('');
      setSku(`AC-${Date.now().toString().slice(-4)}`);
      setCategory('tiaras_crowns');
      setSubcategory('');
      setDescription('');
      setBrand('');
      setMaterial('زركون سويسري مطلي بلاتين');
      setColor('فضي بلاتين');
      setSize('');
      setGender('bridal');
      setImage('');
      setStatus('active');
      setMode('both');
      setSalePrice(5000);
      setRentalPrice(1800);
      setReplacementCost(4500);
      setDepositAmount(1500);
      setStockQuantity(2);
      setMinStockThreshold(1);
      setIsSerialized(false);
    }
    setError(null);
  }, [product, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() && !nameAr.trim()) {
      setError('يرجى إدخال اسم صنف الإكسسوارات.');
      return;
    }
    if (salePrice < 0 || rentalPrice < 0 || replacementCost < 0 || depositAmount < 0 || stockQuantity < 0) {
      setError('الأسعار والمخزون ومبالغ التأمين لا يمكن أن تكون سالبة.');
      return;
    }

    const available = product ? Math.max(0, stockQuantity - (product.reservedQuantity || 0)) : stockQuantity;
    const reserved = product ? (product.reservedQuantity || 0) : 0;

    const savedProduct: AccessoryProduct = {
      id: product?.id || `acc_prod_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      providerId: product?.providerId || providerId || 'prov_egypt_1',
      businessId: product?.businessId || businessId || 'biz_accessories_1',
      branchId: product?.branchId || branchId,
      sku: sku.trim() || `AC-${Date.now().toString().slice(-4)}`,
      name: name.trim() || nameAr.trim(),
      nameAr: nameAr.trim() || name.trim(),
      category,
      subcategory: subcategory.trim() || undefined,
      description: description.trim(),
      brand: brand.trim() || undefined,
      material: material.trim(),
      color: color.trim(),
      size: size.trim() || undefined,
      gender,
      image: image.trim() || undefined,
      status,
      mode,
      salePrice: Number(salePrice),
      rentalPrice: Number(rentalPrice),
      replacementCost: Number(replacementCost),
      depositAmount: Number(depositAmount),
      stockQuantity: Number(stockQuantity),
      availableQuantity: available,
      reservedQuantity: reserved,
      minStockThreshold: Number(minStockThreshold),
      isSerialized,
      serializedItems: product?.serializedItems || [],
      variants: product?.variants || [],
      createdAt: product?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    onSave(savedProduct);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={product ? 'تعديل قطعة إكسسوارات' : 'إضافة قطعة إكسسوارات جديدة'}
      subtitle="إدارة بيانات القطع والتيجان وأطقم المجوهرات الملكية"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label="الاسم بالعربية *"
            required
            value={nameAr}
            onChange={(e) => setNameAr(e.target.value)}
            placeholder="مثال: تاج الملكة فيكتوريا الفاخر"
          />
          <Input
            label="الاسم بالإنجليزية"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Royal Victoria Tiara"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Input
            label="رمز الصنف (SKU) *"
            required
            value={sku}
            onChange={(e) => setSku(e.target.value)}
          />
          <Select
            label="التصنيف الأساسي *"
            value={category}
            onChange={(e) => setCategory(e.target.value as AccessoryCategory)}
            options={[
              { value: 'tiaras_crowns', label: 'تيجان ملكية وزينة رأس' },
              { value: 'jewelry_sets', label: 'أطقم مجوهرات كاملة' },
              { value: 'earrings', label: 'أقراط وحلقان' },
              { value: 'necklaces', label: 'عقود وسلاسل' },
              { value: 'bracelets', label: 'أساور ودلايات' },
              { value: 'veils', label: 'طرح زفاف مطرزة وإسبانية' },
              { value: 'hair_accessories', label: 'هيدبيس وتوك شعر كريستال' },
              { value: 'bridal_belts', label: 'أحزمة فساتين مرصعة' },
              { value: 'gloves', label: 'قفازات دانتيل وستان' },
              { value: 'handbags', label: 'حقائب سواريه ومحافظ' },
              { value: 'bridal_shoes', label: 'أحذية زفاف مطرزة' },
              { value: 'groom_accessories', label: 'إكسسوارات العريس (أزرار وساعات)' },
              { value: 'custom_bespoke', label: 'تصميم مخصص Bespoke' },
            ]}
          />
          <Select
            label="الفئة المستهدفة"
            value={gender}
            onChange={(e) => setGender(e.target.value as AccessoryGender)}
            options={[
              { value: 'bridal', label: 'العروس (Bridal)' },
              { value: 'groom', label: 'العريس (Groom)' },
              { value: 'unisex', label: 'مشترك / للجنسين' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Select
            label="نمط التشغيل (بيع / إيجار) *"
            value={mode}
            onChange={(e) => setMode(e.target.value as AccessoryMode)}
            options={[
              { value: 'both', label: 'متاح للبيع والتأجير معاً' },
              { value: 'rental', label: 'تأجير فقط (Rental Only)' },
              { value: 'sale', label: 'بيع فقط (Sale Only)' },
            ]}
          />
          <Input
            label="الخامة / المعدن"
            value={material}
            onChange={(e) => setMaterial(e.target.value)}
            placeholder="مثال: زركون، فضة 925، بلاتين"
          />
          <Input
            label="اللون والطلاء"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            placeholder="مثال: فضي بلاتين، ذهب أصفر"
          />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-[#F8FAFC] p-3 rounded-xl border border-[#E2E8F0]">
          {(mode === 'sale' || mode === 'both') && (
            <Input
              label="سعر البيع (ج.م) *"
              type="number"
              min="0"
              required
              value={salePrice}
              onChange={(e) => setSalePrice(Number(e.target.value))}
            />
          )}
          {(mode === 'rental' || mode === 'both') && (
            <>
              <Input
                label="سعر الإيجار (ج.م) *"
                type="number"
                min="0"
                required
                value={rentalPrice}
                onChange={(e) => setRentalPrice(Number(e.target.value))}
              />
              <Input
                label="مبلغ التأمين / الوديعة (ج.م) *"
                type="number"
                min="0"
                required
                value={depositAmount}
                onChange={(e) => setDepositAmount(Number(e.target.value))}
              />
            </>
          )}
          <Input
            label="تكلفة الاستبدال في حالة التلف"
            type="number"
            min="0"
            value={replacementCost}
            onChange={(e) => setReplacementCost(Number(e.target.value))}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Input
            label="إجمالي كمية المخزون *"
            type="number"
            min="0"
            required
            value={stockQuantity}
            onChange={(e) => setStockQuantity(Number(e.target.value))}
          />
          <Input
            label="الحد الأدنى للتنبيه *"
            type="number"
            min="0"
            required
            value={minStockThreshold}
            onChange={(e) => setMinStockThreshold(Number(e.target.value))}
          />
          <Select
            label="حالة الصنف"
            value={status}
            onChange={(e) => setStatus(e.target.value as 'active' | 'inactive')}
            options={[
              { value: 'active', label: 'نشط ومتاح' },
              { value: 'inactive', label: 'معطل مؤقتاً' },
            ]}
          />
        </div>

        <div className="flex items-center gap-2 p-2 bg-[#F3EAFA] text-[#582F8E] rounded-xl text-sm font-semibold">
          <input
            type="checkbox"
            id="isSerialized"
            checked={isSerialized}
            onChange={(e) => setIsSerialized(e.target.checked)}
            className="w-4 h-4 rounded text-[#582F8E] focus:ring-[#582F8E]"
          />
          <label htmlFor="isSerialized" className="cursor-pointer">
            تتبع هذه القطعة كأصل مميز برقم تسلسلي خاص (Serialized Tracking)
          </label>
        </div>

        <Textarea
          label="الوصف والملاحظات"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="تفاصيل العلبة، التغليف، تعليمات الحفظ والعناية..."
        />

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary">
            {product ? 'حفظ التعديلات' : 'إضافة القطعة'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
