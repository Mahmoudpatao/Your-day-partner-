import React, { useState, useEffect } from 'react';
import {
  CalendarDays,
  Building2,
  Users,
  Package,
  Utensils,
  Cake,
  Sparkles,
  Music,
  Disc,
  DollarSign,
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { Hall, WeddingPackage, WeddingMenu, WeddingCake, WeddingDecoration, WeddingEntertainment } from '../types';
import { hallStorage } from '../services/hallStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { Input, Textarea, Select } from '../../../components/common/FormInputs';
import { Booking, Customer, Wedding, Invoice, Payment } from '../../../types';

interface HallBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  preselectedHall?: Hall | null;
  onBookingCreated?: (booking: Booking) => void;
}

export const HallBookingModal: React.FC<HallBookingModalProps> = ({
  isOpen,
  onClose,
  preselectedHall,
  onBookingCreated,
}) => {
  const { currentProvider, currentBusiness, currentBranchId, currency, taxRate, isTaxEnabled, currentUser, hasPermission } = useAuth();

  const halls = hallStorage.getHalls(currentBusiness?.id, currentBranchId);
  const customers = storage.getCustomers(currentProvider?.id);

  // Form State
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1: Customer, Wedding & Hall Selection
  const [customerId, setCustomerId] = useState(customers[0]?.id || '');
  const [selectedHallId, setSelectedHallId] = useState(preselectedHall?.id || halls[0]?.id || '');
  const [eventDate, setEventDate] = useState('2026-11-15');
  const [startTime, setStartTime] = useState('18:00');
  const [endTime, setEndTime] = useState('02:00');
  const [guestCount, setGuestCount] = useState('300');
  const [availabilityWarning, setAvailabilityWarning] = useState<string | null>(null);

  // Step 2: Package & Inclusions
  const [selectedPackageId, setSelectedPackageId] = useState<string>('');
  const [selectedMenuId, setSelectedMenuId] = useState<string>('');
  const [selectedCakeId, setSelectedCakeId] = useState<string>('');
  const [selectedDecorationId, setSelectedDecorationId] = useState<string>('');
  const [selectedEntertainmentIds, setSelectedEntertainmentIds] = useState<string[]>([]);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);

  // Step 3: Song Requests & Special Notes
  const [entranceSong, setEntranceSong] = useState('أغنية طلي بالأبيض - ماجدة الرومي');
  const [firstDanceSong, setFirstDanceSong] = useState('أغنية بعترفلك - عمرو دياب (سلو)');
  const [cakeSong, setCakeSong] = useState('مبروك عروستنا مبروك عريسنا');
  const [songNotes, setSongNotes] = useState('ممنوع تشغيل الأغاني الصاخبة قبل موعد البوفيه، وتقديم رقصة السلو بعد الزفة فوراً.');
  const [bookingNotes, setBookingNotes] = useState('حجز القاعة الملكية مع ترتيب طاولات VIP قريبة من المسرح لأهل العروسين.');

  // Step 4: Financial & Invoice Options
  const [discountAmount, setDiscountAmount] = useState('5000');
  const [recordDepositNow, setRecordDepositNow] = useState(true);
  const [depositPaymentMethod, setDepositPaymentMethod] = useState<'electronic_wallet' | 'bank_transfer' | 'card' | 'cash'>('electronic_wallet');
  const [depositPaymentProvider, setDepositPaymentProvider] = useState('إنستاباي InstaPay');
  const [depositPaymentRef, setDepositPaymentRef] = useState('INSTA-EG-' + Math.floor(100000 + Math.random() * 900000));

  // Dynamic lists based on selected hall & business
  const packages = hallStorage.getPackages(currentBusiness?.id, selectedHallId);
  const menus = hallStorage.getMenus(currentBusiness?.id);
  const cakes = hallStorage.getCakes(currentBusiness?.id);
  const decors = hallStorage.getDecorations(currentBusiness?.id);
  const entertainments = hallStorage.getEntertainments(currentBusiness?.id);
  const services = hallStorage.getServices(currentBusiness?.id, selectedHallId);

  // Sync preselected hall
  useEffect(() => {
    if (preselectedHall) {
      setSelectedHallId(preselectedHall.id);
    }
  }, [preselectedHall]);

  // When package is selected, auto-populate menu, cake, decor, and entertainment defaults
  useEffect(() => {
    if (selectedPackageId) {
      const pkg = hallStorage.getPackageById(selectedPackageId);
      if (pkg) {
        if (pkg.menuId) setSelectedMenuId(pkg.menuId);
        if (pkg.cakeId) setSelectedCakeId(pkg.cakeId);
        if (pkg.decorationId) setSelectedDecorationId(pkg.decorationId);
        if (pkg.entertainmentIds) setSelectedEntertainmentIds(pkg.entertainmentIds);
        if (pkg.includedServiceIds) setSelectedServiceIds(pkg.includedServiceIds);
      }
    }
  }, [selectedPackageId]);

  // Check availability whenever hall or event date changes
  useEffect(() => {
    if (selectedHallId && eventDate) {
      const check = hallStorage.checkHallAvailability(selectedHallId, eventDate);
      if (!check.isAvailable) {
        setAvailabilityWarning(check.conflictReason || 'القاعة غير متاحة في هذا الموعد');
      } else {
        setAvailabilityWarning(null);
      }
    }
  }, [selectedHallId, eventDate]);

  // Pricing calculation
  const guests = parseInt(guestCount) || 100;
  const pricing = hallStorage.calculatePricing({
    hallId: selectedHallId,
    packageId: selectedPackageId || undefined,
    guestCount: guests,
    menuId: selectedMenuId || undefined,
    cakeId: selectedCakeId || undefined,
    decorationId: selectedDecorationId || undefined,
    entertainmentIds: selectedEntertainmentIds,
    additionalServiceIds: selectedServiceIds,
    discountAmount: parseFloat(discountAmount) || 0,
    taxRate,
    isTaxEnabled,
  });

  const toggleEntertainment = (eId: string) => {
    setSelectedEntertainmentIds((prev) =>
      prev.includes(eId) ? prev.filter((id) => id !== eId) : [...prev, eId]
    );
  };

  const toggleService = (sId: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(sId) ? prev.filter((id) => id !== sId) : [...prev, sId]
    );
  };

  const handleFinalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHallId || !customerId || !eventDate) return;

    if (!hasPermission('hall.manage_bookings') && !hasPermission('manage_bookings')) {
      setAvailabilityWarning('ليس لديك صلاحية تسجيل حجوزات القاعات (hall.manage_bookings)');
      return;
    }

    // Double check availability one final time
    const check = hallStorage.checkHallAvailability(selectedHallId, eventDate);
    if (!check.isAvailable) {
      setAvailabilityWarning(check.conflictReason || 'القاعة محجوزة مسبقاً في هذا التاريخ');
      setStep(1);
      return;
    }

    const selectedHall = hallStorage.getHallById(selectedHallId);
    const selectedPkg = selectedPackageId ? hallStorage.getPackageById(selectedPackageId) : undefined;
    const selectedMenu = selectedMenuId ? hallStorage.getMenuById(selectedMenuId) : undefined;
    const selectedCake = selectedCakeId ? hallStorage.getCakeById(selectedCakeId) : undefined;
    const selectedDecor = selectedDecorationId ? hallStorage.getDecorationById(selectedDecorationId) : undefined;
    const weddings = storage.getWeddings(customerId);
    const matchedWedding = weddings[0];

    const bookingId = 'bk_' + Date.now();
    const bookingNumber = `BK-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const depositAmount = recordDepositNow ? pricing.depositAmount : 0;

    const entertainmentNames = selectedEntertainmentIds
      .map((id) => hallStorage.getEntertainmentById(id)?.name)
      .filter(Boolean) as string[];

    const newBooking: Booking = {
      id: bookingId,
      bookingNumber,
      providerId: currentProvider?.id || 'prov_egypt_1',
      businessId: currentBusiness?.id || 'biz_hall_1',
      branchId: selectedHall?.branchId || currentBranchId || 'br_hall_tagamoa',
      customerId,
      weddingId: matchedWedding?.id,
      serviceIds: selectedServiceIds,
      bookingDate: new Date().toISOString().split('T')[0],
      eventDate,
      startTime,
      endTime,
      totalAmount: pricing.totalAmount,
      depositAmount: pricing.depositAmount,
      paidAmount: depositAmount,
      status: 'confirmed',
      paymentStatus: depositAmount >= pricing.totalAmount ? 'paid' : depositAmount > 0 ? 'partial' : 'unpaid',
      notes: bookingNotes,
      hallDetails: {
        hallId: selectedHallId,
        hallName: selectedHall?.name,
        packageId: selectedPackageId || undefined,
        packageName: selectedPkg?.name,
        guestCount: guests,
        menuId: selectedMenuId || undefined,
        menuName: selectedMenu?.name,
        cakeId: selectedCakeId || undefined,
        cakeName: selectedCake?.name,
        decorationId: selectedDecorationId || undefined,
        decorationName: selectedDecor?.name,
        entertainmentIds: selectedEntertainmentIds,
        entertainmentNames,
        songRequests: {
          entranceSong,
          firstDanceSong,
          cakeSong,
          specialNotes: songNotes,
        },
        baseHallPrice: pricing.baseHallPrice,
        packagePrice: pricing.packagePrice,
        menuPerPersonPrice: selectedMenu?.pricePerPerson || 0,
        additionalServicesPrice: pricing.additionalServicesCost,
        discountAmount: pricing.discount,
      },
      createdAt: new Date().toISOString(),
    };

    // 1. Save Core Booking (with storage-level conflict rejection)
    try {
      storage.saveBooking(newBooking);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'تعذر تسجيل الحجز بسبب تعارض التاريخ';
      setAvailabilityWarning(msg);
      setStep(1);
      return;
    }

    // 2. Automatically generate Core Invoice
    const invoiceId = 'inv_' + Date.now();
    const prefix = currentProvider?.invoiceSettings?.prefix || 'INV-EG';
    const invoiceNumber = `${prefix}-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const newInvoice: Invoice = {
      id: invoiceId,
      invoiceNumber,
      providerId: currentProvider?.id || 'prov_egypt_1',
      businessId: currentBusiness?.id || 'biz_hall_1',
      branchId: selectedHall?.branchId || currentBranchId || 'br_hall_tagamoa',
      customerId,
      bookingId,
      issueDate: new Date().toISOString().split('T')[0],
      dueDate: eventDate,
      subtotal: pricing.subtotal,
      taxRateApplied: isTaxEnabled ? taxRate : 0,
      taxAmount: pricing.taxAmount,
      discountAmount: pricing.discount,
      totalAmount: pricing.totalAmount,
      paidAmount: depositAmount,
      status: depositAmount >= pricing.totalAmount ? 'paid' : depositAmount > 0 ? 'partially_paid' : 'issued',
      currency,
      notes: `فاتورة ضريبية لحجز ${selectedHall?.name} - حفل زفاف بتاريخ ${eventDate}`,
      items: [
        {
          id: 'item_hall_main',
          description: selectedPkg ? `حجز قاعة شامل [${selectedPkg.name}]` : `إيجار ${selectedHall?.name}`,
          type: 'service',
          quantity: 1,
          unitPrice: selectedPkg ? selectedPkg.price : pricing.baseHallPrice,
          total: selectedPkg ? selectedPkg.price : pricing.baseHallPrice,
        },
        ...(selectedMenu && !selectedPkg
          ? [
              {
                id: 'item_menu',
                description: `بوفيه طعام: ${selectedMenu.name} (${guests} فرد)`,
                type: 'service' as const,
                quantity: guests,
                unitPrice: selectedMenu.pricePerPerson,
                total: selectedMenu.pricePerPerson * guests,
              },
            ]
          : []),
      ],
      createdAt: new Date().toISOString(),
    };
    storage.saveInvoice(newInvoice);

    // 3. Record Initial Deposit Payment if selected
    if (recordDepositNow && depositAmount > 0) {
      const paymentId = 'pay_' + Date.now();
      const newPayment: Payment = {
        id: paymentId,
        paymentNumber: `REC-EG-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
        providerId: currentProvider?.id || 'prov_egypt_1',
        businessId: currentBusiness?.id || 'biz_hall_1',
        branchId: selectedHall?.branchId || currentBranchId || 'br_hall_tagamoa',
        invoiceId,
        bookingId,
        customerId,
        amount: depositAmount,
        currency,
        paymentMethod: depositPaymentMethod,
        paymentProviderName: depositPaymentProvider,
        transactionRef: depositPaymentRef,
        paymentDate: new Date().toISOString().split('T')[0],
        recordedByEmployeeId: currentUser?.id || 'usr_owner_1',
        notes: `عربون تأكيد حجز القاعة (${pricing.depositPercentage}%) عبر ${depositPaymentProvider}`,
        status: 'successful',
      };
      storage.savePayment(newPayment);
    }

    if (onBookingCreated) {
      onBookingCreated(newBooking);
    }
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="حجز وتعاقد قاعة أفراح جديد"
      subtitle="ربط العميل والزفاف بالقاعة والباقة وقائمة البوفيه والفقرات والتسعير الموحد"
      maxWidth="2xl"
    >
      <div className="space-y-4 max-h-[78vh] overflow-y-auto px-1 py-1">
        {/* Step Indicator */}
        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3 text-xs">
          <div className="flex items-center gap-1.5 font-bold">
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                step === 1 ? 'bg-[#582F8E] text-white' : 'bg-purple-100 text-[#582F8E]'
              }`}
            >
              1
            </span>
            <span className={step === 1 ? 'text-[#582F8E]' : 'text-[#64748B]'}>القاعة والموعد</span>
          </div>

          <div className="flex items-center gap-1.5 font-bold">
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                step === 2 ? 'bg-[#582F8E] text-white' : 'bg-purple-100 text-[#582F8E]'
              }`}
            >
              2
            </span>
            <span className={step === 2 ? 'text-[#582F8E]' : 'text-[#64748B]'}>الباقة والضيافة</span>
          </div>

          <div className="flex items-center gap-1.5 font-bold">
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                step === 3 ? 'bg-[#582F8E] text-white' : 'bg-purple-100 text-[#582F8E]'
              }`}
            >
              3
            </span>
            <span className={step === 3 ? 'text-[#582F8E]' : 'text-[#64748B]'}>الزفة والأغاني</span>
          </div>

          <div className="flex items-center gap-1.5 font-bold">
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                step === 4 ? 'bg-[#582F8E] text-white' : 'bg-purple-100 text-[#582F8E]'
              }`}
            >
              4
            </span>
            <span className={step === 4 ? 'text-[#582F8E]' : 'text-[#64748B]'}>التسعير والعربون</span>
          </div>
        </div>

        {/* STEP 1: Hall, Date, Customer */}
        {step === 1 && (
          <div className="space-y-4">
            {availabilityWarning && (
              <div className="p-3 rounded-[12px] bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-800">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block">تنبيه تعارض التوفر (Double-Booking Prevented):</span>
                  <span>{availabilityWarning}</span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Select
                label="العميل / العريس من قاعدة البيانات الموحدة *"
                required
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                options={customers.map((c) => ({
                  value: c.id,
                  label: `${c.name} (${c.phone}) - ${c.groomName ? `عريس: ${c.groomName}` : ''}`,
                }))}
              />

              <Select
                label="القاعة المراد حجزها *"
                required
                value={selectedHallId}
                onChange={(e) => setSelectedHallId(e.target.value)}
                options={halls.map((h) => ({
                  value: h.id,
                  label: `${h.name} (سعة: ${h.capacity} ضيف) - ${h.city}`,
                }))}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <Input
                label="تاريخ حفل الزفاف *"
                type="date"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
              />
              <Input
                label="موعد بداية الحفل *"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
              <Input
                label="موعد انتهاء الحفل *"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
              <Input
                label="عدد الضيوف المتوقع *"
                type="number"
                value={guestCount}
                onChange={(e) => setGuestCount(e.target.value)}
                placeholder="300"
              />
            </div>

            {/* Hall Quick Summary */}
            {selectedHallId && (
              <div className="p-3.5 rounded-[12px] bg-slate-50 border border-[#E2E8F0] flex items-center justify-between text-xs">
                <div>
                  <span className="text-[#64748B] block">القاعة المحددة:</span>
                  <span className="font-bold text-[#1E293B] text-sm">
                    {hallStorage.getHallById(selectedHallId)?.name}
                  </span>
                  <span className="text-[#64748B] block mt-0.5">
                    السعة: {hallStorage.getHallById(selectedHallId)?.minCapacity} إلى{' '}
                    {hallStorage.getHallById(selectedHallId)?.maxCapacity} فرد
                  </span>
                </div>
                <div className="text-start">
                  <span className="text-[#64748B] block">السعر الأساسي:</span>
                  <span className="text-base font-extrabold text-[#582F8E]">
                    {hallStorage.getHallById(selectedHallId)?.pricing.basePrice.toLocaleString()} {currency}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 2: Package & Options */}
        {step === 2 && (
          <div className="space-y-4">
            <Select
              label="اختر باقة الزفاف (أو اختر المكونات منفردة)"
              value={selectedPackageId}
              onChange={(e) => setSelectedPackageId(e.target.value)}
              options={[
                { value: '', label: 'بدون باقة مسبقة (حجز مخصص بالتفصيل)' },
                ...packages.map((p) => ({
                  value: p.id,
                  label: `${p.name} - ${p.price.toLocaleString()} ${currency} (${p.minGuests}-${p.maxGuests} ضيف)`,
                })),
              ]}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Select
                label="قائمة الطعام والبوفيه"
                value={selectedMenuId}
                onChange={(e) => setSelectedMenuId(e.target.value)}
                options={[
                  { value: '', label: 'بدون بوفيه مخصص' },
                  ...menus.map((m) => ({
                    value: m.id,
                    label: `${m.name} (${m.pricePerPerson} ${currency}/فرد)`,
                  })),
                ]}
              />

              <Select
                label="تورتة الزفاف"
                value={selectedCakeId}
                onChange={(e) => setSelectedCakeId(e.target.value)}
                options={[
                  { value: '', label: 'بدون تورتة' },
                  ...cakes.map((c) => ({
                    value: c.id,
                    label: `${c.name} - ${c.tiers} أدوار (${c.price.toLocaleString()} ${currency})`,
                  })),
                ]}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Select
                label="تصميم الكوشة والمسرح"
                value={selectedDecorationId}
                onChange={(e) => setSelectedDecorationId(e.target.value)}
                options={[
                  { value: '', label: 'بدون كوشة إضافية' },
                  ...decors.map((d) => ({
                    value: d.id,
                    label: `${d.name} (${d.price.toLocaleString()} ${currency})`,
                  })),
                ]}
              />

              <div className="space-y-1.5">
                <span className="text-xs font-bold text-[#1E293B] block">
                  الفقرات الفنية والزفات المتاحة:
                </span>
                <div className="space-y-1 max-h-32 overflow-y-auto p-2 bg-slate-50 rounded-[10px] border border-[#E2E8F0]">
                  {entertainments.map((ent) => (
                    <label
                      key={ent.id}
                      className="flex items-center justify-between p-1.5 rounded hover:bg-white text-xs cursor-pointer text-[#1E293B]"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={selectedEntertainmentIds.includes(ent.id)}
                          onChange={() => toggleEntertainment(ent.id)}
                          className="accent-[#582F8E] rounded"
                        />
                        <span className="truncate">{ent.name}</span>
                      </div>
                      <span className="text-[11px] font-bold text-[#582F8E]">
                        +{ent.price.toLocaleString()} {currency}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {/* Additional Services */}
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-[#1E293B] block">
                تجهيزات وخدمات القاعة الإضافية:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {services.map((srv) => (
                  <label
                    key={srv.id}
                    className="flex items-center justify-between p-2 rounded-[8px] border border-[#E2E8F0] bg-white text-xs cursor-pointer text-[#1E293B]"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <input
                        type="checkbox"
                        checked={selectedServiceIds.includes(srv.id)}
                        onChange={() => toggleService(srv.id)}
                        className="accent-[#582F8E] rounded"
                      />
                      <span className="truncate">{srv.name}</span>
                    </div>
                    <span className="text-[11px] font-bold text-[#582F8E] shrink-0 ms-1">
                      {srv.price.toLocaleString()} {currency}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Song Requests & Instructions */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-[12px] bg-[#F3EAFA]/60 border border-[#582F8E]/20 text-xs text-[#1E293B] space-y-1">
              <span className="font-bold flex items-center gap-1.5 text-[#582F8E]">
                <Music className="w-4 h-4" />
                رغبات الأغاني والزفة الخاصة بالعروسين (Song Requests)
              </span>
              <p className="text-[#64748B]">
                يتم حفظ هذه البيانات تلقائياً وربطها مع طاقم الدي جي وهندسة الصوت ومسؤول الحفل في القاعة.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Input
                label="أغنية زفة الدخول (Entrance Song)"
                value={entranceSong}
                onChange={(e) => setEntranceSong(e.target.value)}
                placeholder="اسم الأغنية والمطرب"
              />
              <Input
                label="أغنية الرقصة الأولى (First Dance / Slow)"
                value={firstDanceSong}
                onChange={(e) => setFirstDanceSong(e.target.value)}
                placeholder="اسم الأغنية والمطرب"
              />
              <Input
                label="أغنية تقطيع التورتة (Cake Cutting Song)"
                value={cakeSong}
                onChange={(e) => setCakeSong(e.target.value)}
                placeholder="اسم الأغنية والمطرب"
              />
            </div>

            <Textarea
              label="تعليمات الدي جي وقائمة التشغيل الخاصة"
              rows={3}
              value={songNotes}
              onChange={(e) => setSongNotes(e.target.value)}
              placeholder="اكتب الأغاني الممنوعة، أو ترتيب الأغاني المفضلة للعروسين..."
            />

            <Textarea
              label="ملاحظات العقد والترتيبات الخاصة بالحفل"
              rows={2}
              value={bookingNotes}
              onChange={(e) => setBookingNotes(e.target.value)}
              placeholder="أي طلبات خاصة بخصوص طاولات المعازيم، مواعيد التكييف، تجهيزات إضافية..."
            />
          </div>
        )}

        {/* STEP 4: Pricing, Invoice & Deposit */}
        {step === 4 && (
          <div className="space-y-4">
            {/* Detailed Pricing Breakdown Card */}
            <div className="p-4 rounded-[14px] bg-[#F8FAFC] border border-[#E2E8F0] space-y-3">
              <span className="text-xs font-bold text-[#1E293B] block pb-2 border-b border-slate-200">
                تفاصيل الحساب المالي الموحد وفقاً لإعدادات ضريبة القيمة المضافة بمصر
              </span>

              <div className="space-y-1.5 text-xs text-[#475569]">
                {pricing.packagePrice > 0 ? (
                  <div className="flex justify-between">
                    <span>قيمة الباقة المختارة:</span>
                    <span className="font-bold text-[#1E293B]">{pricing.packagePrice.toLocaleString()} {currency}</span>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between">
                      <span>إيجار القاعة الأساسي:</span>
                      <span className="font-bold text-[#1E293B]">{pricing.baseHallPrice.toLocaleString()} {currency}</span>
                    </div>
                    {pricing.menuCost > 0 && (
                      <div className="flex justify-between">
                        <span>بوفيه الطعام ({guests} فرد):</span>
                        <span className="font-bold text-[#1E293B]">{pricing.menuCost.toLocaleString()} {currency}</span>
                      </div>
                    )}
                  </>
                )}

                {pricing.cakeCost > 0 && (
                  <div className="flex justify-between">
                    <span>تورتة الزفاف:</span>
                    <span className="font-bold text-[#1E293B]">{pricing.cakeCost.toLocaleString()} {currency}</span>
                  </div>
                )}

                {pricing.decorCost > 0 && (
                  <div className="flex justify-between">
                    <span>الكوشة والمسرح:</span>
                    <span className="font-bold text-[#1E293B]">{pricing.decorCost.toLocaleString()} {currency}</span>
                  </div>
                )}

                {pricing.entertainmentCost > 0 && (
                  <div className="flex justify-between">
                    <span>الفقرات الفنية والزفات:</span>
                    <span className="font-bold text-[#1E293B]">{pricing.entertainmentCost.toLocaleString()} {currency}</span>
                  </div>
                )}

                {pricing.additionalServicesCost > 0 && (
                  <div className="flex justify-between">
                    <span>الخدمات الإضافية:</span>
                    <span className="font-bold text-[#1E293B]">{pricing.additionalServicesCost.toLocaleString()} {currency}</span>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                  <span className="text-xs">خصم تعاقد خاص ({currency}):</span>
                  <input
                    type="number"
                    value={discountAmount}
                    onChange={(e) => setDiscountAmount(e.target.value)}
                    className="w-28 text-end text-xs border border-[#E2E8F0] rounded-[6px] px-2 py-1 bg-white font-bold text-emerald-700"
                  />
                </div>

                <div className="flex justify-between font-semibold pt-1">
                  <span>المجموع الخاضع للضريبة (Subtotal):</span>
                  <span>{pricing.subtotal.toLocaleString()} {currency}</span>
                </div>

                {isTaxEnabled && taxRate > 0 && (
                  <div className="flex justify-between text-[#64748B]">
                    <span>ضريبة القيمة المضافة ({taxRate}%):</span>
                    <span className="font-bold text-[#1E293B]">{pricing.taxAmount.toLocaleString()} {currency}</span>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-300 flex justify-between items-baseline text-sm font-black text-[#582F8E]">
                  <span>إجمالي التعاقد الشامل (Total):</span>
                  <span>{pricing.totalAmount.toLocaleString()} {currency}</span>
                </div>

                <div className="flex justify-between text-xs text-amber-800 font-bold bg-amber-50 p-2 rounded-[8px]">
                  <span>العربون المطلوب ({pricing.depositPercentage}%):</span>
                  <span>{pricing.depositAmount.toLocaleString()} {currency}</span>
                </div>
              </div>
            </div>

            {/* Instant Deposit Payment Option */}
            <div className="p-3.5 rounded-[12px] bg-white border border-[#E2E8F0] space-y-3">
              <label className="flex items-center gap-2 text-xs font-bold text-[#1E293B] cursor-pointer">
                <input
                  type="checkbox"
                  checked={recordDepositNow}
                  onChange={(e) => setRecordDepositNow(e.target.checked)}
                  className="accent-[#582F8E] rounded"
                />
                تسجيل سداد دفعة العربون فورياً في سندات القبض الموحدة
              </label>

              {recordDepositNow && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
                  <Select
                    label="طريقة السداد"
                    value={depositPaymentMethod}
                    onChange={(e) => setDepositPaymentMethod(e.target.value as any)}
                    options={[
                      { value: 'electronic_wallet', label: 'محفظة إلكترونية / إنستاباي' },
                      { value: 'bank_transfer', label: 'تحويل بنكي' },
                      { value: 'card', label: 'بطاقة بنكية' },
                      { value: 'cash', label: 'نقداً' },
                    ]}
                  />

                  <Input
                    label="جهة الدفع / البنك"
                    value={depositPaymentProvider}
                    onChange={(e) => setDepositPaymentProvider(e.target.value)}
                    placeholder="مثال: إنستاباي InstaPay"
                  />

                  <Input
                    label="رقم العملية / المرجع"
                    value={depositPaymentRef}
                    onChange={(e) => setDepositPaymentRef(e.target.value)}
                    placeholder="TRX-123456"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* Step Navigation Buttons */}
        <div className="flex items-center justify-between pt-3 border-t border-[#E2E8F0]">
          {step > 1 ? (
            <Button
              variant="ghost"
              onClick={() => setStep((prev) => (prev - 1) as any)}
              type="button"
            >
              السابق
            </Button>
          ) : (
            <Button variant="ghost" onClick={onClose} type="button">
              إلغاء
            </Button>
          )}

          {step < 4 ? (
            <Button
              variant="primary"
              onClick={() => {
                if (step === 1 && availabilityWarning) return;
                setStep((prev) => (prev + 1) as any);
              }}
              type="button"
              disabled={step === 1 && !!availabilityWarning}
            >
              التالي: {step === 1 ? 'الباقة والضيافة' : step === 2 ? 'الزفة والأغاني' : 'التسعير والدفع'}
            </Button>
          ) : (
            <Button variant="primary" onClick={handleFinalSubmit} type="button">
              تأكيد حجز القاعة وإصدار العقد
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
};
