import React, { useState } from 'react';
import { FileText, Calculator, Plus, Trash2, CheckCircle2 } from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { Input, Textarea, Select } from '../../../components/common/FormInputs';
import { HallQuotation, HallQuotationItem } from '../types/v2';
import { hallStorage } from '../services/hallStorage';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';

interface QuotationModalProps {
  isOpen: boolean;
  onClose: () => void;
  quotation?: HallQuotation | null;
  onSave: (q: HallQuotation) => void;
}

export const QuotationModal: React.FC<QuotationModalProps> = ({
  isOpen,
  onClose,
  quotation,
  onSave,
}) => {
  const { currentBusiness, currentBranchId, currentProvider, currency } = useAuth();
  const halls = hallStorage.getHalls(currentBusiness?.id, currentBranchId);
  const customers = storage.getCustomers(currentProvider?.id);
  const packages = hallStorage.getPackages(currentBusiness?.id);
  const menus = hallStorage.getMenus(currentBusiness?.id);

  const [customerName, setCustomerName] = useState(quotation?.customerName || '');
  const [customerPhone, setCustomerPhone] = useState(quotation?.customerPhone || '');
  const [selectedHallId, setSelectedHallId] = useState(quotation?.hallId || halls[0]?.id || '');
  const [eventDate, setEventDate] = useState(quotation?.eventDate || '2026-11-20');
  const [guestCount, setGuestCount] = useState(quotation?.guestCount?.toString() || '300');
  const [validUntil, setValidUntil] = useState(quotation?.validUntil || '2026-10-30');
  const [discount, setDiscount] = useState(quotation?.discount?.toString() || '5000');
  const [notes, setNotes] = useState(quotation?.notes || '');

  // Dynamic items list
  const [items, setItems] = useState<HallQuotationItem[]>(
    quotation?.items || [
      {
        id: 'item_1',
        name: 'إيجار القاعة وتجهيزات الصوت والمسرح',
        type: 'hall_rental',
        unitPrice: 40000,
        quantity: 1,
        total: 40000,
      },
      {
        id: 'item_2',
        name: 'بوفيه عشاء زفاف ملكي فاخر',
        type: 'menu',
        unitPrice: 300,
        quantity: 300,
        total: 90000,
      },
    ]
  );

  const [newItemName, setNewItemName] = useState('');
  const [newItemPrice, setNewItemPrice] = useState('2000');
  const [newItemQty, setNewItemQty] = useState('1');

  const addItem = () => {
    if (!newItemName) return;
    const price = parseFloat(newItemPrice) || 0;
    const qty = parseInt(newItemQty) || 1;
    const item: HallQuotationItem = {
      id: 'qi_' + Date.now(),
      name: newItemName,
      type: 'custom',
      unitPrice: price,
      quantity: qty,
      total: price * qty,
    };
    setItems([...items, item]);
    setNewItemName('');
  };

  const removeItem = (id: string) => {
    setItems(items.filter((i) => i.id !== id));
  };

  // Math totals
  const subtotal = items.reduce((sum, item) => sum + item.total, 0);
  const discountVal = parseFloat(discount) || 0;
  const totalAmount = Math.max(0, subtotal - discountVal);
  const depositRequired = Math.round(totalAmount * 0.25); // 25% default deposit

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName || !customerPhone || !selectedHallId) return;

    const updatedQuotation: HallQuotation = {
      id: quotation?.id || 'quot_' + Date.now(),
      quotationNumber: quotation?.quotationNumber || `QUOT-BARON-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      businessId: currentBusiness?.id || 'biz_halls_baron',
      branchId: currentBranchId || 'branch_halls_cairo',
      customerName,
      customerPhone,
      hallId: selectedHallId,
      eventDate,
      guestCount: parseInt(guestCount) || 250,
      items,
      subtotal,
      discount: discountVal,
      taxAmount: 0,
      totalAmount,
      depositRequired,
      validUntil,
      status: quotation?.status || 'sent',
      notes: notes || undefined,
      createdAt: quotation?.createdAt || new Date().toISOString(),
    };

    onSave(updatedQuotation);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={quotation ? 'تعديل عرض الأسعار' : 'إنشاء عرض أسعار جديد للمناسبة'}
      maxWidth="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Customer & Event Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label="اسم العميل / العريس *"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            required
            placeholder="مثال: أحمد محمود النجار"
          />
          <Input
            label="رقم الهاتف للتواصل *"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            required
            placeholder="010XXXXXXXX"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Select
            label="القاعة المختارة *"
            value={selectedHallId}
            onChange={(e) => setSelectedHallId(e.target.value)}
            options={halls.map((h) => ({ value: h.id, label: h.name }))}
          />
          <Input
            label="تاريخ المناسبة *"
            type="date"
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            required
          />
          <Input
            label="عدد الضيوف المتوقع"
            type="number"
            value={guestCount}
            onChange={(e) => setGuestCount(e.target.value)}
            min="50"
            max="1500"
          />
        </div>

        {/* Quotation Line Items Builder */}
        <div className="border border-slate-200 rounded-[12px] p-3 space-y-3 bg-slate-50/50">
          <h4 className="text-xs font-bold text-slate-800 flex items-center justify-between">
            <span>بنود وتجهيزات عرض السعر</span>
            <span className="font-mono text-[#582F8E]">{items.length} بنود</span>
          </h4>

          <div className="space-y-2">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 p-2 bg-white rounded-lg border border-slate-200 text-xs"
              >
                <div className="flex-1 font-medium text-slate-900">{item.name}</div>
                <div className="font-mono text-slate-600">
                  {item.quantity} × {item.unitPrice.toLocaleString()} {currency}
                </div>
                <div className="font-mono font-bold text-purple-950 w-24 text-left">
                  {item.total.toLocaleString()} {currency}
                </div>
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  className="text-rose-500 hover:text-rose-700 p-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Quick Add Custom Item */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2 pt-2 border-t border-slate-200/80">
            <input
              type="text"
              placeholder="اسم البند (مثل: كوشة، تورتة، إضاءة)..."
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              className="md:col-span-2 px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
            />
            <input
              type="number"
              placeholder="السعر الفردي"
              value={newItemPrice}
              onChange={(e) => setNewItemPrice(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white font-mono"
            />
            <Button variant="outline" type="button" onClick={addItem} icon={<Plus className="w-3.5 h-3.5" />}>
              إضافة بند
            </Button>
          </div>
        </div>

        {/* Pricing Summary */}
        <div className="bg-purple-50/50 p-4 rounded-[12px] border border-purple-100 space-y-2 text-xs">
          <div className="flex justify-between text-slate-600">
            <span>المجموع قبل الخصم:</span>
            <span className="font-mono font-semibold">{subtotal.toLocaleString()} {currency}</span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-600">قيمة الخصم التجاري:</span>
            <div className="w-32">
              <input
                type="number"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                className="w-full px-2 py-1 text-xs rounded border border-purple-200 bg-white font-mono text-left"
              />
            </div>
          </div>

          <div className="flex justify-between text-sm font-bold text-[#582F8E] pt-2 border-t border-purple-200">
            <span>الإجمالي النهائي للطلب:</span>
            <span className="font-mono">{totalAmount.toLocaleString()} {currency}</span>
          </div>

          <div className="flex justify-between text-slate-500 text-[11px]">
            <span>العربون المطلوب للتأكيد (25%):</span>
            <span className="font-mono font-bold text-slate-800">{depositRequired.toLocaleString()} {currency}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label="صلاحية عرض السعر حتى تاريخ"
            type="date"
            value={validUntil}
            onChange={(e) => setValidUntil(e.target.value)}
          />
          <Textarea
            label="ملاحظات وشروط إضافية"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder="عروض تشمل تورتة مجانية أو ترقية جناح..."
          />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <Button variant="outline" type="button" onClick={onClose}>
            إلغاء
          </Button>
          <Button variant="primary" type="submit">
            {quotation ? 'حفظ التعديلات' : 'إصدار عرض الأسعار'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
