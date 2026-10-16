import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { Plus, Trash2 } from 'lucide-react';
import { AccessorySet, AccessoryProduct, AccessoryMode } from '../types';

interface AccessorySetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (setItem: AccessorySet) => void;
  setItem?: AccessorySet | null;
  products: AccessoryProduct[];
  businessId: string;
  providerId: string;
  branchId?: string;
}

export const AccessorySetModal: React.FC<AccessorySetModalProps> = ({
  isOpen,
  onClose,
  onSave,
  setItem,
  products,
  businessId,
  providerId,
  branchId,
}) => {
  const [name, setName] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [sku, setSku] = useState('');
  const [description, setDescription] = useState('');
  const [mode, setMode] = useState<AccessoryMode>('both');
  const [salePrice, setSalePrice] = useState<number>(0);
  const [rentalPrice, setRentalPrice] = useState<number>(0);
  const [depositAmount, setDepositAmount] = useState<number>(0);
  const [discount, setDiscount] = useState<number>(0);
  const [active, setActive] = useState(true);
  const [selectedItems, setSelectedItems] = useState<{ productId: string; quantity: number }[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (setItem) {
      setName(setItem.name || '');
      setNameAr(setItem.nameAr || '');
      setSku(setItem.sku || '');
      setDescription(setItem.description || '');
      setMode(setItem.mode || 'both');
      setSalePrice(setItem.salePrice || 0);
      setRentalPrice(setItem.rentalPrice || 0);
      setDepositAmount(setItem.depositAmount || 0);
      setDiscount(setItem.discount || 0);
      setActive(setItem.active ?? true);
      setSelectedItems(setItem.items ? [...setItem.items] : []);
    } else {
      setName('');
      setNameAr('');
      setSku(`BUNDLE-${Date.now().toString().slice(-4)}`);
      setDescription('');
      setMode('both');
      setSalePrice(20000);
      setRentalPrice(6000);
      setDepositAmount(3500);
      setDiscount(1000);
      setActive(true);
      setSelectedItems(
        products.length >= 2
          ? [
              { productId: products[0].id, quantity: 1 },
              { productId: products[1].id, quantity: 1 },
            ]
          : []
      );
    }
    setError(null);
  }, [setItem, isOpen, products]);

  const handleAddItem = () => {
    if (products.length === 0) return;
    setSelectedItems([...selectedItems, { productId: products[0].id, quantity: 1 }]);
  };

  const handleRemoveItem = (index: number) => {
    setSelectedItems(selectedItems.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: 'productId' | 'quantity', val: any) => {
    const updated = [...selectedItems];
    updated[index] = { ...updated[index], [field]: val };
    setSelectedItems(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() && !nameAr.trim()) {
      setError('اسم طقم الإكسسوارات مطلوب.');
      return;
    }
    if (selectedItems.length === 0) {
      setError('يرجى إضافة قطعة واحدة على الأقل في الطقم.');
      return;
    }
    if (salePrice < 0 || rentalPrice < 0 || depositAmount < 0) {
      setError('الأسعار ومبلغ الوديعة لا يمكن أن تكون سالبة.');
      return;
    }

    const savedSet: AccessorySet = {
      id: setItem?.id || `set_acc_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      providerId: setItem?.providerId || providerId || 'prov_egypt_1',
      businessId: setItem?.businessId || businessId || 'biz_accessories_1',
      branchId: setItem?.branchId || branchId,
      sku: sku.trim() || `BUNDLE-${Date.now().toString().slice(-4)}`,
      name: name.trim() || nameAr.trim(),
      nameAr: nameAr.trim() || name.trim(),
      description: description.trim(),
      category: 'jewelry_sets',
      mode,
      items: selectedItems.map((it) => ({
        productId: it.productId,
        quantity: Math.max(1, Number(it.quantity) || 1),
      })),
      salePrice: Number(salePrice),
      rentalPrice: Number(rentalPrice),
      depositAmount: Number(depositAmount),
      discount: Number(discount) || 0,
      active,
      createdAt: setItem?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    onSave(savedSet);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={setItem ? 'تعديل طقم إكسسوارات' : 'إنشاء طقم أو باكج إكسسوارات جديد'}
      subtitle="تجميع أطقم متناسقة (تيجان، أطقم مجوهرات، طرحات) بأسعار وعروض خاصة"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label="اسم الطقم بالعربية *"
            required
            value={nameAr}
            onChange={(e) => setNameAr(e.target.value)}
            placeholder="مثال: طقم العروس الملكي المتكامل"
          />
          <Input
            label="الاسم بالإنجليزية"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Royal Bridal Ensemble"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label="رمز الباقة (SKU) *"
            required
            value={sku}
            onChange={(e) => setSku(e.target.value)}
          />
          <Select
            label="نمط الطقم *"
            value={mode}
            onChange={(e) => setMode(e.target.value as AccessoryMode)}
            options={[
              { value: 'both', label: 'متاح للبيع والتأجير معاً' },
              { value: 'rental', label: 'تأجير فقط (Rental)' },
              { value: 'sale', label: 'بيع فقط (Sale)' },
            ]}
          />
        </div>

        {/* Included Items Section */}
        <div className="space-y-2 border border-[#E2E8F0] p-3 rounded-xl bg-[#F8FAFC]">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-[#1E293B]">القطع المكونة للطقم:</span>
            <Button type="button" variant="outline" size="sm" onClick={handleAddItem}>
              <Plus className="w-3.5 h-3.5 ml-1" /> إضافة قطعة للطقم
            </Button>
          </div>

          <div className="space-y-2">
            {selectedItems.map((it, idx) => (
              <div key={idx} className="flex items-center gap-2 bg-white p-2 rounded-lg border border-[#E2E8F0]">
                <div className="flex-1">
                  <Select
                    label=""
                    value={it.productId}
                    onChange={(e) => handleItemChange(idx, 'productId', e.target.value)}
                    options={products.map((p) => ({
                      value: p.id,
                      label: `${p.nameAr || p.name} (${p.category})`,
                    }))}
                  />
                </div>
                <div className="w-24">
                  <Input
                    label=""
                    type="number"
                    min="1"
                    value={it.quantity}
                    onChange={(e) => handleItemChange(idx, 'quantity', Number(e.target.value))}
                    placeholder="العدد"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveItem(idx)}
                  className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-[#F8FAFC] p-3 rounded-xl border border-[#E2E8F0]">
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
                label="مبلغ الوديعة (ج.م) *"
                type="number"
                min="0"
                required
                value={depositAmount}
                onChange={(e) => setDepositAmount(Number(e.target.value))}
              />
            </>
          )}
          <Input
            label="الخصم الترويجي (ج.م)"
            type="number"
            min="0"
            value={discount}
            onChange={(e) => setDiscount(Number(e.target.value))}
          />
        </div>

        <Textarea
          label="الوصف والمميزات"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="تفاصيل التنسيق الملكي والعلبة التذكارية الفاخرة..."
        />

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary">
            {setItem ? 'حفظ التعديلات' : 'إنشاء الطقم'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
