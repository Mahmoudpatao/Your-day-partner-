import React, { useState, useEffect, useMemo } from 'react';
import {
  CalendarDays,
  Sparkles,
  User,
  Ruler,
  Clock,
  Scissors,
  CheckCircle,
  AlertTriangle,
  Receipt,
  CreditCard,
  Plus,
  ShieldAlert,
  Briefcase,
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { Suit, SuitAccessoryAddon, SuitAlterationType } from '../types';
import { suitStorage } from '../services/suitStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { Booking, Customer, Invoice, Payment, Wedding } from '../../../types';

interface SuitBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  preselectedSuit?: Suit | null;
  onBookingCreated?: () => void;
}

export const SuitBookingModal: React.FC<SuitBookingModalProps> = ({
  isOpen,
  onClose,
  preselectedSuit,
  onBookingCreated,
}) => {
  const { currentProvider, currentBusiness, currency, taxRate, isTaxEnabled, hasPermission } = useAuth();
  const canManagePricing = hasPermission('suit.manage_pricing');

  const suits = suitStorage.getSuits(currentBusiness?.id);
  const accessories = suitStorage.getAccessories(currentBusiness?.id);
  const customers = storage.getCustomers(currentProvider?.id);
  const weddings = storage.getWeddings(currentProvider?.id);
  const employees = storage.getEmployees(currentProvider?.id);

  // Form State
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [selectedWeddingId, setSelectedWeddingId] = useState('');
  const [selectedSuitId, setSelectedSuitId] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  
  // Groom Personal Measurements
  const [height, setHeight] = useState('180');
  const [weight, setWeight] = useState('78');
  const [chest, setChest] = useState('104');
  const [waist, setWaist] = useState('88');
  const [shoulder, setShoulder] = useState('46');
  const [sleeveLength, setSleeveLength] = useState('64');
  const [trouserWaist, setTrouserWaist] = useState('86');
  const [trouserLength, setTrouserLength] = useState('106');
  const [measurementsNotes, setMeasurementsNotes] = useState('');

  // Rental Dates
  const [rentalStartDate, setRentalStartDate] = useState('');
  const [rentalEndDate, setRentalEndDate] = useState('');

  // Fitting
  const [hasFitting, setHasFitting] = useState(true);
  const [fittingDate, setFittingDate] = useState('');
  const [fittingTime, setFittingTime] = useState('17:00');
  const [assignedEmployeeId, setAssignedEmployeeId] = useState('');

  // Alterations
  const [needsAlteration, setNeedsAlteration] = useState(false);
  const [alterationTypes, setAlterationTypes] = useState<SuitAlterationType[]>(['shortening', 'waist_adjustment']);
  const [alterationCost, setAlterationCost] = useState('0');
  const [alterationNotes, setAlterationNotes] = useState('');
  const [alterationDueDate, setAlterationDueDate] = useState('');

  // Accessories Add-ons
  const [selectedAccessoryIds, setSelectedAccessoryIds] = useState<string[]>([]);

  // Financials
  const [discountAmount, setDiscountAmount] = useState('0');
  const [initialPaymentAmount, setInitialPaymentAmount] = useState('3000');
  const [notes, setNotes] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Reset or initialize
  useEffect(() => {
    if (isOpen) {
      setErrorMessage('');
      setSuccessMessage('');
      if (customers.length > 0 && !selectedCustomerId) {
        setSelectedCustomerId(customers[0].id);
      }
      if (preselectedSuit) {
        setSelectedSuitId(preselectedSuit.id);
        setSelectedSize(preselectedSuit.standardSizes[0] || '50');
      } else if (suits.length > 0 && !selectedSuitId) {
        setSelectedSuitId(suits[0].id);
        setSelectedSize(suits[0].standardSizes[0] || '50');
      }

      // Default dates (e.g. 2 weeks from now)
      const now = new Date();
      const nextWeek = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
      const returnDate = new Date(now.getTime() + 18 * 24 * 60 * 60 * 1000);
      const fitDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

      const toYMD = (d: Date) => d.toISOString().split('T')[0];
      setRentalStartDate(toYMD(nextWeek));
      setRentalEndDate(toYMD(returnDate));
      setFittingDate(toYMD(fitDate));
      setAlterationDueDate(toYMD(new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000)));
    }
  }, [isOpen, preselectedSuit, suits, customers]);

  const selectedSuit = suits.find((s) => s.id === selectedSuitId);

  // When selected customer changes, auto-link wedding
  useEffect(() => {
    if (selectedCustomerId) {
      const custWeddings = weddings.filter((w) => w.customerId === selectedCustomerId);
      if (custWeddings.length > 0) {
        setSelectedWeddingId(custWeddings[0].id);
        if (custWeddings[0].weddingDate) {
          const wDate = new Date(custWeddings[0].weddingDate);
          const start = new Date(wDate.getTime() - 2 * 24 * 60 * 60 * 1000);
          const end = new Date(wDate.getTime() + 2 * 24 * 60 * 60 * 1000);
          setRentalStartDate(start.toISOString().split('T')[0]);
          setRentalEndDate(end.toISOString().split('T')[0]);
        }
      } else {
        setSelectedWeddingId('');
      }
    }
  }, [selectedCustomerId, weddings]);

  // When suit changes, update size options
  useEffect(() => {
    if (selectedSuit) {
      if (!selectedSuit.standardSizes.includes(selectedSize)) {
        setSelectedSize(selectedSuit.standardSizes[0] || '50');
      }
      if (selectedSuit.measurements) {
        if (selectedSuit.measurements.chest) setChest(selectedSuit.measurements.chest.toString());
        if (selectedSuit.measurements.waist) setWaist(selectedSuit.measurements.waist.toString());
        if (selectedSuit.measurements.shoulder) setShoulder(selectedSuit.measurements.shoulder.toString());
        if (selectedSuit.measurements.sleeveLength) setSleeveLength(selectedSuit.measurements.sleeveLength.toString());
        if (selectedSuit.measurements.trouserWaist) setTrouserWaist(selectedSuit.measurements.trouserWaist.toString());
        if (selectedSuit.measurements.trouserLength) setTrouserLength(selectedSuit.measurements.trouserLength.toString());
      }
    }
  }, [selectedSuit]);

  // Pricing Calculation via Engine
  const pricing = useMemo(() => {
    if (!selectedSuit) {
      return {
        basePrice: 0,
        accessoriesTotal: 0,
        alterationCost: 0,
        subtotalBeforeDiscount: 0,
        discount: 0,
        subtotal: 0,
        taxAmount: 0,
        totalAmount: 0,
        depositAmount: 0,
      };
    }

    const effectiveDiscount = canManagePricing ? (Number(discountAmount) || 0) : 0;
    return suitStorage.calculatePricing({
      suitId: selectedSuit.id,
      accessoryIds: selectedAccessoryIds,
      alterationCost: needsAlteration ? Number(alterationCost) || 0 : 0,
      discountAmount: effectiveDiscount,
      taxRate: taxRate || 0,
      isTaxEnabled: isTaxEnabled,
    });
  }, [
    selectedSuit,
    selectedAccessoryIds,
    needsAlteration,
    alterationCost,
    discountAmount,
    taxRate,
    isTaxEnabled,
    canManagePricing,
  ]);

  // Real-time Availability Check
  const availabilityCheck = useMemo(() => {
    if (!selectedSuitId || !rentalStartDate || !rentalEndDate) {
      return { isAvailable: true };
    }
    return suitStorage.checkSuitAvailability(selectedSuitId, rentalStartDate, rentalEndDate);
  }, [selectedSuitId, rentalStartDate, rentalEndDate]);

  const toggleAccessory = (id: string) => {
    setSelectedAccessoryIds((prev) =>
      prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]
    );
  };

  const toggleAlterationType = (type: SuitAlterationType) => {
    setAlterationTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!hasPermission('suit.manage_bookings') && !hasPermission('manage_bookings')) {
      setErrorMessage('غير مصرح لك بإنشاء أو تأكيد حجوزات بدلات العريس (المطلوب: suit.manage_bookings).');
      return;
    }

    if (!canManagePricing && Number(discountAmount) > 0) {
      setErrorMessage('غير مصرح لك بتطبيق خصومات على حجوزات البدلات (صلاحية suit.manage_pricing مطلوبة).');
      return;
    }

    if (!currentBusiness?.id || !currentProvider?.id) {
      setErrorMessage('سياق المنشأة والمزود غير محدد، يرجى اختيار المنشأة أولاً.');
      return;
    }

    if (!selectedCustomerId || !selectedSuit || !rentalStartDate || !rentalEndDate) {
      setErrorMessage('يرجى اختيار العميل، البدلة، وتحديد فترة الإيجار (تاريخ الاستلام وتاريخ الإعادة).');
      return;
    }

    if (assignedEmployeeId) {
      const emp = storage.getEmployeeById(assignedEmployeeId);
      if (emp && emp.status === 'on_leave') {
        setErrorMessage(`الموظف المختار (${emp.name}) في وضع إجازة رسمية، لا يمكن إسناد العمل له.`);
        return;
      }
      if (emp && emp.status === 'inactive') {
        setErrorMessage(`الموظف المختار (${emp.name}) غير نشط بالنظام.`);
        return;
      }
    }

    if (!availabilityCheck.isAvailable) {
      setErrorMessage(availabilityCheck.conflictReason || 'البدلة غير متاحة خلال فترة الإيجار المحددة.');
      return;
    }

    const bookingId = 'bk_' + Date.now();
    const bookingNumber = 'BK-ST-' + Math.floor(1000 + Math.random() * 9000);
    const invoiceId = 'inv_' + Date.now();
    const invoiceNumber = 'INV-ST-' + Math.floor(1000 + Math.random() * 9000);

    const paidNow = Math.min(Number(initialPaymentAmount) || 0, pricing.totalAmount);
    const paymentStatus = paidNow >= pricing.totalAmount ? 'paid' : paidNow > 0 ? 'partial' : 'unpaid';

    // Build accessories list
    const chosenAccessories = selectedAccessoryIds
      .map((id) => accessories.find((a) => a.id === id))
      .filter((a): a is SuitAccessoryAddon => !!a)
      .map((a) => ({
        id: a.id,
        name: a.name,
        category: a.category,
        price: a.rentalPrice,
      }));

    // Create Core Booking with suitDetails
    const newBooking: Booking = {
      id: bookingId,
      bookingNumber,
      providerId: currentProvider.id,
      businessId: currentBusiness.id,
      branchId: selectedSuit.branchId,
      customerId: selectedCustomerId,
      weddingId: selectedWeddingId || undefined,
      serviceIds: [selectedSuit.id, ...selectedAccessoryIds],
      bookingDate: new Date().toISOString().split('T')[0],
      eventDate: rentalStartDate,
      startTime: '11:00',
      endTime: '21:00',
      totalAmount: pricing.totalAmount,
      depositAmount: pricing.depositAmount,
      paidAmount: paidNow,
      status: 'confirmed',
      paymentStatus,
      notes: notes || `حجز بدلة عريس ${selectedSuit.name} (${selectedSuit.code})`,
      suitDetails: {
        suitId: selectedSuit.id,
        suitName: selectedSuit.name,
        suitCode: selectedSuit.code,
        selectedSize: selectedSize || '50',
        measurements: {
          height: Number(height) || undefined,
          weight: Number(weight) || undefined,
          chest: Number(chest) || undefined,
          waist: Number(waist) || undefined,
          shoulder: Number(shoulder) || undefined,
          sleeveLength: Number(sleeveLength) || undefined,
          trouserWaist: Number(trouserWaist) || undefined,
          trouserLength: Number(trouserLength) || undefined,
          notes: measurementsNotes,
        },
        rentalStartDate,
        rentalEndDate,
        expectedReturnDate: rentalEndDate,
        fittingAppointmentDates: hasFitting && fittingDate ? [fittingDate] : [],
        alterationCost: needsAlteration ? Number(alterationCost) || 0 : 0,
        alterationsDetails: needsAlteration
          ? {
              types: alterationTypes,
              description: alterationNotes || 'تعديلات قياسات بدلة العريس',
              cost: Number(alterationCost) || 0,
              assignedEmployeeId: assignedEmployeeId || employees[0]?.id || 'usr_employee_1',
              dueDate: alterationDueDate || rentalStartDate,
            }
          : undefined,
        selectedAccessories: chosenAccessories,
        depositAmount: pricing.depositAmount,
        depositRefundStatus: 'pending',
        returnStatus: 'pending_return',
      },
      createdAt: new Date().toISOString(),
    };

    try {
      // 1. Transactional check at storage-level
      storage.saveBooking(newBooking);

      // 2. Create Core Invoice
      const newInvoice: Invoice = {
        id: invoiceId,
        invoiceNumber,
        providerId: currentProvider.id,
        businessId: currentBusiness.id,
        branchId: selectedSuit.branchId,
        customerId: selectedCustomerId,
        bookingId,
        issueDate: new Date().toISOString().split('T')[0],
        dueDate: rentalStartDate,
        items: [
          {
            id: 'item_suit',
            description: `إيجار بدلة عريس [${selectedSuit.name}] - مقاس ${selectedSize}`,
            type: 'service',
            quantity: 1,
            unitPrice: pricing.basePrice,
            total: pricing.basePrice,
          },
          ...(needsAlteration && Number(alterationCost) > 0
            ? [
                {
                  id: 'item_alt',
                  description: `تعديلات وخياطة خاصة للبدلة: ${alterationTypes.join(', ')}`,
                  type: 'service' as const,
                  quantity: 1,
                  unitPrice: Number(alterationCost),
                  total: Number(alterationCost),
                },
              ]
            : []),
          ...chosenAccessories.map((acc) => ({
            id: 'item_' + acc.id,
            description: `ملحق بدلة: ${acc.name}`,
            type: 'service' as const,
            quantity: 1,
            unitPrice: acc.price,
            total: acc.price,
          })),
        ],
        subtotal: pricing.subtotal,
        taxRateApplied: isTaxEnabled ? taxRate : 0,
        taxAmount: pricing.taxAmount,
        discountAmount: pricing.discount,
        totalAmount: pricing.totalAmount,
        paidAmount: paidNow,
        currency: currency,
        status: paidNow >= pricing.totalAmount ? 'paid' : paidNow > 0 ? 'partially_paid' : 'issued',
        notes: `عقد إيجار بدلة عريس ${selectedSuit.name}. التأمين المسترد المنفصل: ${pricing.depositAmount} ${currency}`,
        createdAt: new Date().toISOString(),
      };
      storage.saveInvoice(newInvoice);

      // 3. Record Initial Payment if paidNow > 0
      if (paidNow > 0) {
        const newPayment: Payment = {
          id: 'pay_' + Date.now(),
          paymentNumber: 'REC-ST-' + Math.floor(1000 + Math.random() * 9000),
          providerId: currentProvider.id,
          businessId: currentBusiness.id,
          branchId: selectedSuit.branchId,
          customerId: selectedCustomerId,
          bookingId,
          invoiceId,
          amount: paidNow,
          currency: currency,
          paymentDate: new Date().toISOString().split('T')[0],
          paymentMethod: 'electronic_wallet',
          paymentProviderName: 'إنستاباي / كاش المحل',
          recordedByEmployeeId: employees[0]?.id || 'usr_employee_1',
          status: 'successful',
          notes: 'دفعة مقدمة / عربون تعاقد إيجار بدلة العريس',
        };
        storage.savePayment(newPayment);
      }

      // 4. Schedule fitting in SuitStorage if requested
      if (hasFitting && fittingDate) {
        suitStorage.saveFitting({
          id: 'fit_' + Date.now(),
          businessId: currentBusiness.id,
          branchId: selectedSuit.branchId,
          customerId: selectedCustomerId,
          weddingId: selectedWeddingId || undefined,
          suitId: selectedSuit.id,
          bookingId,
          fittingDate,
          fittingTime,
          fittingStage: 'first_trial',
          measurements: {
            height: Number(height) || undefined,
            weight: Number(weight) || undefined,
            chest: Number(chest) || undefined,
            waist: Number(waist) || undefined,
            shoulder: Number(shoulder) || undefined,
            sleeveLength: Number(sleeveLength) || undefined,
            trouserWaist: Number(trouserWaist) || undefined,
            trouserLength: Number(trouserLength) || undefined,
            notes: measurementsNotes,
          },
          fittingNotes: `بروفة قياس وتجربة للبدلة [${selectedSuit.name}]`,
          status: 'confirmed',
          assignedEmployeeId: assignedEmployeeId || employees[0]?.id || 'usr_employee_1',
          createdAt: new Date().toISOString(),
        });
      }

      // 5. Create Alteration task if requested
      if (needsAlteration) {
        suitStorage.saveAlteration({
          id: 'alt_' + Date.now(),
          businessId: currentBusiness.id,
          branchId: selectedSuit.branchId,
          suitId: selectedSuit.id,
          customerId: selectedCustomerId,
          bookingId,
          types: alterationTypes,
          description: alterationNotes || 'تعديل مقاسات بدلة العريس',
          estimatedCost: Number(alterationCost) || 0,
          status: 'requested',
          assignedEmployeeId: assignedEmployeeId || employees[0]?.id || 'usr_employee_1',
          dueDate: alterationDueDate || rentalStartDate,
          createdAt: new Date().toISOString(),
        });
      }

      setSuccessMessage(`تم إنشاء وتأكيد حجز بدلة العريس بنجاح! رقم العقد: [${bookingNumber}]`);
      setTimeout(() => {
        if (onBookingCreated) onBookingCreated();
        onClose();
      }, 1200);
    } catch (err: any) {
      setErrorMessage(err.message || 'حدث خطأ أثناء حفظ الحجز في التخزين المركزي.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="حجز وتعاقد بدلة عريس جديدة"
      subtitle="إدارة دورة إيجار البدلة، المقاسات، البروفات، التعديلات، والفواتير المركزية"
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-6 text-xs text-[#1E293B]">
        {errorMessage && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-[10px] text-rose-800 font-semibold flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-[10px] text-emerald-800 font-semibold flex items-center gap-2">
            <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Step 1: Customer & Wedding Selection */}
        <div className="space-y-3">
          <div className="flex items-center gap-1.5 text-sm font-bold text-[#1E293B]">
            <User className="w-4 h-4 text-[#582F8E]" />
            <span>بيانات العريس والزفاف (الكيانات المركزية المشتركة)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="العريس / العميل *"
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(e.target.value)}
              options={customers.map((c) => ({
                value: c.id,
                label: `${c.name} (${c.phone})`,
              }))}
              required
            />

            <Select
              label="العرس / المناسبة المرتبطة"
              value={selectedWeddingId}
              onChange={(e) => setSelectedWeddingId(e.target.value)}
              options={[
                { value: '', label: 'بدون ربط بمناسبة محددة' },
                ...weddings
                  .filter((w) => !selectedCustomerId || w.customerId === selectedCustomerId)
                  .map((w) => ({
                    value: w.id,
                    label: `${w.venueName || `${w.groomName} و ${w.brideName}`} (${w.weddingDate})`,
                  })),
              ]}
            />
          </div>
        </div>

        {/* Step 2: Suit Selection & Real-Time Availability */}
        <div className="space-y-3 pt-3 border-t border-[#E2E8F0]">
          <div className="flex items-center gap-1.5 text-sm font-bold text-[#1E293B]">
            <Briefcase className="w-4 h-4 text-[#582F8E]" />
            <span>اختيار البدلة وفترة الإيجار</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="بدلة العريس المطلوبة *"
              value={selectedSuitId}
              onChange={(e) => setSelectedSuitId(e.target.value)}
              options={suits.map((s) => ({
                value: s.id,
                label: `${s.name} [${s.code}] - ${s.pricing.rentalPrice.toLocaleString()} ${currency}`,
              }))}
              required
            />

            <Select
              label="المقاس المطلوب *"
              value={selectedSize}
              onChange={(e) => setSelectedSize(e.target.value)}
              options={
                selectedSuit
                  ? selectedSuit.standardSizes.map((sz) => ({ value: sz, label: `مقاس ${sz}` }))
                  : [{ value: '50', label: 'مقاس 50' }]
              }
              required
            />
          </div>

          {/* Rental Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="تاريخ استلام البدلة من الأتيليه *"
              type="date"
              value={rentalStartDate}
              onChange={(e) => setRentalStartDate(e.target.value)}
              required
            />

            <Input
              label="تاريخ إعادة وتسليم البدلة للأتيليه *"
              type="date"
              value={rentalEndDate}
              onChange={(e) => setRentalEndDate(e.target.value)}
              required
            />
          </div>

          {/* Availability Alert */}
          {!availabilityCheck.isAvailable && (
            <div className="p-3 bg-rose-50 border border-rose-300 rounded-[10px] text-rose-800 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block">تضارب في مواعيد الإيجار (غير متاح):</span>
                <p className="text-[11px] leading-relaxed mt-0.5">{availabilityCheck.conflictReason}</p>
              </div>
            </div>
          )}

          {availabilityCheck.isAvailable && selectedSuitId && rentalStartDate && (
            <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-[10px] text-emerald-800 flex items-center gap-2 text-[11px] font-semibold">
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>البدلة متاحة تماماً للحجز خلال الفترة المحددة ولا يوجد أي تضارب.</span>
            </div>
          )}
        </div>

        {/* Step 3: Groom Personal Measurements */}
        <div className="space-y-3 pt-3 border-t border-[#E2E8F0]">
          <div className="flex items-center gap-1.5 text-sm font-bold text-[#1E293B]">
            <Ruler className="w-4 h-4 text-[#582F8E]" />
            <span>قياسات العريس الشخصية (لضمان تطابق المقاس بدقة)</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Input
              label="الطول (Height cm)"
              type="number"
              value={height}
              onChange={(e) => setHeight(e.target.value)}
              placeholder="180"
            />
            <Input
              label="الوزن (Weight kg)"
              type="number"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              placeholder="78"
            />
            <Input
              label="محيط الصدر (Chest cm)"
              type="number"
              value={chest}
              onChange={(e) => setChest(e.target.value)}
              placeholder="104"
            />
            <Input
              label="محيط الخصر (Waist cm)"
              type="number"
              value={waist}
              onChange={(e) => setWaist(e.target.value)}
              placeholder="88"
            />
            <Input
              label="عرض الأكتاف (Shoulder cm)"
              type="number"
              value={shoulder}
              onChange={(e) => setShoulder(e.target.value)}
              placeholder="46"
            />
            <Input
              label="طول الكم (Sleeve cm)"
              type="number"
              value={sleeveLength}
              onChange={(e) => setSleeveLength(e.target.value)}
              placeholder="64"
            />
            <Input
              label="خصر البنطلون (Trouser Waist)"
              type="number"
              value={trouserWaist}
              onChange={(e) => setTrouserWaist(e.target.value)}
              placeholder="86"
            />
            <Input
              label="طول البنطلون (Trouser Length)"
              type="number"
              value={trouserLength}
              onChange={(e) => setTrouserLength(e.target.value)}
              placeholder="106"
            />
          </div>

          <Input
            label="ملاحظات القياس والقوام"
            value={measurementsNotes}
            onChange={(e) => setMeasurementsNotes(e.target.value)}
            placeholder="مثال: يفضل تقصير البنطلون 2 سم فوق الحذاء مباشرة"
          />
        </div>

        {/* Step 4: Fitting Schedule & Alterations */}
        <div className="space-y-3 pt-3 border-t border-[#E2E8F0]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-sm font-bold text-[#1E293B]">
              <Clock className="w-4 h-4 text-[#582F8E]" />
              <span>موعد بروفة التجربة وتعديلات الخياطة</span>
            </div>
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold">
              <input
                type="checkbox"
                checked={hasFitting}
                onChange={(e) => setHasFitting(e.target.checked)}
                className="w-4 h-4 text-[#582F8E] rounded focus:ring-purple-400"
              />
              <span>تحديد موعد بروفة قياس للعريس</span>
            </label>
          </div>

          {hasFitting && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-[#F8FAFC] rounded-[12px] border border-[#E2E8F0]">
              <Input
                label="تاريخ البروفة"
                type="date"
                value={fittingDate}
                onChange={(e) => setFittingDate(e.target.value)}
              />
              <Input
                label="وقت البروفة"
                type="time"
                value={fittingTime}
                onChange={(e) => setFittingTime(e.target.value)}
              />
              <Select
                label="الموظف / الترزي المسؤول"
                value={assignedEmployeeId}
                onChange={(e) => setAssignedEmployeeId(e.target.value)}
                options={employees.map((emp) => ({ value: emp.id, label: emp.name }))}
              />
            </div>
          )}

          {/* Alterations */}
          <div className="pt-2">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold mb-2">
              <input
                type="checkbox"
                checked={needsAlteration}
                onChange={(e) => setNeedsAlteration(e.target.checked)}
                className="w-4 h-4 text-[#582F8E] rounded focus:ring-purple-400"
              />
              <Scissors className="w-3.5 h-3.5 text-[#582F8E]" />
              <span>تتطلب البدلة أعمال خياطة وتعديل خاصة إضافية</span>
            </label>

            {needsAlteration && (
              <div className="p-3 bg-purple-50/50 rounded-[12px] border border-purple-100 space-y-3">
                <div>
                  <span className="text-[11px] font-bold text-[#1E293B] block mb-1.5">
                    أنواع التعديل المطلوبة:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { type: 'shortening' as SuitAlterationType, label: 'تقصير البنطلون / الجاكيت' },
                      { type: 'waist_adjustment' as SuitAlterationType, label: 'تضييق / توسيع خصر البنطلون' },
                      { type: 'sleeve_adjustment' as SuitAlterationType, label: 'تعديل طول الأكمام' },
                      { type: 'jacket_adjustment' as SuitAlterationType, label: 'تجسيم الجاكيت والأكتاف' },
                      { type: 'vest_adjustment' as SuitAlterationType, label: 'تعديل مقاس الصدرية' },
                      { type: 'buttons_zipper' as SuitAlterationType, label: 'أزرار وسحاب' },
                      { type: 'other' as SuitAlterationType, label: 'تعديل كوتور خاص' },
                    ].map((alt) => {
                      const isSel = alterationTypes.includes(alt.type);
                      return (
                        <button
                          type="button"
                          key={alt.type}
                          onClick={() => toggleAlterationType(alt.type)}
                          className={`px-2.5 py-1 rounded-[8px] text-[11px] font-semibold transition-all cursor-pointer ${
                            isSel
                              ? 'bg-[#582F8E] text-white'
                              : 'bg-white text-[#64748B] border border-[#E2E8F0]'
                          }`}
                        >
                          {alt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label={`تكلفة التعديلات الإضافية (${currency})`}
                    type="number"
                    value={alterationCost}
                    onChange={(e) => setAlterationCost(e.target.value)}
                    placeholder="0"
                  />
                  <Input
                    label="موعد تسليم التعديل من الخياط"
                    type="date"
                    value={alterationDueDate}
                    onChange={(e) => setAlterationDueDate(e.target.value)}
                  />
                </div>

                <Input
                  label="تفاصيل وملاحظات التعديل"
                  value={alterationNotes}
                  onChange={(e) => setAlterationNotes(e.target.value)}
                  placeholder="مثال: تقصير بنطلون 2 سم وتجسيم خصر الجاكيت 1.5 سم"
                />
              </div>
            )}
          </div>
        </div>

        {/* Step 5: Accessories Add-ons */}
        <div className="space-y-3 pt-3 border-t border-[#E2E8F0]">
          <div className="flex items-center gap-1.5 text-sm font-bold text-[#1E293B]">
            <Sparkles className="w-4 h-4 text-[#582F8E]" />
            <span>إكسسوارات وملحقات البدلة (اختياري)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {accessories.map((acc) => {
              const isChecked = selectedAccessoryIds.includes(acc.id);
              return (
                <div
                  key={acc.id}
                  onClick={() => toggleAccessory(acc.id)}
                  className={`p-3 rounded-[12px] border transition-all cursor-pointer flex items-center justify-between ${
                    isChecked
                      ? 'bg-purple-50/80 border-[#582F8E]'
                      : 'bg-white border-[#E2E8F0] hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => {}}
                      className="w-4 h-4 text-[#582F8E] rounded focus:ring-purple-400"
                    />
                    <div>
                      <span className="font-bold text-xs text-[#1E293B] block">{acc.name}</span>
                      <span className="text-[10px] text-[#64748B]">{acc.description}</span>
                    </div>
                  </div>
                  <span className="font-bold text-xs text-[#582F8E] shrink-0">
                    {acc.isIncluded ? 'مشمول مجاناً' : `+ ${acc.rentalPrice.toLocaleString()} ${currency}`}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Step 6: Pricing, Discounts & Core Payment */}
        <div className="space-y-3 pt-3 border-t border-[#E2E8F0] bg-slate-50 p-4 rounded-[14px]">
          <div className="flex items-center gap-1.5 text-sm font-bold text-[#1E293B]">
            <Receipt className="w-4 h-4 text-[#582F8E]" />
            <span>الحسابات المالية وسند القبض الأولي</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label={`مبلغ الخصم إن وجد (${currency}) - يخصم قبل الضريبة`}
              type="number"
              value={canManagePricing ? discountAmount : ''}
              onChange={(e) => {
                if (canManagePricing) setDiscountAmount(e.target.value);
              }}
              disabled={!canManagePricing}
              placeholder={canManagePricing ? '0' : 'غير مصرح بتطبيق خصم (suit.manage_pricing)'}
            />
            <Input
              label={`الدفعة المقدمة المسددة الآن (${currency})`}
              type="number"
              value={initialPaymentAmount}
              onChange={(e) => setInitialPaymentAmount(e.target.value)}
              placeholder="3000"
            />
          </div>

          {/* Pricing Breakdown Summary */}
          <div className="pt-2 border-t border-[#E2E8F0] space-y-1.5 text-xs">
            <div className="flex justify-between text-[#64748B]">
              <span>إيجار البدلة الأساسي:</span>
              <span>{pricing.basePrice.toLocaleString()} {currency}</span>
            </div>
            {pricing.accessoriesTotal > 0 && (
              <div className="flex justify-between text-[#64748B]">
                <span>إجمالي الإكسسوارات الإضافية:</span>
                <span>+ {pricing.accessoriesTotal.toLocaleString()} {currency}</span>
              </div>
            )}
            {pricing.alterationCost > 0 && (
              <div className="flex justify-between text-[#64748B]">
                <span>تكلفة التعديلات والخياطة:</span>
                <span>+ {pricing.alterationCost.toLocaleString()} {currency}</span>
              </div>
            )}
            {pricing.discount > 0 && (
              <div className="flex justify-between text-emerald-600 font-medium">
                <span>الخصم المطبق:</span>
                <span>- {pricing.discount.toLocaleString()} {currency}</span>
              </div>
            )}
            {isTaxEnabled && (
              <div className="flex justify-between text-[#64748B]">
                <span>ضريبة القيمة المضافة ({taxRate}%):</span>
                <span>+ {pricing.taxAmount.toLocaleString()} {currency}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-extrabold text-[#1E293B] pt-2 border-t border-[#E2E8F0]">
              <span>إجمالي قيمة عقد الإيجار:</span>
              <span className="text-[#582F8E]">{pricing.totalAmount.toLocaleString()} {currency}</span>
            </div>
            <div className="flex justify-between text-[11px] text-[#64748B] pt-1">
              <span>التأمين المسترد (Security Deposit - منفصل عن الإيراد):</span>
              <span className="font-bold text-amber-700">{pricing.depositAmount.toLocaleString()} {currency}</span>
            </div>
          </div>
        </div>

        {/* Footer Notes & Submit */}
        <div className="space-y-3">
          <Textarea
            label="ملاحظات الحجز والعقد"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="ملاحظات تسليم البدلة، تعليمات العريس، أو أي شروط خاصة..."
            rows={2}
          />

          <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-end gap-2">
            <Button variant="outline" type="button" onClick={onClose}>
              إلغاء
            </Button>
            <Button
              variant="primary"
              type="submit"
              disabled={!availabilityCheck.isAvailable}
              icon={<CheckCircle className="w-4 h-4" />}
            >
              تأكيد وإنشاء حجز البدلة
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
