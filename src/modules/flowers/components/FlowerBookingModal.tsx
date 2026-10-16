import React, { useState, useEffect, useMemo } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { flowerStorage } from '../services/flowerStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { Customer, Wedding } from '../../../types';
import { Calendar, User, Truck, Sparkles, Receipt, AlertCircle } from 'lucide-react';

interface FlowerBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialDate?: string;
}

export const FlowerBookingModal: React.FC<FlowerBookingModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialDate,
}) => {
  const { currentBusiness, currentProvider, currentUser, currency, taxRate, isTaxEnabled } = useAuth();
  const businessId = currentBusiness?.id || 'biz_flowers_1';
  const providerId = currentProvider?.id || currentBusiness?.providerId || 'prov_egypt_1';

  const branches = storage.getBranches(businessId);
  const customers = storage.getCustomers(providerId);
  const packages = flowerStorage.getPackages(businessId).filter((p) => p.active);
  const arrangements = flowerStorage.getArrangements(businessId).filter((a) => a.active);
  const services = flowerStorage.getServices(businessId).filter((s) => s.active);
  const deliveryZones = flowerStorage.getDeliveryZones(businessId).filter((z) => z.active);
  const employees = storage.getEmployees(businessId);

  // Tab State
  const [activeTab, setActiveTab] = useState<'customer' | 'items' | 'logistics' | 'schedule' | 'financials'>('customer');

  // Customer & Wedding
  const [isNewCustomer, setIsNewCustomer] = useState(false);
  const [customerId, setCustomerId] = useState('');
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');
  const [groomName, setGroomName] = useState('');
  const [brideName, setBrideName] = useState('');
  const [selectedBranchId, setSelectedBranchId] = useState(branches[0]?.id || '');

  // Order Type & Package
  const [orderType, setOrderType] = useState<'wedding_package' | 'bridal_bouquet' | 'venue_decor' | 'car_decor' | 'custom_order'>('wedding_package');
  const [selectedPackageId, setSelectedPackageId] = useState('');
  const [selectedArrangements, setSelectedArrangements] = useState<{ [id: string]: number }>({});
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);

  // Custom Floral Preferences
  const [colorPaletteStr, setColorPaletteStr] = useState('أبيض، بيبي روز، وردي، لمسات خضراء');
  const [themeStyle, setThemeStyle] = useState('كلاسيك راقي ملكي');
  const [specialRequests, setSpecialRequests] = useState('');

  // Logistics
  const [deliveryRequired, setDeliveryRequired] = useState(true);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryZoneId, setDeliveryZoneId] = useState(deliveryZones[0]?.id || '');
  const [setupRequired, setSetupRequired] = useState(true);
  const [setupStartTime, setSetupStartTime] = useState('14:00');
  const [setupEndTime, setSetupEndTime] = useState('17:00');
  const [setupFeeInput, setSetupFeeInput] = useState('1500');
  const [dismantlingRequired, setDismantlingRequired] = useState(false);

  // Schedule & Assignment
  const todayStr = new Date().toISOString().split('T')[0];
  const [eventDate, setEventDate] = useState(initialDate || todayStr);
  const [startTime, setStartTime] = useState('16:00');
  const [endTime, setEndTime] = useState('22:00');
  const [assignedFloristId, setAssignedFloristId] = useState('');
  const [assignedDeliveryId, setAssignedDeliveryId] = useState('');

  // Financials & Payment
  const [discountAmount, setDiscountAmount] = useState('0');
  const [depositPct, setDepositPct] = useState('30');
  const [createInvoice, setCreateInvoice] = useState(true);
  const [recordPayment, setRecordPayment] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState('electronic_wallet');

  const [error, setError] = useState<string | null>(null);

  // Set default customer
  useEffect(() => {
    if (customers.length > 0 && !customerId) {
      setCustomerId(customers[0].id);
      const c = customers[0];
      setGroomName(c.groomName || c.name);
      setBrideName(c.brideName || 'العروس');
    }
  }, [customers, customerId]);

  // Handle existing customer selection
  const handleCustomerSelect = (id: string) => {
    setCustomerId(id);
    const c = customers.find((cust) => cust.id === id);
    if (c) {
      setGroomName(c.groomName || c.name);
      setBrideName(c.brideName || 'العروس');
    }
  };

  // Toggle arrangement item
  const updateArrangementQty = (arrId: string, delta: number) => {
    setSelectedArrangements((prev) => {
      const current = prev[arrId] || 0;
      const next = Math.max(0, current + delta);
      const copy = { ...prev };
      if (next === 0) {
        delete copy[arrId];
      } else {
        copy[arrId] = next;
      }
      return copy;
    });
  };

  const toggleService = (srvId: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(srvId) ? prev.filter((id) => id !== srvId) : [...prev, srvId]
    );
  };

  // Dynamic Live Pricing Calculation
  const pricingResult = useMemo(() => {
    const pkg = packages.find((p) => p.id === selectedPackageId);
    const basePrice = pkg ? pkg.price : 0;

    let arrangementsTotal = 0;
    Object.entries(selectedArrangements).forEach(([arrId, qty]) => {
      const arr = arrangements.find((a) => a.id === arrId);
      if (arr) {
        arrangementsTotal += arr.price * qty;
      }
    });

    let servicesTotal = 0;
    selectedServiceIds.forEach((sId) => {
      const srv = services.find((s) => s.id === sId);
      if (srv) {
        servicesTotal += srv.price;
      }
    });

    let deliveryFee = 0;
    if (deliveryRequired && deliveryZoneId) {
      const zone = deliveryZones.find((z) => z.id === deliveryZoneId);
      if (zone) deliveryFee = zone.fee;
    }

    const setupFee = setupRequired ? (parseFloat(setupFeeInput) || 0) : 0;
    const discount = parseFloat(discountAmount) || 0;
    const depPct = parseFloat(depositPct) || 30;

    return flowerStorage.calcFlowerPricing({
      basePrice,
      arrangementsTotal,
      servicesTotal,
      deliveryFee,
      setupFee,
      discountAmount: discount,
      taxRate: taxRate || 0.14,
      isTaxEnabled: !!isTaxEnabled,
      depositPercentage: depPct,
    });
  }, [
    selectedPackageId,
    selectedArrangements,
    selectedServiceIds,
    deliveryRequired,
    deliveryZoneId,
    setupRequired,
    setupFeeInput,
    discountAmount,
    depositPct,
    packages,
    arrangements,
    services,
    deliveryZones,
    taxRate,
    isTaxEnabled,
  ]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    let finalCustomerId = customerId;

    if (isNewCustomer) {
      if (!newCustomerName.trim() || !newCustomerPhone.trim()) {
        setError('يرجى إدخال اسم العميل ورقم الهاتف');
        setActiveTab('customer');
        return;
      }

      const newId = `cust_${Date.now()}`;
      const newCust: Customer = {
        id: newId,
        providerId,
        name: newCustomerName.trim(),
        phone: newCustomerPhone.trim(),
        city: 'القاهرة',
        groomName: groomName.trim() || newCustomerName.trim(),
        brideName: brideName.trim() || 'العروس',
        weddingDate: eventDate,
        totalBookings: 0,
        totalSpent: 0,
        createdAt: new Date().toISOString(),
      };
      storage.saveCustomer(newCust);
      finalCustomerId = newId;

      // Save wedding if specified
      if (groomName || brideName) {
        const wedId = `wed_${Date.now()}`;
        const newWed: Wedding = {
          id: wedId,
          providerId,
          customerId: newId,
          groomName: groomName.trim() || newCustomerName.trim(),
          brideName: brideName.trim() || 'العروس',
          weddingDate: eventDate,
          city: 'القاهرة',
          status: 'upcoming',
          createdAt: new Date().toISOString(),
        };
        storage.saveWedding(newWed);
      }
    }

    if (!finalCustomerId) {
      setError('يرجى اختيار عميل أو تسجيل عميل جديد');
      setActiveTab('customer');
      return;
    }

    // Availability validation check
    const availCheck = flowerStorage.checkFlowerAvailability(
      eventDate,
      startTime,
      endTime,
      30,
      30,
      undefined,
      businessId,
      assignedFloristId || undefined
    );

    if (!availCheck.isAvailable) {
      setError(`تعارض في المواعيد: ${availCheck.conflictReason}`);
      setActiveTab('schedule');
      return;
    }

    try {
      const selectedArrangementItems = Object.entries(selectedArrangements).map(([arrId, qty]) => ({
        arrangementId: arrId,
        quantity: qty,
      }));

      const colors = colorPaletteStr
        .split(/[،,]/)
        .map((c) => c.trim())
        .filter(Boolean);

      flowerStorage.createFlowerBooking(
        {
          businessId,
          branchId: selectedBranchId || undefined,
          customerId: finalCustomerId,
          orderType,
          flowerPackageId: selectedPackageId || undefined,
          selectedArrangementItems,
          selectedServiceIds,
          eventDate,
          startTime,
          endTime,
          preparationDate: eventDate,
          deliveryDate: eventDate,
          assignedFloristEmployeeId: assignedFloristId || undefined,
          assignedDeliveryEmployeeId: assignedDeliveryId || undefined,
          deliveryRequired,
          deliveryAddress: deliveryAddress.trim() || undefined,
          deliveryZoneId: deliveryZoneId || undefined,
          setupRequired,
          setupStartTime,
          setupEndTime,
          setupFee: parseFloat(setupFeeInput) || 0,
          dismantlingRequired,
          colorPalette: colors.length > 0 ? colors : ['أبيض', 'أخضر'],
          themeStyle: themeStyle.trim() || 'كلاسيك راقي',
          discountAmount: parseFloat(discountAmount) || 0,
          depositPercentage: parseFloat(depositPct) || 30,
          createInvoice,
          recordPayment,
          paymentMethod,
          notes: specialRequests.trim() || undefined,
        },
        currentUser?.id
      );

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'حدث خطأ أثناء حفظ تعاقد الزهور');
    }
  };

  const customerOptions = customers.map((c) => ({
    value: c.id,
    label: `${c.name} (${c.phone})${c.groomName ? ` - زفاف: ${c.groomName}` : ''}`,
  }));

  const branchOptions = branches.map((b) => ({ value: b.id, label: b.name }));

  const floristOptions = [
    { value: '', label: 'بدون تحديد (طاقم الورشة العام)' },
    ...employees.map((e) => ({ value: e.id, label: `${e.name} (${e.role === 'branch_manager' ? 'مدير الفرع' : 'منسق زهور'})` })),
  ];

  const deliveryTeamOptions = [
    { value: '', label: 'بدون تحديد (مندوب التوصيل المتاح)' },
    ...employees.map((e) => ({ value: e.id, label: `${e.name} (${e.role === 'branch_manager' ? 'مسؤول النقل' : 'سائق / نقل'})` })),
  ];

  const deliveryZoneOptions = deliveryZones.map((z) => ({
    value: z.id,
    label: `${z.zoneName} (${z.fee} ${currency || 'ج.م'})`,
  }));

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="حجز وتعاقد زهور وزينة زفاف جديد"
      subtitle="ربط العميل والعروس، باقات الورد، التوصيل المبرد، التركيب الميداني والفاتورة الضريبية"
      maxWidth="3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 text-xs bg-rose-50 text-rose-700 border border-rose-200 rounded-xl flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Step Navigation Tabs */}
        <div className="flex border-b border-[#E2E8F0] overflow-x-auto gap-1 pb-1 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('customer')}
            className={`px-3 py-2 rounded-t-lg font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'customer'
                ? 'border-b-2 border-[#582F8E] text-[#582F8E] font-bold bg-[#582F8E]/5'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>1. العميل والفرع</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('items')}
            className={`px-3 py-2 rounded-t-lg font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'items'
                ? 'border-b-2 border-[#582F8E] text-[#582F8E] font-bold bg-[#582F8E]/5'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>2. الباقات والتنسيقات</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('logistics')}
            className={`px-3 py-2 rounded-t-lg font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'logistics'
                ? 'border-b-2 border-[#582F8E] text-[#582F8E] font-bold bg-[#582F8E]/5'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            <span>3. التوصيل والتركيب</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('schedule')}
            className={`px-3 py-2 rounded-t-lg font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'schedule'
                ? 'border-b-2 border-[#582F8E] text-[#582F8E] font-bold bg-[#582F8E]/5'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>4. المواعيد والمنسقين</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('financials')}
            className={`px-3 py-2 rounded-t-lg font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'financials'
                ? 'border-b-2 border-[#582F8E] text-[#582F8E] font-bold bg-[#582F8E]/5'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>5. الحسابات والعربون</span>
          </button>
        </div>

        {/* Tab 1: Customer & Branch */}
        {activeTab === 'customer' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-xs font-bold text-[#1E293B]">بيانات العميل المتعاقد</span>
              <button
                type="button"
                onClick={() => setIsNewCustomer(!isNewCustomer)}
                className="text-xs font-bold text-[#582F8E] hover:underline cursor-pointer"
              >
                {isNewCustomer ? 'اختيار من العملاء الحاليين' : '+ إضافة عريس / عميل جديد'}
              </button>
            </div>

            {isNewCustomer ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Input
                  label="اسم العميل *"
                  value={newCustomerName}
                  onChange={(e) => setNewCustomerName(e.target.value)}
                  placeholder="مثال: يوسف حسام الدين"
                  required
                />
                <Input
                  label="رقم الهاتف المحمول *"
                  value={newCustomerPhone}
                  onChange={(e) => setNewCustomerPhone(e.target.value)}
                  placeholder="+20 100 000 0000"
                  dir="ltr"
                  required
                />
              </div>
            ) : (
              <Select
                label="العميل المسجل في المنظومة *"
                value={customerId}
                onChange={(e) => handleCustomerSelect(e.target.value)}
                options={customerOptions}
              />
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Input
                label="اسم العريس"
                value={groomName}
                onChange={(e) => setGroomName(e.target.value)}
                placeholder="العريس"
              />
              <Input
                label="اسم العروس"
                value={brideName}
                onChange={(e) => setBrideName(e.target.value)}
                placeholder="العروس"
              />
              <Select
                label="فرع التنفيذ والتسليم *"
                value={selectedBranchId}
                onChange={(e) => setSelectedBranchId(e.target.value)}
                options={branchOptions}
              />
            </div>

            <div className="flex justify-end pt-2">
              <Button type="button" variant="primary" onClick={() => setActiveTab('items')}>
                المتابعة إلى الباقات والتنسيقات ←
              </Button>
            </div>
          </div>
        )}

        {/* Tab 2: Packages & Arrangements */}
        {activeTab === 'items' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Select
                label="نوع الطلب / التعاقد"
                value={orderType}
                onChange={(e) => setOrderType(e.target.value as any)}
                options={[
                  { value: 'wedding_package', label: 'باقة زفاف شاملة (Package)' },
                  { value: 'bridal_bouquet', label: 'مسكة وباقة عروس خاصة (Bridal Bouquet)' },
                  { value: 'venue_decor', label: 'ديكور زهور القاعة والكوشة (Venue Decor)' },
                  { value: 'car_decor', label: 'تزيين سيارة زفاف (Car Decor)' },
                  { value: 'custom_order', label: 'طلب مخصص وتنسيقات مفردة (Custom Order)' },
                ]}
              />

              <Select
                label="باقة الزفاف الجاهزة (اختياري)"
                value={selectedPackageId}
                onChange={(e) => setSelectedPackageId(e.target.value)}
                options={[
                  { value: '', label: 'بدون باقة (تنسيقات مخصصة حسب الاختيار)' },
                  ...packages.map((p) => ({
                    value: p.id,
                    label: `${p.name} - ${p.price} ${currency || 'ج.م'} (${p.tier})`,
                  })),
                ]}
              />
            </div>

            {/* Arrangements Counter Selection */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-bold text-[#1E293B]">
                  التنسيقات والمسكات المختارة ({Object.keys(selectedArrangements).length} أصناف)
                </h4>
                <span className="text-[11px] text-slate-500">
                  إجمالي التنسيقات: {pricingResult.arrangementsTotal} {currency || 'ج.م'}
                </span>
              </div>
              <div className="max-h-44 overflow-y-auto space-y-2">
                {arrangements.map((arr) => {
                  const qty = selectedArrangements[arr.id] || 0;
                  return (
                    <div
                      key={arr.id}
                      className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200 text-xs"
                    >
                      <div className="flex-1">
                        <span className="font-bold text-slate-800">{arr.name}</span>
                        <span className="text-[10px] text-slate-400 block">
                          السعر: {arr.price} {currency || 'ج.م'} | التحضير: {arr.preparationMinutes} دقيقة
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateArrangementQty(arr.id, -1)}
                          disabled={qty === 0}
                          className="w-6 h-6 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center justify-center disabled:opacity-40 cursor-pointer"
                        >
                          -
                        </button>
                        <span className="w-6 text-center font-bold text-sm text-[#582F8E]">{qty}</span>
                        <button
                          type="button"
                          onClick={() => updateArrangementQty(arr.id, 1)}
                          className="w-6 h-6 rounded-md bg-[#582F8E]/10 hover:bg-[#582F8E]/20 text-[#582F8E] font-bold flex items-center justify-center cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Custom Theme & Colors */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Input
                label="باليتة الألوان المعتمدة للزفاف"
                value={colorPaletteStr}
                onChange={(e) => setColorPaletteStr(e.target.value)}
                placeholder="أبيض، وردي ناعم، لمسات ذهبية وخضراء"
              />
              <Input
                label="طابع وثيم التصميم"
                value={themeStyle}
                onChange={(e) => setThemeStyle(e.target.value)}
                placeholder="ملكي كلاسيكي، بوهيمي ريفي، مودرن فخم"
              />
            </div>

            <div className="flex justify-between pt-2">
              <Button type="button" variant="outline" onClick={() => setActiveTab('customer')}>
                ← السابق
              </Button>
              <Button type="button" variant="primary" onClick={() => setActiveTab('logistics')}>
                المتابعة إلى اللوجستيات ←
              </Button>
            </div>
          </div>
        )}

        {/* Tab 3: Logistics & Services */}
        {activeTab === 'logistics' && (
          <div className="space-y-4">
            {/* Delivery Box */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={deliveryRequired}
                    onChange={(e) => setDeliveryRequired(e.target.checked)}
                    className="w-4 h-4 rounded text-[#582F8E] focus:ring-[#582F8E]"
                  />
                  <span className="text-xs font-bold text-[#1E293B]">مطلوب توصيل مبرد لموقع الحفل / القاعة</span>
                </label>
                {deliveryRequired && (
                  <span className="text-xs font-bold text-[#582F8E]">
                    رسوم التوصيل: {pricingResult.deliveryFee} {currency || 'ج.م'}
                  </span>
                )}
              </div>

              {deliveryRequired && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                  <Select
                    label="منطقة التوصيل"
                    value={deliveryZoneId}
                    onChange={(e) => setDeliveryZoneId(e.target.value)}
                    options={deliveryZoneOptions}
                  />
                  <Input
                    label="عنوان التسليم بالتفصيل (اسم القاعة / الفندق)"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="قاعة كليوباترا، فندق سميراميس إنتركونتيننتال"
                  />
                </div>
              )}
            </div>

            {/* Setup & Installation Box */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={setupRequired}
                    onChange={(e) => setSetupRequired(e.target.checked)}
                    className="w-4 h-4 rounded text-[#582F8E] focus:ring-[#582F8E]"
                  />
                  <span className="text-xs font-bold text-[#1E293B]">فريق تركيب وتنسيق ميداني في القاعة (Setup)</span>
                </label>
                {setupRequired && (
                  <span className="text-xs font-bold text-[#582F8E]">
                    رسوم التركيب: {pricingResult.setupFee} {currency || 'ج.م'}
                  </span>
                )}
              </div>

              {setupRequired && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-200">
                  <Input
                    label="بدء تجهيز القاعة"
                    type="time"
                    value={setupStartTime}
                    onChange={(e) => setSetupStartTime(e.target.value)}
                  />
                  <Input
                    label="اكتمال التجهيز والتسليم"
                    type="time"
                    value={setupEndTime}
                    onChange={(e) => setSetupEndTime(e.target.value)}
                  />
                  <Input
                    label={`رسوم التركيب الميداني (${currency || 'ج.م'})`}
                    type="number"
                    min="0"
                    value={setupFeeInput}
                    onChange={(e) => setSetupFeeInput(e.target.value)}
                  />
                </div>
              )}
            </div>

            {/* Optional Services */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <h4 className="text-xs font-bold text-[#1E293B] mb-2">
                خدمات إضافية اختيارية ({selectedServiceIds.length})
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {services.map((srv) => {
                  const isChecked = selectedServiceIds.includes(srv.id);
                  return (
                    <label
                      key={srv.id}
                      className={`flex items-center justify-between p-2 rounded-lg border cursor-pointer ${
                        isChecked
                          ? 'border-[#582F8E] bg-[#582F8E]/5 font-medium'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleService(srv.id)}
                          className="w-3.5 h-3.5 rounded text-[#582F8E] focus:ring-[#582F8E]"
                        />
                        <span>{srv.name}</span>
                      </div>
                      <span className="text-[11px] text-[#582F8E] font-bold">
                        {srv.price} {currency || 'ج.م'}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-between pt-2">
              <Button type="button" variant="outline" onClick={() => setActiveTab('items')}>
                ← السابق
              </Button>
              <Button type="button" variant="primary" onClick={() => setActiveTab('schedule')}>
                المتابعة إلى المواعيد والمنسقين ←
              </Button>
            </div>
          </div>
        )}

        {/* Tab 4: Schedule & Team */}
        {activeTab === 'schedule' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Input
                label="تاريخ الزفاف / المناسبة *"
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                required
              />
              <Input
                label="وقت بدء التواجد أو التسليم *"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
              />
              <Input
                label="وقت انتهاء الحفل أو المغادرة *"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Select
                label="منسق الزهور الرئيسي المسؤول"
                value={assignedFloristId}
                onChange={(e) => setAssignedFloristId(e.target.value)}
                options={floristOptions}
              />
              <Select
                label="مسؤول النقل والتوصيل الميداني"
                value={assignedDeliveryId}
                onChange={(e) => setAssignedDeliveryId(e.target.value)}
                options={deliveryTeamOptions}
              />
            </div>

            <Textarea
              label="ملاحظات وتوجيهات خاصة للعريس والعروس"
              value={specialRequests}
              onChange={(e) => setSpecialRequests(e.target.value)}
              placeholder="نوعية الورد المفضل، حساسية من روائح معينة، موعد تصوير الفيرست لوك (First Look)..."
              rows={2}
            />

            <div className="flex justify-between pt-2">
              <Button type="button" variant="outline" onClick={() => setActiveTab('logistics')}>
                ← السابق
              </Button>
              <Button type="button" variant="primary" onClick={() => setActiveTab('financials')}>
                المتابعة إلى الحسابات والعربون ←
              </Button>
            </div>
          </div>
        )}

        {/* Tab 5: Financials, Invoice & Payment */}
        {activeTab === 'financials' && (
          <div className="space-y-4">
            {/* Live Pricing Breakdown Card */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 text-xs">
              <div className="flex justify-between font-bold text-slate-700 pb-1 border-b border-slate-200">
                <span>البند</span>
                <span>المبلغ ({currency || 'ج.م'})</span>
              </div>
              {pricingResult.basePrice > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>سعر باقة الزفاف الأساسية:</span>
                  <span>{pricingResult.basePrice.toLocaleString()}</span>
                </div>
              )}
              {pricingResult.arrangementsTotal > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>إجمالي التنسيقات والمسكات المختارة:</span>
                  <span>{pricingResult.arrangementsTotal.toLocaleString()}</span>
                </div>
              )}
              {pricingResult.servicesTotal > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>خدمات التنسيق والديكور:</span>
                  <span>{pricingResult.servicesTotal.toLocaleString()}</span>
                </div>
              )}
              {pricingResult.deliveryFee > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>رسوم التوصيل المبرد:</span>
                  <span>{pricingResult.deliveryFee.toLocaleString()}</span>
                </div>
              )}
              {pricingResult.setupFee > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>رسوم التركيب الميداني في القاعة:</span>
                  <span>{pricingResult.setupFee.toLocaleString()}</span>
                </div>
              )}
              {pricingResult.discount > 0 && (
                <div className="flex justify-between text-emerald-600 font-medium">
                  <span>الخصم المطبق:</span>
                  <span>- {pricingResult.discount.toLocaleString()}</span>
                </div>
              )}
              {isTaxEnabled && (
                <div className="flex justify-between text-slate-500 text-[11px]">
                  <span>ضريبة القيمة المضافة ({Math.round((taxRate || 0.14) * 100)}%):</span>
                  <span>+ {pricingResult.taxAmount.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-extrabold text-[#1E293B] pt-2 border-t border-slate-200">
                <span>المبلغ الإجمالي النهائي:</span>
                <span className="text-[#582F8E]">{pricingResult.totalAmount.toLocaleString()} {currency || 'ج.م'}</span>
              </div>
              <div className="flex justify-between font-bold text-amber-700 bg-amber-50 p-2 rounded-lg">
                <span>عربون التأكيد المطلوب ({depositPct}%):</span>
                <span>{pricingResult.depositAmount.toLocaleString()} {currency || 'ج.م'}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Input
                label={`مبلغ الخصم الإضافي (${currency || 'ج.م'})`}
                type="number"
                min="0"
                value={discountAmount}
                onChange={(e) => setDiscountAmount(e.target.value)}
              />
              <Input
                label="نسبة العربون المطلوب (%)"
                type="number"
                min="10"
                max="100"
                value={depositPct}
                onChange={(e) => setDepositPct(e.target.value)}
              />
            </div>

            {/* Core Invoice & Payment Generation */}
            <div className="p-3 bg-purple-50/50 rounded-xl border border-purple-100 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={createInvoice}
                    onChange={(e) => setCreateInvoice(e.target.checked)}
                    className="w-4 h-4 rounded text-[#582F8E] focus:ring-[#582F8E]"
                  />
                  <span className="text-xs font-bold text-[#1E293B]">
                    إصدار فاتورة ضريبية رسمية في Core Invoices
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={recordPayment}
                    onChange={(e) => setRecordPayment(e.target.checked)}
                    className="w-4 h-4 rounded text-[#582F8E] focus:ring-[#582F8E]"
                  />
                  <span className="text-xs font-bold text-[#1E293B]">
                    تسجيل سند قبض العربون فوراً في Core Payments
                  </span>
                </label>
              </div>

              {recordPayment && (
                <div className="pt-2 border-t border-purple-100">
                  <Select
                    label="طريقة سداد العربون"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    options={[
                      { value: 'electronic_wallet', label: 'إنستاباي / محفظة إلكترونية (InstaPay / Wallet)' },
                      { value: 'cash', label: 'نقداً في البوتيك (Cash)' },
                      { value: 'bank_transfer', label: 'تحويل بنكي مباشر (Bank Transfer)' },
                      { value: 'pos_card', label: 'بطاقة دفع إلكترونية / POS' },
                    ]}
                  />
                </div>
              )}
            </div>

            <div className="flex justify-between pt-2">
              <Button type="button" variant="outline" onClick={() => setActiveTab('schedule')}>
                ← السابق
              </Button>
              <Button type="submit" variant="primary">
                تأكيد وحفظ تعاقد الزهور
              </Button>
            </div>
          </div>
        )}
      </form>
    </Modal>
  );
};
