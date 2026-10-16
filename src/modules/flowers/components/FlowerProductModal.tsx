import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { FlowerProduct, FlowerCategory, FlowerSeasonalStatus, FlowerOrigin } from '../types';
import { flowerStorage } from '../services/flowerStorage';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';

interface FlowerProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  product?: FlowerProduct | null;
}

export const FlowerProductModal: React.FC<FlowerProductModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  product,
}) => {
  const { currentBusiness, currentBranchId, currentUser, currency } = useAuth();
  const businessId = currentBusiness?.id || 'biz_flowers_1';
  const branches = storage.getBranches(businessId);
  const suppliers = flowerStorage.getSuppliers(businessId);

  const [name, setName] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState<FlowerCategory>('roses');
  const [color, setColor] = useState('أبيض');
  const [stemPrice, setStemPrice] = useState('30');
  const [salePrice, setSalePrice] = useState('60');
  const [unit, setUnit] = useState('ساق');
  const [stockQuantity, setStockQuantity] = useState('100');
  const [minThreshold, setMinThreshold] = useState('20');
  const [seasonalStatus, setSeasonalStatus] = useState<FlowerSeasonalStatus>('all_year');
  const [origin, setOrigin] = useState<FlowerOrigin>('imported_holland');
  const [supplierId, setSupplierId] = useState('');
  const [branchId, setBranchId] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (product) {
      setName(product.name);
      setNameAr(product.nameAr);
      setSku(product.sku);
      setCategory(product.category);
      setColor(product.color);
      setStemPrice(product.stemPrice.toString());
      setSalePrice(product.salePrice.toString());
      setUnit(product.unit);
      setStockQuantity(product.stockQuantity.toString());
      setMinThreshold(product.minThreshold.toString());
      setSeasonalStatus(product.seasonalStatus);
      setOrigin(product.origin);
      setSupplierId(product.supplierId || '');
      setBranchId(product.branchId || '');
      setNotes(product.notes || '');
    } else {
      setName('');
      setNameAr('');
      setSku(`FL-${Math.floor(1000 + Math.random() * 9000)}`);
      setCategory('roses');
      setColor('أبيض');
      setStemPrice('30');
      setSalePrice('60');
      setUnit('ساق');
      setStockQuantity('100');
      setMinThreshold('20');
      setSeasonalStatus('all_year');
      setOrigin('imported_holland');
      setSupplierId(suppliers[0]?.id || '');
      setBranchId(currentBranchId !== 'all' ? currentBranchId : (branches[0]?.id || ''));
      setNotes('');
    }
    setError(null);
  }, [product, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const sPrice = parseFloat(salePrice);
    const cPrice = parseFloat(stemPrice);
    const stock = parseInt(stockQuantity) || 0;
    const threshold = parseInt(minThreshold) || 0;

    if (isNaN(sPrice) || sPrice < 0) {
      setError('يرجى إدخال سعر بيع صحيح وغير سالب.');
      return;
    }
    if (isNaN(cPrice) || cPrice < 0) {
      setError('يرجى إدخال سعر تكلفة صحيح وغير سالب.');
      return;
    }

    try {
      const productObj: FlowerProduct = {
        id: product ? product.id : `flp_${Date.now()}`,
        providerId: currentBusiness?.providerId || 'prov_egypt_1',
        businessId,
        branchId: branchId || undefined,
        sku: sku || `FL-${Date.now().toString().slice(-4)}`,
        name: name.trim() || nameAr.trim(),
        nameAr: nameAr.trim() || name.trim(),
        category,
        color: color.trim() || 'طبيعي',
        stemPrice: cPrice,
        salePrice: sPrice,
        unit: unit.trim() || 'ساق',
        stockQuantity: stock,
        minThreshold: threshold,
        seasonalStatus,
        origin,
        supplierId: supplierId || undefined,
        active: product ? product.active : true,
        notes: notes.trim() || undefined,
        createdAt: product ? product.createdAt : new Date().toISOString(),
      };

      flowerStorage.saveProduct(productObj, currentUser?.id);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'حدث خطأ أثناء حفظ الصنف الزهري.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={product ? 'تعديل بيانات صنف الزهور' : 'إضافة صنف زهور أو نباتات جديد'}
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
            label="اسم الزهرة (عربي) *"
            value={nameAr}
            onChange={(e) => setNameAr(e.target.value)}
            placeholder="مثال: ورد بلدي أبيض إكسبلورر"
            required
          />

          <Input
            label="الاسم الإنجليزي / التجاري"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="White Explorer Roses"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Select
            label="التصنيف الزهري *"
            value={category}
            onChange={(e) => setCategory(e.target.value as FlowerCategory)}
            options={[
              { value: 'roses', label: 'ورود جوري وبلدي (Roses)' },
              { value: 'cut_flowers', label: 'زهور قطف متنوعة (Cut Flowers)' },
              { value: 'exotics', label: 'أوركيد وزهور استوائية (Exotics)' },
              { value: 'greenery', label: 'أوراق خضراء وزينة (Greenery)' },
              { value: 'dried_preserved', label: 'زهور مجففة ومحنطة (Dried)' },
              { value: 'accessories_ribbons', label: 'شرائط وأكسسوارات (Ribbons)' },
              { value: 'vases_bases', label: 'فازات وقواعد معدنية (Vases)' },
            ]}
          />

          <Input
            label="اللون الرئيسي *"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            placeholder="أبيض، أحمر، وردي..."
            required
          />

          <Input
            label="رمز الصنف (SKU)"
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            placeholder="FL-ROSE-01"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            label={`سعر البيع (${currency}) *`}
            type="number"
            min="0"
            step="1"
            value={salePrice}
            onChange={(e) => setSalePrice(e.target.value)}
            required
          />

          <Input
            label={`سعر التكلفة (${currency}) *`}
            type="number"
            min="0"
            step="1"
            value={stemPrice}
            onChange={(e) => setStemPrice(e.target.value)}
            required
          />

          <Select
            label="وحدة القياس *"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            options={[
              { value: 'ساق', label: 'ساق (Stem)' },
              { value: 'حزمة / باقة', label: 'حزمة / باقة (Bunch)' },
              { value: 'قطعة', label: 'قطعة (Piece)' },
              { value: 'لفة', label: 'لفة (Roll)' },
              { value: 'فازة', label: 'فازة (Vase)' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            label="الرصيد المتاح بالمخزن *"
            type="number"
            min="0"
            value={stockQuantity}
            onChange={(e) => setStockQuantity(e.target.value)}
            required
          />

          <Input
            label="حد التنبيه بنقص المخزون"
            type="number"
            min="0"
            value={minThreshold}
            onChange={(e) => setMinThreshold(e.target.value)}
          />

          <Select
            label="بلد المنشأ / المصدر *"
            value={origin}
            onChange={(e) => setOrigin(e.target.value as FlowerOrigin)}
            options={[
              { value: 'imported_holland', label: 'مستورد من هولندا (Holland)' },
              { value: 'imported_ecuador', label: 'مستورد من الإكوادور (Ecuador)' },
              { value: 'imported_kenya', label: 'مستورد من كينيا (Kenya)' },
              { value: 'local_egypt', label: 'محلي مصري (Local Egypt)' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Select
            label="الموسمية"
            value={seasonalStatus}
            onChange={(e) => setSeasonalStatus(e.target.value as FlowerSeasonalStatus)}
            options={[
              { value: 'all_year', label: 'متوفر طوال العام' },
              { value: 'spring', label: 'ربيعي' },
              { value: 'summer', label: 'صيفي' },
              { value: 'autumn', label: 'خريفي' },
              { value: 'winter', label: 'شتوي' },
            ]}
          />

          <Select
            label="المورد الرئيسي"
            value={supplierId}
            onChange={(e) => setSupplierId(e.target.value)}
            options={[
              { value: '', label: 'بدون تحديد مورد' },
              ...suppliers.map((s) => ({ value: s.id, label: s.name })),
            ]}
          />

          <Select
            label="الفرع المخصص"
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            options={[
              { value: '', label: 'كافة الفروع' },
              ...branches.map((b) => ({ value: b.id, label: b.name })),
            ]}
          />
        </div>

        <Textarea
          label="ملاحظات العناية والتخزين"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="مثال: يفضل حفظه في درجة حرارة 4-6 مئوية مع تغيير الماء كل يومين..."
          rows={2}
        />

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
          <Button variant="outline" type="button" onClick={onClose}>
            إلغاء
          </Button>
          <Button variant="primary" type="submit">
            {product ? 'حفظ التعديلات' : 'إضافة الصنف'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
