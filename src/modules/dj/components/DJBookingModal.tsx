import React, { useState, useEffect, useMemo } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { Booking, Payment, Customer, Wedding, Invoice } from '../../../types';
import { DJBookingDetails, DJPricingSnapshot, DJMusicBriefSnapshot } from '../types';
import { djStorage } from '../services/djStorage';
import { djV2Storage } from '../services/djV2Storage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import {
  CalendarDays,
  Clock,
  Music,
  Users,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Mic,
  Speaker,
  MapPin,
  Receipt,
  Heart,
} from 'lucide-react';

interface DJBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
  initialDjId?: string;
  initialDate?: string;
}

export const DJBookingModal: React.FC<DJBookingModalProps> = ({
  isOpen,
  onClose,
  onSaved,
  initialDjId,
  initialDate,
}) => {
  const { currentBusiness, currentProvider, currentBranchId, currency, taxRate, isTaxEnabled, hasPermission } =
    useAuth();

  const customers = storage.getCustomers(currentProvider?.id);
  const branches = storage.getBranches(currentBusiness?.id);
  const djs = useMemo(() => djStorage.getDJs(currentBusiness?.id), [currentBusiness?.id]);
  const packages = useMemo(() => djStorage.getPackages(currentBusiness?.id).filter((p) => p.active), [currentBusiness?.id]);
  const equipmentList = useMemo(() => djStorage.getEquipment(currentBusiness?.id), [currentBusiness?.id]);

  // Form State
  const [customerId, setCustomerId] = useState(customers[0]?.id || '');
  const [branchId, setBranchId] = useState(
    currentBranchId !== 'all' ? currentBranchId : branches[0]?.id || 'br_dj_cairo'
  );
  const [eventDate, setEventDate] = useState(initialDate || new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState('19:00');
  const [endTime, setEndTime] = useState('01:00');
  const [djId, setDjId] = useState(initialDjId || djs[0]?.id || '');
  const [packageId, setPackageId] = useState(packages[0]?.id || '');
  const [mcIncluded, setMcIncluded] = useState(false);
  const [mcName, setMcName] = useState('');
  const [mcFee, setMcFee] = useState('0');
  const [selectedEquipmentIds, setSelectedEquipmentIds] = useState<string[]>([]);
  const [venueName, setVenueName] = useState('');
  const [venueAddress, setVenueAddress] = useState('');
  const [isOutdoor, setIsOutdoor] = useState(false);
  const [expectedGuests, setExpectedGuests] = useState('250');
  const [discountAmount, setDiscountAmount] = useState('0');
  const [depositAmount, setDepositAmount] = useState('8000');
  const [notes, setNotes] = useState('');

  // Quick song requests
  const [firstDanceSong, setFirstDanceSong] = useState('');
  const [entranceSong, setEntranceSong] = useState('');
  const [cakeSong, setCakeSong] = useState('');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Auto-sync package parameters
  useEffect(() => {
    if (packageId) {
      const pkg = packages.find((p) => p.id === packageId);
      if (pkg) {
        setMcIncluded(pkg.mcIncluded);
        setMcName(pkg.defaultMcName || '');
        setMcFee(pkg.mcIncluded ? '0' : '1500');
      }
    }
  }, [packageId, packages]);

  // Reset or initialize on open
  useEffect(() => {
    if (isOpen) {
      if (initialDjId) setDjId(initialDjId);
      if (initialDate) setEventDate(initialDate);
      if (!initialDate) {
        const d = new Date();
        d.setDate(d.getDate() + 14);
        setEventDate(d.toISOString().split('T')[0]);
      }
      setErrorMsg(null);
    }
  }, [isOpen, initialDjId, initialDate]);

  // Find linked customer and wedding
  const selectedCustomer = customers.find((c) => c.id === customerId);
  const customerWeddings = customerId ? storage.getWeddings(customerId) : [];
  const matchedWedding: Wedding | undefined = customerWeddings[0];

  // Auto-fill venue if wedding exists
  useEffect(() => {
    if (matchedWedding) {
      if (matchedWedding.venueName && !venueName) {
        setVenueName(matchedWedding.venueName);
      }
      if (matchedWedding.guestCount && (!expectedGuests || expectedGuests === '250')) {
        setExpectedGuests(String(matchedWedding.guestCount));
      }
    }
  }, [matchedWedding]);

  // Selected DJ
  const selectedDJ = djs.find((d) => d.id === djId);
  const selectedPkg = packages.find((p) => p.id === packageId);

  // Time calculations
  const setupMinutes = selectedPkg?.setupMinutes || 60;
  const teardownMinutes = selectedPkg?.teardownMinutes || 45;

  const timeToMinutes = (t: string) => {
    const [h, m] = (t || '00:00').split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  };
  const minutesToTime = (totalMin: number) => {
    const norm = (totalMin + 1440) % 1440;
    const h = String(Math.floor(norm / 60)).padStart(2, '0');
    const m = String(norm % 60).padStart(2, '0');
    return `${h}:${m}`;
  };

  const startMin = timeToMinutes(startTime);
  const endMin = timeToMinutes(endTime);
  const durationHours = Math.max(1, Math.round(((endMin < startMin ? endMin + 1440 : endMin) - startMin) / 60));
  const setupStartTime = minutesToTime(startMin - setupMinutes);
  const teardownEndTime = minutesToTime(endMin + teardownMinutes);

  // Real-time Availability & Conflict check
  const availabilityCheck = useMemo(() => {
    if (!djId || !eventDate || !startTime || !endTime) return { isAvailable: true };
    return djStorage.checkDJAvailability(
      djId,
      eventDate,
      startTime,
      endTime,
      setupMinutes,
      teardownMinutes
    );
  }, [djId, eventDate, startTime, endTime, setupMinutes, teardownMinutes]);

  // Pricing Calculation using Core parameters
  const pricing = useMemo(() => {
    return djStorage.calculatePricing({
      packageId,
      djId,
      mcIncluded,
      mcFee: Number(mcFee) || 0,
      equipmentIds: selectedEquipmentIds,
      discountAmount: Number(discountAmount) || 0,
      taxRate: isTaxEnabled ? taxRate : 0,
      isTaxEnabled,
    });
  }, [packageId, djId, mcIncluded, mcFee, selectedEquipmentIds, discountAmount, isTaxEnabled, taxRate]);

  // Auto-set deposit to 25-30% of total
  useEffect(() => {
    if (pricing.depositAmount > 0 && (!depositAmount || Number(depositAmount) === 8000)) {
      setDepositAmount(String(pricing.depositAmount));
    }
  }, [pricing.depositAmount]);

  const toggleEquipment = (id: string) => {
    if (selectedEquipmentIds.includes(id)) {
      setSelectedEquipmentIds(selectedEquipmentIds.filter((item) => item !== id));
    } else {
      setSelectedEquipmentIds([...selectedEquipmentIds, id]);
    }
  };

  const handleCreateBooking = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // Permission enforcement
    if (!hasPermission('dj.manage_bookings') && !hasPermission('manage_bookings')) {
      setErrorMsg('غير مصرح لك بإنشاء أو إدارة حجوزات الدي جي.');
      return;
    }

    if (!currentBusiness?.id) {
      setErrorMsg('سياق المنشأة غير متوفر. يرجى اختيار النشاط التجاري قبل تسجيل الحجز.');
      return;
    }
    if (!currentProvider?.id) {
      setErrorMsg('سياق المزود غير متوفر. يرجى تسجيل الدخول بحساب مزود معتمد.');
      return;
    }
    if (!customerId) {
      setErrorMsg('يرجى اختيار العميل أو العريس');
      return;
    }
    if (!djId) {
      setErrorMsg('يرجى اختيار فنان أو فريق الدي جي');
      return;
    }
    if (!eventDate) {
      setErrorMsg('يرجى تحديد تاريخ حفل الزفاف');
      return;
    }

    // Availability validation check
    if (!availabilityCheck.isAvailable) {
      setErrorMsg(availabilityCheck.conflictReason || 'يوجد تعارض في التوقيت لهذا الفنان مع حفل آخر.');
      return;
    }

    try {
      const bookingNumber = `BK-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      const bookingId = `bk_dj_${Date.now()}`;
      const depNum = Math.min(Number(depositAmount) || 0, pricing.totalAmount);

      // Frozen Immutable Pricing Snapshot (V2)
      const pricingSnapshot: DJPricingSnapshot = {
        calculatedAt: new Date().toISOString(),
        pricingEngineVersion: '2.0',
        currency: currency || 'EGP',
        basePackagePrice: pricing.basePrice,
        packageSnapshot: selectedPkg
          ? {
              id: selectedPkg.id,
              name: selectedPkg.name,
              durationHours: selectedPkg.durationHours,
            }
          : undefined,
        mcIncluded,
        mcFee: pricing.mcFee,
        equipmentAddonsPrice: pricing.equipmentAddonsPrice,
        equipmentSnapshots: selectedEquipmentIds.map((id) => {
          const eq = equipmentList.find((e) => e.id === id);
          return {
            equipmentId: id,
            name: eq?.name || 'معدة صوت/إضاءة',
            quantity: 1,
            rentalPrice: eq?.rentalPrice || 0,
          };
        }),
        extraHoursCount: pricing.extraHoursCount,
        extraHoursPrice: pricing.extraHoursPrice,
        subtotalBeforeDiscount: pricing.subtotalBeforeDiscount,
        discountAmount: pricing.discount,
        subtotal: pricing.subtotal,
        taxRateApplied: isTaxEnabled ? taxRate : 0,
        taxAmount: pricing.taxAmount,
        totalAmount: pricing.totalAmount,
        depositRequired: depNum,
      };

      // Music Brief Snapshot
      const musicBriefSnapshot: DJMusicBriefSnapshot = {
        capturedAt: new Date().toISOString(),
        musicBriefId: `brief_${bookingId}`,
        musicLanguages: ['arabic', 'egyptian', 'mixed'],
        musicStyles: selectedPkg?.genres || ['arabic', 'pop', 'mixed'],
        mustPlayList: [firstDanceSong, entranceSong, cakeSong].filter((s) => Boolean(s.trim())),
        doNotPlayList: [],
        moments: {
          entranceSong: entranceSong.trim() || undefined,
          firstDanceSong: firstDanceSong.trim() || undefined,
          cakeCuttingSong: cakeSong.trim() || undefined,
        },
        atmosphereMood: 'حفل زفاف راقي مبهج',
        preferredTempo: 'high_energy',
        mcNeeded: mcIncluded,
      };

      const djBookingDetails: DJBookingDetails = {
        djId,
        djName: selectedDJ ? (selectedDJ.displayName || selectedDJ.name) : 'فنان الدي جي',
        isTeam: selectedDJ?.isTeam,
        packageId,
        packageName: selectedPkg?.name,
        eventDate,
        startTime,
        endTime,
        durationHours,
        setupStartTime,
        teardownEndTime,
        venueName: venueName.trim() || 'قاعة الزفاف',
        venueAddress: venueAddress.trim() || undefined,
        isOutdoor,
        expectedGuests: Number(expectedGuests) || 250,
        mcIncluded,
        mcName: mcIncluded ? (mcName.trim() || undefined) : undefined,
        selectedEquipmentIds,
        songRequests: {
          entranceSong: entranceSong.trim() || undefined,
          firstDanceSong: firstDanceSong.trim() || undefined,
          cakeSong: cakeSong.trim() || undefined,
          preferredGenres: selectedPkg?.genres || ['arabic', 'egyptian', 'pop', 'mixed'],
        },
        basePackagePrice: pricing.basePrice,
        mcFee: pricing.mcFee,
        equipmentAddonsPrice: pricing.equipmentAddonsPrice,
        discountAmount: pricing.discount,
        notes: notes.trim() || undefined,
        pricingSnapshot,
        musicBriefSnapshot,
        eventsCount: 1,
      };

      const effectiveBranch = branchId || branches[0]?.id || currentBranchId;

      const newBooking: Booking = {
        id: bookingId,
        bookingNumber,
        providerId: currentProvider.id,
        businessId: currentBusiness.id,
        branchId: effectiveBranch,
        customerId,
        weddingId: matchedWedding?.id,
        serviceIds: packageId ? [packageId] : [],
        productIds: selectedEquipmentIds,
        bookingDate: new Date().toISOString().split('T')[0],
        eventDate,
        startTime,
        endTime,
        totalAmount: pricing.totalAmount,
        depositAmount: depNum,
        paidAmount: depNum,
        status: 'confirmed',
        paymentStatus: depNum >= pricing.totalAmount ? 'paid' : depNum > 0 ? 'partial' : 'unpaid',
        notes: notes.trim() || undefined,
        djDetails: djBookingDetails,
        createdAt: new Date().toISOString(),
      };

      // Save via Core Storage Service
      storage.saveBooking(newBooking);

      // Automatically dispatch primary DJEvent in V2 Operations
      try {
        djV2Storage.saveEvent({
          id: `evt_dj_${Date.now()}`,
          bookingId: newBooking.id,
          bookingNumber,
          businessId: currentBusiness.id,
          branchId: effectiveBranch,
          providerId: currentProvider.id,
          eventDate,
          setupStartTime: setupStartTime || '16:00',
          soundcheckStartTime: '18:00',
          eventStartTime: startTime,
          eventEndTime: endTime,
          breakdownEndTime: teardownEndTime || '02:00',
          preparationBufferMinutes: selectedPkg?.setupMinutes || 60,
          teardownBufferMinutes: selectedPkg?.teardownMinutes || 45,
          venueName: venueName.trim() || 'قاعة الزفاف',
          venueAddress: venueAddress.trim() || undefined,
          eventType: 'wedding',
          operationalStatus: 'scheduled',
          crewAssignments: [
            {
              crewMemberId: djId,
              crewName: djBookingDetails.djName,
              role: 'main_dj',
              compensationAmount: selectedDJ?.hourlyRate ? selectedDJ.hourlyRate * 0.7 : 1800,
              callTime: setupStartTime || startTime,
              releaseTime: teardownEndTime || endTime,
            },
          ],
          equipmentAssignments: selectedEquipmentIds.map((id) => {
            const eq = equipmentList.find((e) => e.id === id);
            return {
              equipmentId: id,
              equipmentName: eq?.name || 'معدة صوت/إضاءة',
              category: eq?.category || 'sound',
              isSerialized: false,
              quantity: 1,
              rentalPricePerUnit: eq?.rentalPrice || 0,
              status: 'reserved' as const,
            };
          }),
          createdAt: new Date().toISOString(),
        });
      } catch (evtErr) {
        console.warn('Auto DJ Event creation note:', evtErr);
      }

      // Generate Core Tax Invoice
      const appliedTaxRate = isTaxEnabled ? taxRate : 0;
      const subtotal = appliedTaxRate > 0
        ? Math.round((pricing.totalAmount / (1 + appliedTaxRate / 100)) * 100) / 100
        : pricing.totalAmount;
      const taxAmount = Math.round((pricing.totalAmount - subtotal) * 100) / 100;

      const invoiceId = `inv_dj_${Date.now()}`;
      const newInvoice: Invoice = {
        id: invoiceId,
        invoiceNumber: `INV-EG-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
        providerId: currentProvider.id,
        businessId: currentBusiness.id,
        branchId: effectiveBranch,
        customerId,
        bookingId: newBooking.id,
        issueDate: new Date().toISOString().split('T')[0],
        dueDate: eventDate,
        subtotal,
        taxRateApplied: appliedTaxRate,
        taxAmount,
        discountAmount: pricing.discount,
        totalAmount: pricing.totalAmount,
        paidAmount: depNum,
        currency,
        status: depNum >= pricing.totalAmount ? 'paid' : depNum > 0 ? 'partially_paid' : 'issued',
        notes: `فاتورة ضريبية رسمية لحفل دي جي وهندسة صوت - ${selectedPkg?.name || 'حفل خاص'}`,
        items: [
          {
            id: `item_dj_${Date.now()}`,
            description: `حفل دي جي وهندسة صوت (${djBookingDetails.djName}) - ${djBookingDetails.packageName || 'باقة مخصصة'}`,
            type: 'service',
            quantity: 1,
            unitPrice: pricing.totalAmount,
            total: pricing.totalAmount,
          },
        ],
        createdAt: new Date().toISOString(),
      };
      storage.saveInvoice(newInvoice);

      // Record Core Payment for deposit if paid
      if (depNum > 0) {
        const paymentId = `pay_dj_${Date.now()}`;
        const newPayment: Payment = {
          id: paymentId,
          paymentNumber: `REC-EG-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
          providerId: currentProvider.id,
          businessId: currentBusiness.id,
          branchId: effectiveBranch,
          invoiceId: newInvoice.id,
          bookingId: newBooking.id,
          customerId,
          amount: depNum,
          currency,
          paymentMethod: 'electronic_wallet',
          paymentProviderName: 'إنستاباي InstaPay',
          transactionRef: `INSTA-DJ-${Math.floor(100000 + Math.random() * 900000)}`,
          paymentDate: new Date().toISOString().split('T')[0],
          recordedByEmployeeId: 'usr_owner_1',
          notes: `عربون تأكيد حجز حفل دي جي (${bookingNumber})`,
          status: 'successful',
        };
        storage.savePayment(newPayment);
      }

      onSaved();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'حدث خطأ أثناء تسجيل العقد والحجز');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="حجز تعاقد دي جي وهندسة صوت جديدة"
      subtitle="تسجيل حفل زفاف متكامل، طاقم الصوت والإضاءة، باقات العرض، والبرنامج الموسيقي"
      maxWidth="2xl"
    >
      <form onSubmit={handleCreateBooking} className="space-y-4 text-xs">
        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-[12px] text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="font-semibold">{errorMsg}</span>
          </div>
        )}

        {/* Conflict Warning */}
        {!availabilityCheck.isAvailable && (
          <div className="p-3.5 bg-amber-50 border border-amber-300 rounded-[14px] text-amber-900 flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-xs">تحذير تعارض موعد (Scheduling Conflict):</p>
              <p className="text-[11px] mt-0.5 text-amber-800 leading-relaxed">
                {availabilityCheck.conflictReason}
              </p>
            </div>
          </div>
        )}

        {/* Customer & Branch */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select
            label="اختيار العميل / العريس *"
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
            options={customers.map((c) => ({
              value: c.id,
              label: `${c.name} (${c.phone})`,
            }))}
            required
          />
          <Select
            label="الفرع المنفذ *"
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            options={branches.map((b) => ({ value: b.id, label: b.name }))}
            required
          />
        </div>

        {/* Date and Timing */}
        <div className="p-3.5 bg-[#F8FAFC] rounded-[14px] border border-[#E2E8F0] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#1E293B] flex items-center gap-1.5">
              <CalendarDays className="w-4 h-4 text-[#582F8E]" />
              <span>تاريخ وتوقيت الحفل والتجهيزات</span>
            </span>
            <span className="text-[10px] text-[#582F8E] font-bold">
              مدة العرض الفعلي: {durationHours} ساعات
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="تاريخ الزفاف / المناسبة *"
              type="date"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              required
            />
            <Input
              label="وقت بدء العرض *"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
            />
            <Input
              label="وقت انتهاء العرض *"
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              required
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-[#475569] bg-white p-2.5 rounded-[10px] border border-[#E2E8F0]">
            <div>
              <span className="text-[#64748B]">بدء تجهيز الصوت (Buffer {setupMinutes}د):</span>{' '}
              <span className="font-bold text-[#1E293B]">{setupStartTime}</span>
            </div>
            <div>
              <span className="text-[#64748B]">انتهاء الفك والتحميل (Buffer {teardownMinutes}د):</span>{' '}
              <span className="font-bold text-[#1E293B]">{teardownEndTime}</span>
            </div>
          </div>
        </div>

        {/* DJ Selection & Package Selection */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#1E293B] mb-1">
              اختيار الفنان أو فريق الدي جي *
            </label>
            <select
              value={djId}
              onChange={(e) => setDjId(e.target.value)}
              className="w-full h-10 px-3 rounded-[10px] border border-[#E2E8F0] bg-white text-xs font-semibold text-[#1E293B] focus:border-[#582F8E] focus:outline-hidden"
              required
            >
              {djs.map((d) => (
                <option key={d.id} value={d.id} disabled={!d.active}>
                  {d.displayName || d.name} {d.isTeam ? '(طاقم كامل)' : ''} {!d.active ? '(غير متاح)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1E293B] mb-1">
              باقة العرض الأساسية
            </label>
            <select
              value={packageId}
              onChange={(e) => setPackageId(e.target.value)}
              className="w-full h-10 px-3 rounded-[10px] border border-[#E2E8F0] bg-white text-xs font-semibold text-[#1E293B] focus:border-[#582F8E] focus:outline-hidden"
            >
              <option value="">-- بدون باقة محددة (حساب مخصص) --</option>
              {packages.map((pkg) => (
                <option key={pkg.id} value={pkg.id}>
                  {pkg.name} ({pkg.basePrice.toLocaleString()} {currency} - {pkg.durationHours}س)
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* MC Selection */}
        <div className="p-3 bg-[#F8FAFC] rounded-[12px] border border-[#E2E8F0] space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Mic className="w-4 h-4 text-[#582F8E]" />
              <span className="font-bold text-[#1E293B]">مقدم الحفل والفقرات (MC / Host)</span>
            </div>
            <label className="flex items-center gap-2 cursor-pointer font-bold text-[#582F8E]">
              <input
                type="checkbox"
                checked={mcIncluded}
                onChange={(e) => setMcIncluded(e.target.checked)}
                className="rounded text-[#582F8E] focus:ring-[#582F8E]"
              />
              <span>تضمين مقدم فقرات</span>
            </label>
          </div>

          {mcIncluded && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#E2E8F0]">
              <Input
                label="اسم مقدم الحفل (MC Name)"
                value={mcName}
                onChange={(e) => setMcName(e.target.value)}
                placeholder="أحمد نبيل (MC Ahmed Nabil)"
              />
              <Input
                label={`رسوم إضافية لمقدم الحفل (${currency})`}
                type="number"
                min="0"
                step="500"
                value={mcFee}
                onChange={(e) => setMcFee(e.target.value)}
              />
            </div>
          )}
        </div>

        {/* Sound & Lighting Add-on Equipment */}
        <div>
          <label className="block text-xs font-semibold text-[#1E293B] mb-1.5 flex items-center gap-1.5">
            <Speaker className="w-3.5 h-3.5 text-[#582F8E]" />
            <span>معدات صوت وإضاءة إضافية مؤجرة كـ Add-ons ({selectedEquipmentIds.length})</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto p-2 bg-[#F8FAFC] rounded-[12px] border border-[#E2E8F0]">
            {equipmentList.map((eq) => {
              const isSelected = selectedEquipmentIds.includes(eq.id);
              return (
                <label
                  key={eq.id}
                  className={`flex items-center justify-between p-2 rounded-lg border cursor-pointer transition-colors text-xs ${
                    isSelected
                      ? 'bg-purple-50/70 border-purple-300'
                      : 'bg-white border-[#E2E8F0] hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleEquipment(eq.id)}
                      className="rounded text-[#582F8E] focus:ring-[#582F8E]"
                    />
                    <div className="truncate">
                      <span className="font-semibold text-[#1E293B] block truncate">{eq.name}</span>
                      <span className="text-[10px] text-[#64748B]">متاح: {eq.availableQuantity}</span>
                    </div>
                  </div>
                  <span className="font-bold text-[#582F8E] shrink-0">
                    +{eq.rentalPrice.toLocaleString()} {currency}
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Venue Information */}
        <div className="p-3.5 bg-white rounded-[12px] border border-[#E2E8F0] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#1E293B] flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#582F8E]" />
              <span>مكان الحفل والقاعة</span>
            </span>
            <label className="flex items-center gap-1.5 cursor-pointer text-xs font-semibold text-[#475569]">
              <input
                type="checkbox"
                checked={isOutdoor}
                onChange={(e) => setIsOutdoor(e.target.checked)}
                className="rounded text-[#582F8E] focus:ring-[#582F8E]"
              />
              <span>مكان مفتوح (Outdoor / Open Air)</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="اسم القاعة / الفندق / المكان *"
              value={venueName}
              onChange={(e) => setVenueName(e.target.value)}
              placeholder="قصر البارون - القاعة الملكية"
              required
            />
            <Input
              label="عنوان المكان التفصيلي"
              value={venueAddress}
              onChange={(e) => setVenueAddress(e.target.value)}
              placeholder="التجمع الخامس، القاهرة"
            />
            <Input
              label="العدد المتوقع للمعازيم"
              type="number"
              min="20"
              value={expectedGuests}
              onChange={(e) => setExpectedGuests(e.target.value)}
            />
          </div>
        </div>

        {/* Quick Song Requests */}
        <div className="p-3.5 bg-purple-50/40 rounded-[12px] border border-purple-200/60 space-y-2.5">
          <div className="flex items-center gap-1.5 font-bold text-[#582F8E]">
            <Heart className="w-4 h-4" />
            <span>الأغاني والزفات المبدئية (يمكن تعديلها لاحقاً)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <Input
              label="أغنية رقصة السلو (First Dance)"
              value={firstDanceSong}
              onChange={(e) => setFirstDanceSong(e.target.value)}
              placeholder="من أول دقيقة - إليسا"
            />
            <Input
              label="أغنية زفة الدخول"
              value={entranceSong}
              onChange={(e) => setEntranceSong(e.target.value)}
              placeholder="طلة عروس - الجسمي"
            />
            <Input
              label="أغنية تقطيع التورتة"
              value={cakeSong}
              onChange={(e) => setCakeSong(e.target.value)}
              placeholder="مبروك يا عرايسنا"
            />
          </div>
        </div>

        {/* Pricing Summary Engine */}
        <div className="p-4 bg-gradient-to-br from-purple-50 via-white to-purple-50 rounded-[14px] border border-[#582F8E]/20 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-[#1E293B]">
            <span className="flex items-center gap-1.5 text-[#582F8E]">
              <Receipt className="w-4 h-4" />
              <span>تفاصيل الحساب المالي والضريبة المعتمدة</span>
            </span>
            <span className="text-[11px] text-[#64748B]">
              {isTaxEnabled ? `ضريبة القيمة المضافة (${taxRate}%) مفعلة` : 'بدون ضريبة'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[#E2E8F0] text-xs">
            <div>
              <span className="text-[10px] text-[#64748B] block">سعر الباقة:</span>
              <span className="font-bold text-[#1E293B]">{pricing.basePrice.toLocaleString()} {currency}</span>
            </div>
            <div>
              <span className="text-[10px] text-[#64748B] block">عتاد إضافي + MC:</span>
              <span className="font-bold text-[#1E293B]">
                {(pricing.equipmentAddonsPrice + pricing.mcFee).toLocaleString()} {currency}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-[#64748B] block">الضريبة ({pricing.taxAmount > 0 ? `${taxRate}%` : '0%'}):</span>
              <span className="font-bold text-[#1E293B]">{pricing.taxAmount.toLocaleString()} {currency}</span>
            </div>
            <div>
              <span className="text-[10px] text-[#582F8E] block font-bold">الإجمالي النهائي:</span>
              <span className="font-black text-[#582F8E] text-sm">{pricing.totalAmount.toLocaleString()} {currency}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#E2E8F0]">
            <Input
              label={`قيمة الخصم التجاري (${currency})`}
              type="number"
              min="0"
              value={discountAmount}
              onChange={(e) => setDiscountAmount(e.target.value)}
            />
            <Input
              label={`العربون / الدفعة المقدمة المحصلة فوراً (${currency}) *`}
              type="number"
              min="0"
              value={depositAmount}
              onChange={(e) => setDepositAmount(e.target.value)}
              required
            />
          </div>
        </div>

        <Textarea
          label="ملاحظات وشروط خاصة بالعقد"
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="شروط تشغيل الدخان، مواعيد دخول الكابلات، متطلبات الكهرباء..."
        />

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary" disabled={!availabilityCheck.isAvailable}>
            تأكيد وتسجيل حجز الدي جي
          </Button>
        </div>
      </form>
    </Modal>
  );
};
