import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { FlowerArrangement, FlowerArrangementCategory, ArrangementComponent } from '../types';
import { flowerStorage } from '../services/flowerStorage';
import { useAuth } from '../../../context/AuthContext';
import { Plus, Trash2, Sparkles, DollarSign } from 'lucide-react';

interface FlowerArrangementModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  arrangement?: FlowerArrangement | null;
}

export const FlowerArrangementModal: React.FC<FlowerArrangementModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  arrangement,
}) => {
  const { currentBusiness, currentBranchId, currentUser, currency } = useAuth();
  const businessId = currentBusiness?.id || 'biz_flowers_1';
  const allProducts = flowerStorage.getProducts(businessId);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<FlowerArrangementCategory>('bridal_bouquet');
  const [components, setComponents] = useState<ArrangementComponent[]>([]);
  const [laborFee, setLaborFee] = useState('350');
  const [price, setPrice] = useState('1800');
  const [preparationMinutes, setPreparationMinutes] = useState('45');
  const [colorPaletteInput, setColorPaletteInput] = useState('أبيض, أخضر, لؤلؤي');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (arrangement) {
      setName(arrangement.name);
      setDescription(arrangement.description);
      setCategory(arrangement.category);
      setComponents(arrangement.components || []);
      setLaborFee(arrangement.laborFee.toString());
      setPrice(arrangement.price.toString());
      setPreparationMinutes(arrangement.preparationMinutes.toString());
      setColorPaletteInput(arrangement.colorPalette.join(', '));
    } else {
      setName('');
      setDescription('');
      setCategory('bridal_bouquet');
      setComponents(
        allProducts.slice(0, 2).map((p) => ({
          productId: p.id,
          productName: p.nameAr,
          quantity: 10,
          unitCost: p.stemPrice,
          unitPrice: p.salePrice,
          total: p.salePrice * 10,
        }))
      );
      setLaborFee('350');
      setPrice('1800');
      setPreparationMinutes('45');
      setColorPaletteInput('أبيض, أخضر, عاجي');
    }
    setError(null);
  }, [arrangement, isOpen]);

  const addComponentRow = () => {
    if (allProducts.length === 0) return;
    const p = allProducts[0];
    setComponents((prev) => [
      ...prev,
      {
        productId: p.id,
        productName: p.nameAr,
        quantity: 5,
        unitCost: p.stemPrice,
        unitPrice: p.salePrice,
        total: p.salePrice * 5,
      },
    ]);
  };

  const removeComponentRow = (index: number) => {
    setComponents((prev) => prev.filter((_, i) => i !== index));
  };

  const handleProductChange = (index: number, newProdId: string) => {
    const p = allProducts.find((prod) => prod.id === newProdId);
    if (!p) return;
    setComponents((prev) => {
      const copy = [...prev];
      copy[index] = {
        ...copy[index],
        productId: p.id,
        productName: p.nameAr,
        unitCost: p.stemPrice,
        unitPrice: p.salePrice,
        total: p.salePrice * copy[index].quantity,
      };
      return copy;
    });
  };

  const handleQuantityChange = (index: number, qtyStr: string) => {
    const q = Math.max(1, parseInt(qtyStr) || 1);
    setComponents((prev) => {
      const copy = [...prev];
      copy[index] = {
        ...copy[index],
        quantity: q,
        total: copy[index].unitPrice * q,
      };
      return copy;
    });
  };

  // Compute total cost and components value
  const totalCostOfComponents = components.reduce((sum, c) => sum + c.unitCost * c.quantity, 0);
  const totalSalesOfComponents = components.reduce((sum, c) => sum + c.total, 0);
  const totalCalculatedCost = totalCostOfComponents + (parseFloat(laborFee) || 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const finalPrice = parseFloat(price);
    const labFee = parseFloat(laborFee) || 0;
    const prepMins = parseInt(preparationMinutes) || 30;

    if (isNaN(finalPrice) || finalPrice < 0) {
      setError('يرجى إدخال سعر بيع صحيح وغير سالب.');
      return;
    }
    if (components.length === 0) {
      setError('يرجى إضافة مكون زهري واحد على الأقل للتنسيق.');
      return;
    }

    try {
      const colors = colorPaletteInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const arrangementObj: FlowerArrangement = {
        id: arrangement ? arrangement.id : `fla_${Date.now()}`,
        providerId: currentBusiness?.providerId || 'prov_egypt_1',
        businessId,
        sku: arrangement ? arrangement.sku : `ARR-${Date.now().toString().slice(-4)}`,
        name: name.trim(),
        description: description.trim(),
        category,
        components,
        laborFee: labFee,
        totalCost: totalCalculatedCost,
        price: finalPrice,
        preparationMinutes: prepMins,
        colorPalette: colors.length > 0 ? colors : ['أبيض'],
        active: arrangement ? arrangement.active : true,
        createdAt: arrangement ? arrangement.createdAt : new Date().toISOString(),
      };

      flowerStorage.saveArrangement(arrangementObj, currentUser?.id);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'حدث خطأ أثناء حفظ التنسيق الزهري.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={arrangement ? 'تعديل التنسيق أو الباقة' : 'تصميم باقة أو تنسيق زهري جديد'}
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-right max-h-[80vh] overflow-y-auto px-1" dir="rtl">
        {error && (
          <div className="p-3 text-sm bg-rose-50 text-rose-700 border border-rose-200 rounded-lg">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="اسم التنسيق / الباقة *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثال: مسكة العروس الملكية الشلال بالأوركيد"
            required
          />

          <Select
            label="نوع التنسيق الزهري *"
            value={category}
            onChange={(e) => setCategory(e.target.value as FlowerArrangementCategory)}
            options={[
              { value: 'bridal_bouquet', label: 'مسكة / باقة العروس (Bridal Bouquet)' },
              { value: 'bridesmaid_bouquet', label: 'باقات وصيفات العروس (Bridesmaids)' },
              { value: 'boutonniere', label: 'وردة جيب بدلة العريس (Boutonnière)' },
              { value: 'corsage', label: 'إسوارة ورد المعصم (Corsage)' },
              { value: 'centerpiece', label: 'سنتربيس طاولات المعازيم (Centerpiece)' },
              { value: 'car_decoration', label: 'طقم تزيين سيارة الزفاف (Car Florals)' },
              { value: 'entrance_arch', label: 'قوس ومدخل القاعة (Entrance Arch)' },
              { value: 'stage_backdrop', label: 'زهور الكوشة والمسرح (Stage Backdrop)' },
              { value: 'flower_box', label: 'بوكس وهدايا الزهور (Flower Box)' },
              { value: 'flower_stand', label: 'حامل واستند زهور (Flower Stand)' },
            ]}
          />
        </div>

        <Textarea
          label="الوصف والتفاصيل الفنية"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="تفاصيل التنسيق، درجات الألوان، وطريقة لف الشريط..."
          rows={2}
        />

        {/* Components Selector */}
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#582F8E]" />
              مكونات التنسيق من الزهور والأوراق
            </h4>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addComponentRow}
              className="text-xs flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              إضافة زهرة / مكون
            </Button>
          </div>

          <div className="space-y-2">
            {components.map((comp, idx) => (
              <div key={idx} className="flex items-center gap-2 bg-white p-2.5 rounded-lg border border-slate-200">
                <div className="flex-1">
                  <select
                    value={comp.productId}
                    onChange={(e) => handleProductChange(idx, e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded px-2 py-1.5 bg-white focus:outline-none focus:ring-1 focus:ring-[#582F8E]"
                  >
                    {allProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nameAr} ({p.salePrice} {currency} / {p.unit})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="w-24">
                  <input
                    type="number"
                    min="1"
                    value={comp.quantity}
                    onChange={(e) => handleQuantityChange(idx, e.target.value)}
                    className="w-full text-xs text-center border border-slate-200 rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-[#582F8E]"
                    title="العدد أو الكمية"
                  />
                </div>
                <div className="w-28 text-left text-xs font-bold text-slate-700">
                  {comp.total} {currency}
                </div>
                <button
                  type="button"
                  onClick={() => removeComponentRow(idx)}
                  className="text-rose-600 hover:text-rose-800 p-1"
                  title="حذف المكون"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center text-xs font-semibold text-slate-600 pt-2 border-t border-slate-200">
            <span>إجمالي تكلفة المكونات: {totalCostOfComponents} {currency}</span>
            <span>قيمة مبيعات المكونات: {totalSalesOfComponents} {currency}</span>
          </div>
        </div>

        {/* Financials & Timing */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            label={`سعر البيع النهائي (${currency}) *`}
            type="number"
            min="0"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
          />

          <Input
            label={`أتعاب التنسيق والعمالة (${currency})`}
            type="number"
            min="0"
            value={laborFee}
            onChange={(e) => setLaborFee(e.target.value)}
          />

          <Input
            label="مدة التجهيز والتنسيق (بالدقائق)"
            type="number"
            min="10"
            value={preparationMinutes}
            onChange={(e) => setPreparationMinutes(e.target.value)}
          />
        </div>

        <Input
          label="باليت الألوان (مفصولة بفاصلة)"
          value={colorPaletteInput}
          onChange={(e) => setColorPaletteInput(e.target.value)}
          placeholder="مثال: أبيض, أخضر سيلفر, لؤلؤي"
        />

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
          <Button variant="outline" type="button" onClick={onClose}>
            إلغاء
          </Button>
          <Button variant="primary" type="submit">
            {arrangement ? 'حفظ التعديلات' : 'إنشاء التنسيق'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
