import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { Barber, BarberService, BarberAddon, BarberTravelZone } from '../types';
import { barberStorage } from '../services/barberStorage';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { Customer } from '../../../types';
import { AlertCircle, CheckCircle2, Scissors, Sparkles, MapPin, Users, DollarSign } from 'lucide-react';

interface BarberBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialDate?: string;
  initialBarberId?: string;
}

export const BarberBookingModal: React.FC<BarberBookingModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialDate,
  initialBarberId,
}) => {
  const { currentBusiness, currentBranchId, currentProvider, currentUser, currency, isTaxEnabled, taxRate } = useAuth();
  const businessId = currentBusiness?.id || 'biz_barber_1';

  const customers = storage.getCustomers();
  const branches = storage.getBranches(businessId);
  const weddings = storage.getWeddings();

  const [customerId, setCustomerId] = useState('');
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');
  const [isCreatingNewCustomer, setIsCreatingNewCustomer] = useState(false);

  const [branchId, setBranchId] = useState('');
  const [barberId, setBarberId] = useState('');
  const [assistantBarberId, setAssistantBarberId] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [startTime, setStartTime] = useState('14:00');
  const [endTime, setEndTime] = useState('16:00');
  const [locationType, setLocationType] = useState<'shop' | 'home_visit' | 'venue'>('shop');
  const [locationAddress, setLocationAddress] = useState('');
  const [travelZoneId, setTravelZoneId] = useState('');
  const [companionCount, setCompanionCount] = useState('0');
  const [companionServiceType, setCompanionServiceType] = useState('حلاقة وتصفيف رفقاء العريس');
  const [companionPricePerPerson, setCompanionPricePerPerson] = useState('350');
  const [isWalkIn, setIsWalkIn] = useState(false);
  const [readyByTime, setReadyByTime] = useState('18:00');
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [discountAmount, setDiscountAmount] = useState('0');
  const [depositPercentage, setDepositPercentage] = useState<number | undefined>(undefined);
  const [notes, setNotes] = useState('');
  const [weddingId, setWeddingId] = useState('');
  const [createInvoice, setCreateInvoice] = useState(true);
  const [recordPayment, setRecordPayment] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState('electronic_wallet');

  const [barbersList, setBarbersList] = useState<Barber[]>([]);
  const [servicesList, setServicesList] = useState<BarberService[]>([]);
  const [addonsList, setAddonsList] = useState<BarberAddon[]>([]);
  const [travelZonesList, setTravelZonesList] = useState<BarberTravelZone[]>([]);

  const [availabilityStatus, setAvailabilityStatus] = useState<{
    checked: boolean;
    available: boolean;
    reason?: string;
  }>({ checked: false, available: true });

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      const activeBranch = currentBranchId !== 'all' ? currentBranchId : (branches[0]?.id || 'br_barber_tagamoa');
      setBranchId(activeBranch);

      const bList = barberStorage.getBarbers(businessId, activeBranch);
      setBarbersList(bList);
      const sList = barberStorage.getServices(businessId);
      setServicesList(sList);
      const aList = barberStorage.getAddons(businessId);
      setAddonsList(aList);
      const tzList = barberStorage.getTravelZones(businessId);
      setTravelZonesList(tzList);

      const today = new Date().toISOString().split('T')[0];
      setEventDate(initialDate || today);

      if (initialBarberId && bList.some((b) => b.id === initialBarberId)) {
        setBarberId(initialBarberId);
      } else if (bList.length > 0) {
        setBarberId(bList[0].id);
      }

      if (sList.length > 0) {
        setServiceId(sList[0].id);
        const dur = sList[0].durationMinutes || 60;
        const [h, m] = '14:00'.split(':').map(Number);
        const endTotal = h * 60 + m + dur;
        const endH = String(Math.floor(endTotal / 60)).padStart(2, '0');
        const endM = String(endTotal % 60).padStart(2, '0');
        setEndTime(`${endH}:${endM}`);
      }

      if (customers.length > 0) {
        setCustomerId(customers[0].id);
      }

      setSelectedAddonIds([]);
      setDiscountAmount('0');
      setCompanionCount('0');
      setError(null);
    }
  }, [isOpen, businessId, currentBranchId, initialDate, initialBarberId]);

  // Adjust end time when service changes
  const handleServiceChange = (sId: string) => {
    setServiceId(sId);
    const selectedSrv = servicesList.find((s) => s.id === sId);
    if (selectedSrv && startTime) {
      const dur = selectedSrv.durationMinutes || 60;
      const [h, m] = startTime.split(':').map(Number);
      const endTotal = h * 60 + m + dur;
      const endH = String(Math.floor(endTotal / 60)).padStart(2, '0');
      const endM = String(endTotal % 60).padStart(2, '0');
      setEndTime(`${endH}:${endM}`);
    }
  };

  // Live availability check
  useEffect(() => {
    if (barberId && eventDate && startTime && endTime) {
      const selectedSrv = servicesList.find((s) => s.id === serviceId);
      const res = barberStorage.checkBarberAvailability(
        barberId,
        eventDate,
        startTime,
        endTime,
        selectedSrv?.bufferMinutesBefore || 15,
        selectedSrv?.bufferMinutesAfter || 15,
        undefined,
        businessId
      );
      setAvailabilityStatus({
        checked: true,
        available: res.isAvailable,
        reason: res.conflictReason,
      });
    } else {
      setAvailabilityStatus({ checked: false, available: true });
    }
  }, [barberId, eventDate, startTime, endTime, serviceId, businessId]);

  // Live Pricing Calculation
  const selectedService = servicesList.find((s) => s.id === serviceId);
  const basePrice = selectedService ? selectedService.price : 500;
  const numCompanions = Number(companionCount) || 0;
  const companionTotal = numCompanions * (Number(companionPricePerPerson) || 0);
  const selectedZone = travelZonesList.find((z) => z.id === travelZoneId);
  const travelFee = locationType !== 'shop' && selectedZone ? selectedZone.fee : 0;
  const addonsPrice = addonsList
    .filter((a) => selectedAddonIds.includes(a.id))
    .reduce((sum, a) => sum + a.price, 0);

  const pricing = barberStorage.calcBarberPricing({
    basePrice,
    companionTotal,
    travelFee,
    addonsPrice,
    discountAmount: Number(discountAmount) || 0,
    taxRate: taxRate || 0,
    isTaxEnabled: !!isTaxEnabled,
    depositPercentage: depositPercentage,
  });

  const toggleAddon = (addonId: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(addonId) ? prev.filter((id) => id !== addonId) : [...prev, addonId]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      let finalCustomerId = customerId;
      if (isCreatingNewCustomer) {
        if (!newCustomerName.trim() || !newCustomerPhone.trim()) {
          setError('يرجى إدخال اسم العميل الجديد ورقم الهاتف.');
          return;
        }
        const createdCustomer: Customer = {
          id: `cust_${Date.now()}`,
          providerId: currentProvider?.id || 'prov_egypt_1',
          name: newCustomerName.trim(),
          phone: newCustomerPhone.trim(),
          email: '',
          city: 'القاهرة',
          weddingDate: eventDate,
          groomName: newCustomerName.trim(),
          totalBookings: 1,
          totalSpent: 0,
          notes: 'عميل تم تسجيله عبر حجز موعد صالون الحلاقة',
          createdAt: new Date().toISOString(),
        };
        storage.saveCustomer(createdCustomer);
        finalCustomerId = createdCustomer.id;
      }

      if (!finalCustomerId) {
        setError('يرجى اختيار العميل أو إضافة عميل جديد.');
        return;
      }

      if (!barberId) {
        setError('يرجى اختيار الحلاق المخصص للموعد.');
        return;
      }

      if (!availabilityStatus.available) {
        setError(`لا يمكن إتمام الحجز: ${availabilityStatus.reason}`);
        return;
      }

      const companionServices = numCompanions > 0
        ? [
            {
              name: companionServiceType,
              count: numCompanions,
              pricePerPerson: Number(companionPricePerPerson) || 0,
              total: companionTotal,
            },
          ]
        : undefined;

      barberStorage.createBarberBooking(
        {
          customerId: finalCustomerId,
          businessId,
          branchId: branchId || branches[0]?.id || 'br_barber_tagamoa',
          barberId,
          assistantBarberIds: assistantBarberId ? [assistantBarberId] : undefined,
          serviceId,
          eventDate,
          startTime,
          endTime,
          locationType,
          locationAddress: locationAddress.trim(),
          travelZoneId: locationType !== 'shop' ? travelZoneId : undefined,
          companionCount: numCompanions,
          companionServices,
          isWalkIn,
          readyByTime,
          selectedAddonIds,
          discountAmount: Number(discountAmount) || 0,
          depositPercentage,
          notes: notes.trim(),
          weddingId: weddingId || undefined,
          createInvoice,
          recordPayment,
          paymentMethod,
        },
        currentUser?.id
      );

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'حدث خطأ أثناء حفظ موعد الحلاقة.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isWalkIn ? 'تسجيل حجز عميل فوري (Walk-in Barber)' : 'حجز موعد صالون وتجهيز عريس جديد'}
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-right max-h-[80vh] overflow-y-auto px-1" dir="rtl">
        {error && (
          <div className="p-3 text-sm bg-rose-50 text-rose-700 border border-rose-200 rounded-lg flex items-center gap-2">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Walk-in switch */}
        <div className="flex items-center justify-between p-3 bg-purple-50/60 rounded-xl border border-purple-100">
          <div className="flex items-center gap-2">
            <Scissors className="w-5 h-5 text-[#582F8E]" />
            <span className="text-sm font-bold text-slate-800">نوع الحجز:</span>
            <span className="text-xs text-slate-600">
              {isWalkIn ? 'عميل حضر بالصالون مباشرة (Walk-in)' : 'موعد مسبق / باقة زفاف مجدولة'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsWalkIn(!isWalkIn)}
            className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors ${
              isWalkIn
                ? 'bg-[#582F8E] text-white'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {isWalkIn ? '✓ عميل فوري Walk-in' : 'تحويل لـ Walk-in فوري'}
          </button>
        </div>

        {/* Customer Selection */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#582F8E]" />
              بيانات العميل (العريس / الزبون)
            </h4>
            <button
              type="button"
              onClick={() => setIsCreatingNewCustomer(!isCreatingNewCustomer)}
              className="text-xs text-[#582F8E] font-semibold hover:underline"
            >
              {isCreatingNewCustomer ? 'اختر من العملاء المسجلين' : '+ إضافة عميل جديد'}
            </button>
          </div>

          {isCreatingNewCustomer ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Input
                label="اسم العميل *"
                value={newCustomerName}
                onChange={(e) => setNewCustomerName(e.target.value)}
                placeholder="مثال: يوسف شريف"
                required
              />
              <Input
                label="رقم الهاتف والتواصل *"
                value={newCustomerPhone}
                onChange={(e) => setNewCustomerPhone(e.target.value)}
                placeholder="+20 100 ..."
                required
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Select
                label="اختر العميل *"
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                options={customers.map((c) => ({
                  value: c.id,
                  label: `${c.name} (${c.phone})`,
                }))}
              />

              <Select
                label="ربط بمناسبة زفاف (Core Wedding)"
                value={weddingId}
                onChange={(e) => setWeddingId(e.target.value)}
                options={[
                  { value: '', label: 'بدون ربط بمناسبة زفاف محددة' },
                  ...weddings.map((w) => ({
                    value: w.id,
                    label: `زفاف ${w.groomName || ''} و ${w.brideName || ''} (${w.weddingDate})`,
                  })),
                ]}
              />
            </div>
          )}
        </div>

        {/* Barber & Service Selection */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
          <h4 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
            <Scissors className="w-4 h-4 text-[#582F8E]" />
            الحلاق المخصص والخدمة
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Select
              label="الفرع *"
              value={branchId}
              onChange={(e) => {
                setBranchId(e.target.value);
                const filtered = barberStorage.getBarbers(businessId, e.target.value);
                setBarbersList(filtered);
                if (filtered.length > 0) setBarberId(filtered[0].id);
              }}
              options={branches.map((b) => ({ value: b.id, label: b.name }))}
            />

            <Select
              label="الحلاق الرئيسي *"
              value={barberId}
              onChange={(e) => setBarberId(e.target.value)}
              options={barbersList.map((b) => ({
                value: b.id,
                label: `${b.name} (${b.roleTitle === 'master_barber' ? 'Master' : 'Senior'})`,
              }))}
            />

            <Select
              label="مساعد التجهيز والغسيل (اختياري)"
              value={assistantBarberId}
              onChange={(e) => setAssistantBarberId(e.target.value)}
              options={[
                { value: '', label: 'بدون مساعد إضافي' },
                ...barbersList
                  .filter((b) => b.id !== barberId)
                  .map((b) => ({ value: b.id, label: b.name })),
              ]}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Select
              label="الخدمة أو باقة العريس *"
              value={serviceId}
              onChange={(e) => handleServiceChange(e.target.value)}
              options={servicesList.map((s) => ({
                value: s.id,
                label: `${s.name} (${s.durationMinutes} دقيقة) - ${s.price} ${currency}`,
              }))}
            />

            <Select
              label="مكان الجلسة *"
              value={locationType}
              onChange={(e) => setLocationType(e.target.value as any)}
              options={[
                { value: 'shop', label: 'داخل الصالون (كرسي الحلاقة)' },
                { value: 'home_visit', label: 'زيارة منزلية أو فندق العريس' },
                { value: 'venue', label: 'في قاعة حفل الزفاف' },
              ]}
            />
          </div>

          {locationType !== 'shop' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-purple-50/40 p-3 rounded-lg border border-purple-100">
              <Select
                label="منطقة الانتقال ورسوم المشوار *"
                value={travelZoneId}
                onChange={(e) => setTravelZoneId(e.target.value)}
                options={[
                  { value: '', label: 'اختر المنطقة...' },
                  ...travelZonesList.map((z) => ({
                    value: z.id,
                    label: `${z.zoneName} (+${z.fee} ${currency})`,
                  })),
                ]}
              />
              <Input
                label="العنوان التفصيلي للفندق أو المنزل"
                value={locationAddress}
                onChange={(e) => setLocationAddress(e.target.value)}
                placeholder="الفندق، رقم الجناح، البرج..."
              />
            </div>
          )}
        </div>

        {/* Date, Time & Availability Status */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
          <h4 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#582F8E]" />
            التاريخ والوقت والتحقق من التوفر
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Input
              label="تاريخ الموعد *"
              type="date"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              required
            />
            <Input
              label="وقت البدء *"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
            />
            <Input
              label="وقت الانتهاء *"
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              required
            />
          </div>

          {/* Availability Feedback Banner */}
          {availabilityStatus.checked && (
            <div
              className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                availabilityStatus.available
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border-rose-200'
              }`}
            >
              {availabilityStatus.available ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>الحلاق والكرسي متاحان بالكامل في هذا الوقت مع الفترات العازلة للتعقيم!</span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                  <span>{availabilityStatus.reason}</span>
                </>
              )}
            </div>
          )}
        </div>

        {/* Companions (رفقاء العريس) */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#582F8E]" />
              خدمات رفقاء العريس (Best Man / والد العريس)
            </h4>
            <span className="text-xs text-slate-500">حلاقة وتصفيف جماعي</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Input
              label="عدد المرافقين"
              type="number"
              min="0"
              max="20"
              value={companionCount}
              onChange={(e) => setCompanionCount(e.target.value)}
            />
            <Input
              label="نوع الخدمة للمرافقين"
              value={companionServiceType}
              onChange={(e) => setCompanionServiceType(e.target.value)}
            />
            <Input
              label={`سعر الفرد (${currency})`}
              type="number"
              min="0"
              value={companionPricePerPerson}
              onChange={(e) => setCompanionPricePerPerson(e.target.value)}
            />
          </div>
        </div>

        {/* Addons Selection */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
          <h4 className="text-sm font-bold text-slate-800">ماسكات وخدمات عناية إضافية للعريس</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {addonsList.map((addon) => {
              const isSelected = selectedAddonIds.includes(addon.id);
              return (
                <div
                  key={addon.id}
                  onClick={() => toggleAddon(addon.id)}
                  className={`p-2.5 rounded-lg border text-xs cursor-pointer flex items-center justify-between transition-colors ${
                    isSelected
                      ? 'bg-purple-50/80 border-[#582F8E] text-[#582F8E] font-bold'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      readOnly
                      className="w-3.5 h-3.5 text-[#582F8E] rounded focus:ring-[#582F8E]"
                    />
                    <span>{addon.name}</span>
                  </div>
                  <span>+{addon.price} {currency}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Financial Summary & Core Invoice / Payment */}
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
          <h4 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
            <DollarSign className="w-4 h-4 text-[#582F8E]" />
            الملخص المالي والفواتير
          </h4>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div className="bg-white p-2.5 rounded-lg border border-slate-200">
              <span className="text-slate-500">سعر الخدمة:</span>
              <p className="font-bold text-slate-800 text-sm">{pricing.basePrice} {currency}</p>
            </div>
            {companionTotal > 0 && (
              <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                <span className="text-slate-500">المرافقين:</span>
                <p className="font-bold text-slate-800 text-sm">+{companionTotal} {currency}</p>
              </div>
            )}
            {travelFee > 0 && (
              <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                <span className="text-slate-500">رسوم الانتقال:</span>
                <p className="font-bold text-slate-800 text-sm">+{travelFee} {currency}</p>
              </div>
            )}
            {addonsPrice > 0 && (
              <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                <span className="text-slate-500">الإضافات:</span>
                <p className="font-bold text-slate-800 text-sm">+{addonsPrice} {currency}</p>
              </div>
            )}
            <div className="bg-white p-2.5 rounded-lg border border-slate-200">
              <span className="text-slate-500">الضريبة ({isTaxEnabled ? `${taxRate}%` : 'معفاة'}):</span>
              <p className="font-bold text-slate-800 text-sm">{pricing.taxAmount} {currency}</p>
            </div>
            <div className="bg-purple-100/60 p-2.5 rounded-lg border border-purple-200 col-span-2">
              <span className="text-[#582F8E] font-bold">الإجمالي النهائي المطلوب:</span>
              <p className="font-extrabold text-[#582F8E] text-base">{pricing.totalAmount} {currency}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
            <Input
              label={`خصم معتمد (${currency})`}
              type="number"
              min="0"
              value={discountAmount}
              onChange={(e) => setDiscountAmount(e.target.value)}
              placeholder="0"
            />

            <div className="flex items-center gap-4 pt-6">
              <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={createInvoice}
                  onChange={(e) => setCreateInvoice(e.target.checked)}
                  className="w-4 h-4 text-[#582F8E] rounded focus:ring-[#582F8E]"
                />
                <span>إصدار فاتورة رسمية</span>
              </label>

              <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={recordPayment}
                  onChange={(e) => setRecordPayment(e.target.checked)}
                  className="w-4 h-4 text-[#582F8E] rounded focus:ring-[#582F8E]"
                />
                <span>تسجيل سداد العربون ({pricing.depositAmount} {currency})</span>
              </label>
            </div>
          </div>
        </div>

        <Textarea
          label="ملاحظات وتفضيلات خاصة للعريس"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          placeholder="ستايل حلاقة مفضل، حساسية بشرة معينة، متطلبات خاصة..."
        />

        <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={!availabilityStatus.available}
          >
            تأكيد وحفظ الموعد
          </Button>
        </div>
      </form>
    </Modal>
  );
};
