import React, { useState, useMemo, useEffect } from 'react';
import { Sparkles, Calendar, Clock, MapPin, Users, AlertCircle, CheckCircle, ShieldCheck } from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { makeupStorage } from '../services/makeupStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { Customer } from '../../../types';

interface MakeupBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const MakeupBookingModal: React.FC<MakeupBookingModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { currentBusiness, currentBranchId, currentUser, currentProvider } = useAuth();

  const artists = makeupStorage.getArtists(currentBusiness?.id);
  const assistants = artists.filter((a) => a.roleTitle === 'assistant' || a.roleTitle === 'artist');
  const services = makeupStorage.getServices(currentBusiness?.id);
  const addons = makeupStorage.getAddons(currentBusiness?.id);
  const travelZones = makeupStorage.getTravelZones(currentBusiness?.id);
  const branches = storage.getBranches(currentBusiness?.id);
  const customers = storage.getCustomers(currentProvider?.id);

  // Form State
  const [customerId, setCustomerId] = useState('');
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [branchId, setBranchId] = useState('');
  const [artistId, setArtistId] = useState('');
  const [selectedAssistantId, setSelectedAssistantId] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [startTime, setStartTime] = useState('11:00');
  const [endTime, setEndTime] = useState('15:00');
  const [locationType, setLocationType] = useState<'studio' | 'home' | 'venue'>('studio');
  const [locationAddress, setLocationAddress] = useState('');
  const [travelZoneId, setTravelZoneId] = useState('');
  const [companionCount, setCompanionCount] = useState('0');
  const [companionServiceType, setCompanionServiceType] = useState('none');
  const [trialSessionDate, setTrialSessionDate] = useState('');
  const [readyByTime, setReadyByTime] = useState('15:30');
  const [skinTypeNotes, setSkinTypeNotes] = useState('');
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [discountAmount, setDiscountAmount] = useState('0');
  const [createInvoice, setCreateInvoice] = useState(true);
  const [recordPayment, setRecordPayment] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState('electronic_wallet');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Reset or initialize on open
  useEffect(() => {
    if (isOpen) {
      setCustomerId(customers[0]?.id || '');
      setNewCustName('');
      setNewCustPhone('');
      setBranchId(currentBranchId !== 'all' ? currentBranchId : (branches[0]?.id || ''));
      setArtistId(artists[0]?.id || '');
      setSelectedAssistantId('');
      setServiceId(services[0]?.id || '');
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 14);
      setEventDate(tomorrow.toISOString().split('T')[0]);
      setStartTime('11:00');
      setEndTime('15:00');
      setLocationType('studio');
      setLocationAddress('');
      setTravelZoneId('');
      setCompanionCount('0');
      setCompanionServiceType('none');
      setTrialSessionDate('');
      setReadyByTime('15:30');
      setSkinTypeNotes('');
      setSelectedAddonIds([]);
      setDiscountAmount('0');
      setCreateInvoice(true);
      setRecordPayment(true);
      setPaymentMethod('electronic_wallet');
      setNotes('');
      setError(null);
    }
  }, [isOpen, customers, branches, artists, services, currentBranchId]);

  // When service changes, adapt default end time according to duration
  useEffect(() => {
    if (serviceId && startTime) {
      const s = services.find((srv) => srv.id === serviceId);
      if (s) {
        const [h, m] = startTime.split(':').map(Number);
        const endTotalMins = h * 60 + m + (s.durationMinutes || 240);
        const endH = String(Math.floor(endTotalMins / 60) % 24).padStart(2, '0');
        const endM = String(endTotalMins % 60).padStart(2, '0');
        setEndTime(`${endH}:${endM}`);
      }
    }
  }, [serviceId, startTime, services]);

  // Live Availability Check
  const availabilityStatus = useMemo(() => {
    if (!artistId || !eventDate || !startTime || !endTime) {
      return { checked: false, isAvailable: true };
    }
    const currentService = services.find((s) => s.id === serviceId);
    const beforeBuf = currentService?.bufferMinutesBefore || 30;
    const afterBuf = currentService?.bufferMinutesAfter || 30;

    const res = makeupStorage.checkArtistAvailability(
      artistId,
      eventDate,
      startTime,
      endTime,
      beforeBuf,
      afterBuf,
      undefined,
      currentBusiness?.id
    );

    return { checked: true, ...res };
  }, [artistId, eventDate, startTime, endTime, serviceId, services, currentBusiness?.id]);

  // Live Pricing Breakdown
  const pricing = useMemo(() => {
    const selectedService = services.find((s) => s.id === serviceId);
    const basePrice = selectedService ? selectedService.price : 0;

    let travelFee = 0;
    if (locationType !== 'studio' && travelZoneId) {
      const zone = travelZones.find((z) => z.id === travelZoneId);
      if (zone) travelFee = zone.fee;
    }

    let companionTotal = 0;
    const cCount = parseInt(companionCount) || 0;
    if (cCount > 0 && companionServiceType === 'soiree') {
      companionTotal = cCount * 3000;
    }

    let addonsPrice = 0;
    if (selectedAddonIds.length > 0) {
      addonsPrice = addons
        .filter((a) => selectedAddonIds.includes(a.id))
        .reduce((sum, a) => sum + a.price, 0);
    }

    const provider = currentBusiness?.providerId ? storage.getProviderById(currentBusiness.providerId) : undefined;
    const isTaxEnabled = provider ? provider.isTaxEnabled : false;
    const taxRate = provider ? provider.taxRate : 0;

    const srv = services.find((s) => s.id === serviceId);
    const depositPct = srv && srv.price > 0 && srv.depositRequired
      ? Math.round((srv.depositRequired / srv.price) * 100)
      : undefined;

    return makeupStorage.calcMakeupPricing({
      basePrice,
      companionTotal,
      travelFee,
      addonsPrice,
      discountAmount: parseFloat(discountAmount) || 0,
      taxRate,
      isTaxEnabled,
      depositPercentage: depositPct,
    });
  }, [services, serviceId, locationType, travelZoneId, travelZones, companionCount, companionServiceType, selectedAddonIds, addons, discountAmount, currentBusiness?.providerId]);

  const handleToggleAddon = (addonId: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(addonId) ? prev.filter((id) => id !== addonId) : [...prev, addonId]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      let finalCustId = customerId;

      const resolvedBusinessId = currentBusiness?.id || '';
      const resolvedProviderId = currentBusiness?.providerId || '';
      const resolvedBranchId = branchId || branches[0]?.id || '';

      if (!resolvedBusinessId || !resolvedProviderId) {
        setError('تعذر تحديد سياق النشاط أو المزود.');
        return;
      }

      // Handle new customer
      if (customerId === 'new') {
        if (!newCustName.trim() || !newCustPhone.trim()) {
          setError('يرجى إدخال اسم العروس ورقم الهاتف.');
          return;
        }
        finalCustId = `cust_${Date.now()}`;
        const newCust: Customer = {
          id: finalCustId,
          providerId: resolvedProviderId,
          name: newCustName.trim(),
          phone: newCustPhone.trim(),
          city: 'القاهرة',
          totalBookings: 1,
          totalSpent: pricing.totalAmount,
          brideName: newCustName.trim(),
          weddingDate: eventDate,
          createdAt: new Date().toISOString(),
        };
        storage.saveCustomer(newCust);
      }

      if (!finalCustId) {
        setError('يرجى اختيار العروس أو تسجيل عميل جديد.');
        return;
      }

      if (!availabilityStatus.isAvailable) {
        setError(availabilityStatus.conflictReason || 'يوجد تعارض في الموعد مع حجز آخر.');
        return;
      }

      const companionItems = [];
      const cCount = parseInt(companionCount) || 0;
      if (cCount > 0 && companionServiceType === 'soiree') {
        companionItems.push({
          name: 'ميكب سواريه للمرافقات',
          count: cCount,
          pricePerPerson: 3000,
          total: cCount * 3000,
        });
      }

      makeupStorage.createMakeupBooking(
        {
          customerId: finalCustId,
          businessId: resolvedBusinessId,
          branchId: resolvedBranchId,
          artistId,
          assistantIds: selectedAssistantId ? [selectedAssistantId] : undefined,
          serviceId,
          eventDate,
          startTime,
          endTime,
          locationType,
          locationAddress: locationType !== 'studio' ? locationAddress : undefined,
          travelZoneId: locationType !== 'studio' ? travelZoneId : undefined,
          companionCount: cCount,
          companionServices: companionItems,
          trialSessionDate: trialSessionDate || undefined,
          readyByTime,
          skinTypeNotes,
          selectedAddonIds,
          discountAmount: parseFloat(discountAmount) || 0,
          notes,
          createInvoice,
          recordPayment,
          paymentMethod,
        },
        currentUser?.id
      );

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'حدث خطأ أثناء إتمام الحجز');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="حجز جلسة تجميل زفاف جديدة (New Bridal Makeup Booking)"
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Customer Section */}
        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
          <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-[#582F8E]" />
            <span>بيانات العروس والعميل</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Select
              label="اختيار العروس من المسجلين *"
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              options={[
                ...customers.map((c) => ({
                  value: c.id,
                  label: `${c.name} (${c.phone}) ${c.brideName ? `- العروس: ${c.brideName}` : ''}`,
                })),
                { value: 'new', label: '+ إضافة عروس جديدة الآن' },
              ]}
            />

            <Select
              label="فرع الخدمة *"
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              options={branches.map((b) => ({ value: b.id, label: b.name }))}
            />
          </div>

          {customerId === 'new' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 border-t border-slate-200">
              <Input
                label="اسم العروس الكامل *"
                value={newCustName}
                onChange={(e) => setNewCustName(e.target.value)}
                placeholder="مثال: ياسمين أحمد الشافعي"
                required
              />
              <Input
                label="رقم الهاتف والتواصل *"
                value={newCustPhone}
                onChange={(e) => setNewCustPhone(e.target.value)}
                placeholder="+20 100 000 0000"
                required
              />
            </div>
          )}
        </div>

        {/* Package & Artist Selection */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Select
            label="باقة الميكب المختارة *"
            value={serviceId}
            onChange={(e) => setServiceId(e.target.value)}
            options={services.map((s) => ({
              value: s.id,
              label: `${s.name} (${s.price.toLocaleString()} ج.م)`,
            }))}
          />

          <Select
            label="خبيرة التجميل الرئيسية *"
            value={artistId}
            onChange={(e) => setArtistId(e.target.value)}
            options={artists.map((a) => ({
              value: a.id,
              label: `${a.name} (${a.roleTitle})`,
            }))}
          />

          <Select
            label="المساعدة المخصصة (اختياري)"
            value={selectedAssistantId}
            onChange={(e) => setSelectedAssistantId(e.target.value)}
            options={[
              { value: '', label: 'بدون مساعدة مخصصة' },
              ...assistants.map((a) => ({ value: a.id, label: `${a.name} (${a.roleTitle})` })),
            ]}
          />
        </div>

        {/* Date, Time & Availability Status */}
        <div className="p-3 bg-purple-50/50 rounded-2xl border border-purple-100 space-y-3">
          <div className="text-xs font-bold text-[#582F8E] flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              <span>موعد الجلسة ومحرك التوفر (Availability Engine)</span>
            </span>

            {availabilityStatus.checked && (
              <span
                className={`text-[11px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                  availabilityStatus.isAvailable
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                {availabilityStatus.isAvailable ? (
                  <>
                    <CheckCircle className="w-3 h-3" /> الموعد متاح بدون أي تعارض
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-3 h-3" /> تعارض في الموعد!
                  </>
                )}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <Input
              label="تاريخ يوم الزفاف / الجلسة *"
              type="date"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              required
            />

            <Input
              label="وقت بدء الجلسة *"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
            />

            <Input
              label="وقت انتهاء الجلسة *"
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              required
            />

            <Input
              label="ميعاد جهوزية العروس للزفة"
              type="time"
              value={readyByTime}
              onChange={(e) => setReadyByTime(e.target.value)}
            />
          </div>

          {!availabilityStatus.isAvailable && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs">
              ⚠️ {availabilityStatus.conflictReason}
            </div>
          )}
        </div>

        {/* Location & Travel */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Select
            label="مكان تقديم الخدمة *"
            value={locationType}
            onChange={(e) => setLocationType(e.target.value as any)}
            options={[
              { value: 'studio', label: 'داخل استوديو / صالون التجميل' },
              { value: 'home', label: 'خدمة منزلية / فندقية خارجية' },
              { value: 'venue', label: 'في جناح العروس بالقاعة مباشرة' },
            ]}
          />

          {locationType !== 'studio' && (
            <>
              <Select
                label="منطقة الانتقال (رسوم الخدمة الخارجية)"
                value={travelZoneId}
                onChange={(e) => setTravelZoneId(e.target.value)}
                options={[
                  { value: '', label: 'بدون رسوم انتقال' },
                  ...travelZones.map((z) => ({
                    value: z.id,
                    label: `${z.zoneName} (+${z.fee} ج.م)`,
                  })),
                ]}
              />

              <Input
                label="عنوان المنزل / الفندق / القاعة"
                value={locationAddress}
                onChange={(e) => setLocationAddress(e.target.value)}
                placeholder="اسم الفندق ورقم الغرفة أو العنوان بالتفصيل"
              />
            </>
          )}
        </div>

        {/* Companions & Trial Session */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Input
            label="عدد المرافقات (أخوات / والدة العروس)"
            type="number"
            min="0"
            value={companionCount}
            onChange={(e) => setCompanionCount(e.target.value)}
          />

          <Select
            label="خدمة المرافقات"
            value={companionServiceType}
            onChange={(e) => setCompanionServiceType(e.target.value)}
            options={[
              { value: 'none', label: 'بدون خدمة للمرافقات' },
              { value: 'soiree', label: 'ميكب سواريه كامل (3,000 ج.م للفرد)' },
            ]}
          />

          <Input
            label="تاريخ جلسة البروفة المسبقة (Trial Session)"
            type="date"
            value={trialSessionDate}
            onChange={(e) => setTrialSessionDate(e.target.value)}
            helperText="اختياري قبل أسبوعين من الزفاف"
          />
        </div>

        {/* Addons Checklist */}
        {addons.length > 0 && (
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">الخدمات التكميلية والإضافات:</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {addons.map((adn) => {
                const selected = selectedAddonIds.includes(adn.id);
                return (
                  <button
                    type="button"
                    key={adn.id}
                    onClick={() => handleToggleAddon(adn.id)}
                    className={`p-2.5 text-right rounded-xl border text-xs transition-all flex items-center justify-between ${
                      selected
                        ? 'border-[#582F8E] bg-purple-50/50 text-[#582F8E] font-bold'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{adn.name}</span>
                    <span className="font-semibold text-slate-900">+{adn.price} ج.م</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Financial Summary */}
        <div className="p-3 bg-slate-900 text-white rounded-2xl space-y-2 text-xs">
          <div className="font-bold text-purple-300 flex items-center justify-between">
            <span>ملخص الحساب المالي المعتمد</span>
            <span>{currentProvider?.currency || 'ج.م'}</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] pt-1">
            <div>
              <span className="text-slate-400 block">السعر الأساسي:</span>
              <span className="font-bold">{pricing.basePrice.toLocaleString()}</span>
            </div>
            {pricing.companionTotal > 0 && (
              <div>
                <span className="text-slate-400 block">ميكب المرافقات:</span>
                <span className="font-bold text-emerald-400">+{pricing.companionTotal.toLocaleString()}</span>
              </div>
            )}
            {pricing.travelFee > 0 && (
              <div>
                <span className="text-slate-400 block">رسوم الانتقال:</span>
                <span className="font-bold text-amber-400">+{pricing.travelFee.toLocaleString()}</span>
              </div>
            )}
            {pricing.addonsPrice > 0 && (
              <div>
                <span className="text-slate-400 block">الإضافات:</span>
                <span className="font-bold text-purple-400">+{pricing.addonsPrice.toLocaleString()}</span>
              </div>
            )}
          </div>

          <div className="border-t border-slate-800 pt-2 flex items-center justify-between font-bold text-sm">
            <span>الإجمالي الكلي:</span>
            <span className="text-emerald-400">{pricing.totalAmount.toLocaleString()} ج.م</span>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-300 pt-1">
            <span>العربون المطلوب تأكيده الآن: {pricing.depositAmount.toLocaleString()} ج.م</span>
            <span>المتبقي يوم الزفاف: {pricing.remainingAmount.toLocaleString()} ج.م</span>
          </div>
        </div>

        {/* Invoice and Payment Toggles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <label className="text-xs font-medium text-slate-700 cursor-pointer flex items-center gap-2">
            <input
              type="checkbox"
              checked={createInvoice}
              onChange={(e) => setCreateInvoice(e.target.checked)}
              className="w-4 h-4 rounded text-[#582F8E] focus:ring-[#582F8E]"
            />
            إصدار فاتورة ضريبية رسمية (Core Invoice)
          </label>

          <label className="text-xs font-medium text-slate-700 cursor-pointer flex items-center gap-2">
            <input
              type="checkbox"
              checked={recordPayment}
              onChange={(e) => setRecordPayment(e.target.checked)}
              className="w-4 h-4 rounded text-[#582F8E] focus:ring-[#582F8E]"
            />
            تسجيل سند قبض فوري للعربون (Instant Deposit Payment)
          </label>
        </div>

        <Textarea
          label="ملاحظات العروس ونوع البشرة والتعليمات الخاصة"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          placeholder="نوع البشرة، الحساسية من مستحضرات معينة، الستايل المفضل..."
        />

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <Button type="button" variant="ghost" onClick={onClose}>
            إلغاء
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={!availabilityStatus.isAvailable}
          >
            تأكيد الحجز والعقد
          </Button>
        </div>
      </form>
    </Modal>
  );
};
