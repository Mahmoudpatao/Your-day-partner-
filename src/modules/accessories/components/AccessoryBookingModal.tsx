import React, { useState, useEffect, useMemo } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { Plus, Trash2, Calendar, Clock, DollarSign, Gem, ShieldCheck } from 'lucide-react';
import { storage } from '../../../services/storage';
import { accessoryStorage } from '../services/accessoryStorage';
import { AccessoryProduct, AccessorySet, AccessoryService } from '../types';
import { Customer, Wedding } from '../../../types';

interface AccessoryBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (bookingId: string) => void;
  businessId: string;
  branchId?: string;
}

export const AccessoryBookingModal: React.FC<AccessoryBookingModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  businessId,
  branchId,
}) => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [weddings, setWeddings] = useState<Wedding[]>([]);
  const [products, setProducts] = useState<AccessoryProduct[]>([]);
  const [sets, setSets] = useState<AccessorySet[]>([]);
  const [services, setServices] = useState<AccessoryService[]>([]);

  // Form State
  const [customerId, setCustomerId] = useState('');
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');
  const [isCreatingNewCustomer, setIsCreatingNewCustomer] = useState(false);

  const [weddingId, setWeddingId] = useState('');
  const [orderType, setOrderType] = useState<'sale' | 'rental' | 'hybrid' | 'custom_order'>('rental');
  const [eventDate, setEventDate] = useState('');
  const [startTime, setStartTime] = useState('11:00');
  const [endTime, setEndTime] = useState('13:00');
  const [rentalStartDate, setRentalStartDate] = useState('');
  const [rentalEndDate, setRentalEndDate] = useState('');

  // Selected Items
  const [selectedItems, setSelectedItems] = useState<
    { productId: string; quantity: number; mode: 'sale' | 'rental'; customPrice?: number }[]
  >([]);
  const [selectedSetIds, setSelectedSetIds] = useState<string[]>([]);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);

  // Logistics & Fees
  const [deliveryRequired, setDeliveryRequired] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryFee, setDeliveryFee] = useState<number>(350);
  const [customizationFee, setCustomizationFee] = useState<number>(0);
  const [customDesignNotes, setCustomDesignNotes] = useState('');

  // Financials
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [depositPercentage, setDepositPercentage] = useState<number>(30);
  const [createInvoice, setCreateInvoice] = useState(true);
  const [recordPayment, setRecordPayment] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState('electronic_wallet');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Load initial data
  useEffect(() => {
    if (isOpen) {
      const allCust = storage.getCustomers();
      setCustomers(allCust);
      if (allCust.length > 0) setCustomerId(allCust[0].id);

      const allWed = storage.getWeddings();
      setWeddings(allWed);

      const allProds = accessoryStorage.getProducts(businessId, branchId);
      setProducts(allProds);

      const allSets = accessoryStorage.getSets(businessId, branchId);
      setSets(allSets);

      const allServices = accessoryStorage.getServices(businessId, branchId);
      setServices(allServices);

      const today = new Date();
      const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      setEventDate(nextWeek);
      setRentalStartDate(nextWeek);
      setRentalEndDate(nextWeek);

      // Pre-select first product if available
      if (allProds.length > 0) {
        setSelectedItems([
          {
            productId: allProds[0].id,
            quantity: 1,
            mode: allProds[0].mode === 'sale' ? 'sale' : 'rental',
          },
        ]);
      } else {
        setSelectedItems([]);
      }

      setError(null);
    }
  }, [isOpen, businessId, branchId]);

  // Handle Items changes
  const handleAddItem = () => {
    if (products.length === 0) return;
    setSelectedItems([
      ...selectedItems,
      {
        productId: products[0].id,
        quantity: 1,
        mode: products[0].mode === 'sale' ? 'sale' : 'rental',
      },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    setSelectedItems(selectedItems.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: string, value: any) => {
    const updated = [...selectedItems];
    updated[index] = { ...updated[index], [field]: value };
    setSelectedItems(updated);
  };

  // Compute live preview pricing
  const livePricing = useMemo(() => {
    let saleTotal = 0;
    let rentalTotal = 0;
    let accumulatedDeposit = 0;

    for (const it of selectedItems) {
      const p = products.find((prod) => prod.id === it.productId);
      if (p) {
        const isRental = it.mode === 'rental';
        const price = it.customPrice !== undefined ? it.customPrice : (isRental ? p.rentalPrice : p.salePrice);
        const itemTot = price * it.quantity;
        if (isRental) {
          rentalTotal += itemTot;
          accumulatedDeposit += (p.depositAmount || 0) * it.quantity;
        } else {
          saleTotal += itemTot;
        }
      }
    }

    for (const sId of selectedSetIds) {
      const s = sets.find((set) => set.id === sId);
      if (s) {
        const isRental = s.mode === 'rental' || s.mode === 'both';
        const price = isRental ? s.rentalPrice : s.salePrice;
        if (isRental) {
          rentalTotal += price;
          accumulatedDeposit += s.depositAmount || 0;
        } else {
          saleTotal += price;
        }
      }
    }

    let servicesTotal = 0;
    for (const srvId of selectedServiceIds) {
      const srv = services.find((s) => s.id === srvId);
      if (srv) servicesTotal += srv.price;
    }

    const deliv = deliveryRequired ? (Number(deliveryFee) || 0) : 0;
    const customFee = Number(customizationFee) || 0;

    const biz = storage.getBusinessById(businessId);
    const provider = biz ? storage.getProviderById(biz.providerId) : storage.getProviders()[0];
    const isTaxEnabled = provider ? provider.isTaxEnabled : false;
    const taxRate = provider ? provider.taxRate : 0;

    return accessoryStorage.calcAccessoryPricing({
      saleTotal,
      rentalTotal,
      servicesTotal,
      deliveryFee: deliv,
      customizationFee: customFee,
      discountAmount: Number(discountAmount) || 0,
      taxRate,
      isTaxEnabled,
      depositPercentage: Number(depositPercentage) || 0,
      explicitDepositAmount: accumulatedDeposit > 0 ? accumulatedDeposit : undefined,
    });
  }, [
    selectedItems,
    selectedSetIds,
    selectedServiceIds,
    deliveryRequired,
    deliveryFee,
    customizationFee,
    discountAmount,
    depositPercentage,
    products,
    sets,
    services,
    businessId,
  ]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    let finalCustomerId = customerId;

    if (isCreatingNewCustomer) {
      if (!newCustomerName.trim() || !newCustomerPhone.trim()) {
        setError('يرجى إدخال اسم وهاتف العميل الجديد.');
        return;
      }
      const newCust: Customer = {
        id: `cust_acc_${Date.now()}`,
        providerId: 'prov_egypt_1',
        name: newCustomerName.trim(),
        phone: newCustomerPhone.trim(),
        email: `${newCustomerPhone.trim()}@client.eg`,
        city: 'القاهرة',
        totalBookings: 0,
        totalSpent: 0,
        createdAt: new Date().toISOString(),
      };
      storage.saveCustomer(newCust);
      finalCustomerId = newCust.id;
    }

    if (!finalCustomerId) {
      setError('يرجى تحديد العميل صاحب الحجز.');
      return;
    }

    if (selectedItems.length === 0 && selectedSetIds.length === 0 && selectedServiceIds.length === 0) {
      setError('يرجى اختيار قطعة إكسسوارات أو طقم أو خدمة واحدة على الأقل لإتمام الحجز.');
      return;
    }

    try {
      const result = accessoryStorage.createAccessoryBooking(
        {
          customerId: finalCustomerId,
          businessId,
          branchId,
          weddingId: weddingId || undefined,
          orderType,
          selectedItems,
          selectedSetIds,
          selectedServiceIds,
          eventDate,
          startTime,
          endTime,
          rentalStartDate,
          rentalEndDate,
          deliveryRequired,
          deliveryAddress,
          deliveryFee: Number(deliveryFee) || 0,
          customizationFee: Number(customizationFee) || 0,
          customDesignNotes,
          discountAmount: Number(discountAmount) || 0,
          depositPercentage: Number(depositPercentage) || 0,
          explicitDepositAmount: livePricing.depositAmount,
          createInvoice,
          recordPayment,
          paymentMethod,
          notes,
        },
        'usr_owner_1'
      );

      onSuccess(result.booking.id);
      onClose();
    } catch (err: any) {
      setError(err.message || 'حدث خطأ أثناء حفظ حجز الإكسسوارات.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="حجز وتأجير إكسسوارات الزفاف"
      subtitle="حجز التيجان، الأطقم الماسية، الطرحات، وإكسسوارات العريس مع سندات القبض والفواتير الضريبية"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
            {error}
          </div>
        )}

        {/* Customer Selection */}
        <div className="bg-[#F8FAFC] p-3 rounded-xl border border-[#E2E8F0] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-[#1E293B]">بيانات العميل (العروس أو العريس):</span>
            <button
              type="button"
              onClick={() => setIsCreatingNewCustomer(!isCreatingNewCustomer)}
              className="text-xs text-[#582F8E] font-bold hover:underline"
            >
              {isCreatingNewCustomer ? 'اختيار عميل مسجل' : '+ إضافة عميل جديد'}
            </button>
          </div>

          {!isCreatingNewCustomer ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Select
                label="العميل *"
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                options={customers.map((c) => ({ value: c.id, label: `${c.name} (${c.phone})` }))}
              />
              <Select
                label="ربط بملف حفل زفاف (اختياري)"
                value={weddingId}
                onChange={(e) => setWeddingId(e.target.value)}
                options={[
                  { value: '', label: '-- بدون ربط بحفل --' },
                  ...weddings.map((w) => ({ value: w.id, label: `${w.brideName} & ${w.groomName} (${w.weddingDate})` })),
                ]}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Input
                label="اسم العميل *"
                required
                value={newCustomerName}
                onChange={(e) => setNewCustomerName(e.target.value)}
                placeholder="مثال: ياسمين أحمد"
              />
              <Input
                label="رقم الهاتف *"
                required
                value={newCustomerPhone}
                onChange={(e) => setNewCustomerPhone(e.target.value)}
                placeholder="010XXXXXXXX"
              />
            </div>
          )}
        </div>

        {/* Schedule & Event Date */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <Input
            label="تاريخ المناسبة / الزفاف *"
            type="date"
            required
            value={eventDate}
            onChange={(e) => {
              setEventDate(e.target.value);
              setRentalStartDate(e.target.value);
              setRentalEndDate(e.target.value);
            }}
          />
          <Input
            label="وقت الاستلام / الحجز *"
            type="time"
            required
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
          />
          <Input
            label="وقت الانتهاء / التسليم *"
            type="time"
            required
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
          />
          <Select
            label="نوع الطلب *"
            value={orderType}
            onChange={(e) => setOrderType(e.target.value as any)}
            options={[
              { value: 'rental', label: 'إيجار مناسبة (Rental)' },
              { value: 'sale', label: 'شراء واقتناء (Sale)' },
              { value: 'hybrid', label: 'مختلط (بيع وإيجار)' },
              { value: 'custom_order', label: 'تفصيل خاص (Custom Order)' },
            ]}
          />
        </div>

        {/* Selected Accessory Items */}
        <div className="border border-[#E2E8F0] p-3 rounded-xl bg-white space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-[#1E293B] flex items-center gap-1.5">
              <Gem className="w-4 h-4 text-[#582F8E]" /> القطع والإكسسوارات المختارة:
            </span>
            <Button type="button" variant="outline" size="sm" onClick={handleAddItem}>
              <Plus className="w-3.5 h-3.5 ml-1" /> إضافة قطعة
            </Button>
          </div>

          <div className="space-y-2">
            {selectedItems.map((item, idx) => {
              const prod = products.find((p) => p.id === item.productId);
              return (
                <div key={idx} className="flex items-center gap-2 bg-[#F8FAFC] p-2 rounded-lg border border-[#E2E8F0]">
                  <div className="flex-1">
                    <Select
                      label=""
                      value={item.productId}
                      onChange={(e) => handleItemChange(idx, 'productId', e.target.value)}
                      options={products.map((p) => ({
                        value: p.id,
                        label: `${p.nameAr || p.name} (${p.category}) - ${item.mode === 'rental' ? `إيجار: ${p.rentalPrice} ج.م` : `بيع: ${p.salePrice} ج.م`}`,
                      }))}
                    />
                  </div>
                  <div className="w-28">
                    <Select
                      label=""
                      value={item.mode}
                      onChange={(e) => handleItemChange(idx, 'mode', e.target.value)}
                      options={[
                        { value: 'rental', label: 'إيجار' },
                        { value: 'sale', label: 'بيع' },
                      ]}
                    />
                  </div>
                  <div className="w-20">
                    <Input
                      label=""
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={(e) => handleItemChange(idx, 'quantity', Number(e.target.value))}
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
              );
            })}
          </div>
        </div>

        {/* Accessory Sets & Bundles */}
        {sets.length > 0 && (
          <div className="border border-[#E2E8F0] p-3 rounded-xl bg-white space-y-2">
            <span className="text-xs font-bold text-[#64748B] block">إضافة أطقم وباكجات متكاملة:</span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {sets.map((s) => {
                const isSelected = selectedSetIds.includes(s.id);
                return (
                  <label
                    key={s.id}
                    className={`flex items-center justify-between p-2 rounded-lg border text-xs cursor-pointer transition ${
                      isSelected
                        ? 'border-[#582F8E] bg-[#F3EAFA] text-[#582F8E] font-bold'
                        : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedSetIds([...selectedSetIds, s.id]);
                          else setSelectedSetIds(selectedSetIds.filter((id) => id !== s.id));
                        }}
                        className="rounded text-[#582F8E]"
                      />
                      <span>{s.nameAr || s.name}</span>
                    </div>
                    <span className="font-semibold">{s.rentalPrice > 0 ? `${s.rentalPrice} ج.م` : `${s.salePrice} ج.م`}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {/* Services & Logistics */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-2 p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]">
            <span className="text-xs font-bold text-[#64748B] block">الخدمات الإضافية المرافقة:</span>
            {services.map((srv) => {
              const isSelected = selectedServiceIds.includes(srv.id);
              return (
                <label key={srv.id} className="flex items-center justify-between text-xs cursor-pointer">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={(e) => {
                        if (e.target.checked) setSelectedServiceIds([...selectedServiceIds, srv.id]);
                        else setSelectedServiceIds(selectedServiceIds.filter((id) => id !== srv.id));
                      }}
                      className="rounded text-[#582F8E]"
                    />
                    <span>{srv.name}</span>
                  </div>
                  <span className="font-bold text-[#582F8E]">+{srv.price} ج.م</span>
                </label>
              );
            })}
          </div>

          <div className="space-y-2 p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#64748B]">التوصيل المأمن والاسترجاع:</span>
              <input
                type="checkbox"
                checked={deliveryRequired}
                onChange={(e) => setDeliveryRequired(e.target.checked)}
                className="rounded text-[#582F8E]"
              />
            </div>
            {deliveryRequired && (
              <div className="space-y-2 pt-1">
                <Input
                  label="عنوان التوصيل (الفندق / القاعة)"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="مثال: فندق ماريوت الزمالك - جناح العروس"
                />
                <Input
                  label="رسوم التوصيل والاسترجاع (ج.م)"
                  type="number"
                  min="0"
                  value={deliveryFee}
                  onChange={(e) => setDeliveryFee(Number(e.target.value))}
                />
              </div>
            )}
          </div>
        </div>

        {/* Financial Breakdown & Summary */}
        <div className="bg-[#582F8E]/5 border border-[#582F8E]/20 p-4 rounded-xl space-y-2">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>إجمالي المبيعات والإيجار والخدمات:</span>
            <span className="font-bold text-[#1E293B]">
              {livePricing.subtotalBeforeDiscount.toLocaleString()} ج.م
            </span>
          </div>
          {livePricing.discount > 0 && (
            <div className="flex items-center justify-between text-xs text-emerald-600 font-semibold">
              <span>الخصم المطبق:</span>
              <span>- {livePricing.discount.toLocaleString()} ج.م</span>
            </div>
          )}
          {livePricing.taxAmount > 0 && (
            <div className="flex items-center justify-between text-xs text-[#64748B]">
              <span>ضريبة القيمة المضافة:</span>
              <span>+ {livePricing.taxAmount.toLocaleString()} ج.م</span>
            </div>
          )}
          <div className="flex items-center justify-between text-sm font-bold text-[#582F8E] pt-2 border-t border-[#582F8E]/20">
            <span>الإجمالي الكلي النهائي:</span>
            <span>{livePricing.totalAmount.toLocaleString()} ج.م</span>
          </div>
          <div className="flex items-center justify-between text-xs font-bold text-amber-700 bg-amber-50 p-2 rounded-lg">
            <span>مبلغ التأمين / الوديعة المطلوب للعقد:</span>
            <span>{livePricing.depositAmount.toLocaleString()} ج.م</span>
          </div>
        </div>

        {/* Invoice & Deposit Payment Toggles */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
          <label className="flex items-center gap-2 p-3 bg-white rounded-xl border border-[#E2E8F0] cursor-pointer text-xs font-semibold">
            <input
              type="checkbox"
              checked={createInvoice}
              onChange={(e) => setCreateInvoice(e.target.checked)}
              className="rounded text-[#582F8E]"
            />
            <span>إصدار فاتورة ضريبية معتمدة تلقائياً</span>
          </label>
          <label className="flex items-center gap-2 p-3 bg-white rounded-xl border border-[#E2E8F0] cursor-pointer text-xs font-semibold">
            <input
              type="checkbox"
              checked={recordPayment}
              onChange={(e) => setRecordPayment(e.target.checked)}
              className="rounded text-[#582F8E]"
            />
            <span>تسجيل سند قبض العربون والوديعة فوراً</span>
          </label>
        </div>

        <Textarea
          label="ملاحظات الحجز والشروط الخاصة"
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="شروط خاصة، مواعيد بروفة الفستان، طريقة التغليف..."
        />

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary">
            تأكيد الحجز وحفظ العقد
          </Button>
        </div>
      </form>
    </Modal>
  );
};
