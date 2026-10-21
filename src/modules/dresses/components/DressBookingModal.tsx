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
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { Dress, DressAccessoryAddon, AlterationType } from '../types';
import { dressStorage } from '../services/dressStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { Booking, Customer, Invoice, Payment, Wedding } from '../../../types';

interface DressBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  preselectedDress?: Dress | null;
  onBookingCreated?: () => void;
}

export const DressBookingModal: React.FC<DressBookingModalProps> = ({
  isOpen,
  onClose,
  preselectedDress,
  onBookingCreated,
}) => {
  const { currentProvider, currentBusiness, currency, taxRate, isTaxEnabled, hasPermission } = useAuth();

  const dresses = dressStorage.getDresses(currentBusiness?.id);
  const accessories = dressStorage.getAccessories(currentBusiness?.id);
  const customers = storage.getCustomers(currentProvider?.id);
  const weddings = storage.getWeddings(currentProvider?.id);
  const employees = storage.getEmployees(currentProvider?.id);

  // Form State
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [selectedWeddingId, setSelectedWeddingId] = useState('');
  const [selectedDressId, setSelectedDressId] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [isCustomFit, setIsCustomFit] = useState(false);
  const [customBust, setCustomBust] = useState('');
  const [customWaist, setCustomWaist] = useState('');
  const [customHips, setCustomHips] = useState('');
  const [customLength, setCustomLength] = useState('');

  // Rental Dates
  const [rentalStartDate, setRentalStartDate] = useState('');
  const [rentalEndDate, setRentalEndDate] = useState('');

  // Fitting
  const [hasFitting, setHasFitting] = useState(true);
  const [fittingDate, setFittingDate] = useState('');
  const [fittingTime, setFittingTime] = useState('16:00');
  const [assignedEmployeeId, setAssignedEmployeeId] = useState('');

  // Alterations
  const [needsAlteration, setNeedsAlteration] = useState(false);
  const [alterationTypes, setAlterationTypes] = useState<AlterationType[]>(['waist', 'length']);
  const [alterationCost, setAlterationCost] = useState('0');
  const [alterationNotes, setAlterationNotes] = useState('');
  const [alterationDueDate, setAlterationDueDate] = useState('');

  // Accessories Add-ons
  const [selectedAccessoryIds, setSelectedAccessoryIds] = useState<string[]>([]);

  // Financials
  const [discountAmount, setDiscountAmount] = useState('0');
  const [initialPaymentAmount, setInitialPaymentAmount] = useState('5000');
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
      if (preselectedDress) {
        setSelectedDressId(preselectedDress.id);
        setSelectedSize(preselectedDress.standardSizes[0] || '38');
        setIsCustomFit(preselectedDress.isCustomFit);
      } else if (dresses.length > 0 && !selectedDressId) {
        setSelectedDressId(dresses[0].id);
        setSelectedSize(dresses[0].standardSizes[0] || '38');
        setIsCustomFit(dresses[0].isCustomFit);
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
  }, [isOpen, preselectedDress, dresses, customers]);

  const selectedDress = dresses.find((d) => d.id === selectedDressId);

  // When selected customer changes, auto-link wedding
  useEffect(() => {
    if (selectedCustomerId) {
      const custWeddings = weddings.filter((w) => w.customerId === selectedCustomerId);
      if (custWeddings.length > 0) {
        setSelectedWeddingId(custWeddings[0].id);
        if (custWeddings[0].weddingDate) {
          // calculate rental start 2 days before wedding, return 2 days after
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

  // When dress changes, update size options
  useEffect(() => {
    if (selectedDress) {
      if (selectedDress.standardSizes.length > 0 && !selectedDress.standardSizes.includes(selectedSize)) {
        setSelectedSize(selectedDress.standardSizes[0]);
      }
      setIsCustomFit(selectedDress.isCustomFit);
      if (selectedDress.measurements) {
        setCustomBust(selectedDress.measurements.bust?.toString() || '');
        setCustomWaist(selectedDress.measurements.waist?.toString() || '');
        setCustomHips(selectedDress.measurements.hips?.toString() || '');
        setCustomLength(selectedDress.measurements.length?.toString() || '');
      }
    }
  }, [selectedDressId, selectedDress]);

  // Pricing calculation
  const pricing = useMemo(() => {
    if (!selectedDress) {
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

    return dressStorage.calculatePricing({
      dressId: selectedDress.id,
      accessoryIds: selectedAccessoryIds,
      alterationCost: needsAlteration ? Number(alterationCost) || 0 : 0,
      discountAmount: Number(discountAmount) || 0,
      taxRate: taxRate || 0,
      isTaxEnabled: isTaxEnabled,
    });
  }, [
    selectedDress,
    selectedAccessoryIds,
    needsAlteration,
    alterationCost,
    discountAmount,
    taxRate,
    isTaxEnabled,
  ]);

  // Real-time Availability Check
  const availabilityCheck = useMemo(() => {
    if (!selectedDressId || !rentalStartDate || !rentalEndDate) {
      return { isAvailable: true };
    }
    return dressStorage.checkDressAvailability(selectedDressId, rentalStartDate, rentalEndDate);
  }, [selectedDressId, rentalStartDate, rentalEndDate]);

  const toggleAccessory = (id: string) => {
    setSelectedAccessoryIds((prev) =>
      prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]
    );
  };

  const toggleAlterationType = (type: AlterationType) => {
    setAlterationTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!hasPermission('dress.manage_bookings') && !hasPermission('manage_bookings')) {
      setErrorMessage('غير مصرح لك بإنشاء أو تأكيد حجوزات فساتين الزفاف (المطلوب: dress.manage_bookings).');
      return;
    }

    if (!selectedCustomerId || !selectedDress || !rentalStartDate || !rentalEndDate) {
      setErrorMessage('يرجى اختيار العميل، الفستان، وتحديد فترة الإيجار (تاريخ الاستلام وتاريخ الإعادة).');
      return;
    }

    if (!availabilityCheck.isAvailable) {
      setErrorMessage(availabilityCheck.conflictReason || 'الفستان غير متاح خلال فترة الإيجار المحددة.');
      return;
    }

    if (!currentBusiness?.id || !currentProvider?.id) {
      setErrorMessage('سياق المنشأة أو مزود الخدمة غير متوفر. لا يمكن إتمام الحجز.');
      return;
    }

    const bookingId = 'bk_' + Date.now();
    const bookingNumber = 'BK-DR-' + Math.floor(1000 + Math.random() * 9000);
    const invoiceId = 'inv_' + Date.now();
    const invoiceNumber = 'INV-DR-' + Math.floor(1000 + Math.random() * 9000);

    const paidNow = Math.min(Number(initialPaymentAmount) || 0, pricing.totalAmount);
    const paymentStatus = paidNow >= pricing.totalAmount ? 'paid' : paidNow > 0 ? 'partial' : 'unpaid';

    // Build accessories list
    const chosenAccessories = selectedAccessoryIds
      .map((id) => accessories.find((a) => a.id === id))
      .filter((a): a is DressAccessoryAddon => !!a)
      .map((a) => ({
        id: a.id,
        name: a.name,
        category: a.category,
        price: a.rentalPrice,
      }));

    // Create Core Booking with dressDetails
    const newBooking: Booking = {
      id: bookingId,
      bookingNumber,
      providerId: currentProvider.id,
      businessId: currentBusiness.id,
      branchId: selectedDress.branchId,
      customerId: selectedCustomerId,
      weddingId: selectedWeddingId || undefined,
      serviceIds: [selectedDress.id, ...selectedAccessoryIds],
      bookingDate: new Date().toISOString().split('T')[0],
      eventDate: rentalStartDate,
      startTime: '10:00',
      endTime: '20:00',
      totalAmount: pricing.totalAmount,
      depositAmount: pricing.depositAmount,
      paidAmount: paidNow,
      status: 'confirmed',
      paymentStatus,
      notes: notes || `حجز فستان زفاف ${selectedDress.name} (${selectedDress.code})`,
      dressDetails: {
        dressId: selectedDress.id,
        dressName: selectedDress.name,
        dressCode: selectedDress.code,
        selectedSize: selectedSize || '38',
        isCustomFit,
        measurements: isCustomFit
          ? {
              bust: Number(customBust) || undefined,
              waist: Number(customWaist) || undefined,
              hips: Number(customHips) || undefined,
              length: Number(customLength) || undefined,
            }
          : undefined,
        rentalStartDate,
        rentalEndDate,
        fittingAppointmentDates: hasFitting && fittingDate ? [fittingDate] : [],
        alterationCost: needsAlteration ? Number(alterationCost) || 0 : 0,
        alterationsDetails: needsAlteration
          ? {
              types: alterationTypes,
              description: alterationNotes || 'تعديلات قياسية للمقاس الخاص',
              cost: Number(alterationCost) || 0,
              assignedEmployeeId,
              dueDate: alterationDueDate,
            }
          : undefined,
        selectedAccessories: chosenAccessories,
        depositAmount: pricing.depositAmount,
        depositRefundStatus: 'pending',
        returnStatus: 'pending_return',
        expectedReturnDate: rentalEndDate,
      },
      createdAt: new Date().toISOString(),
    };

    try {
      storage.saveBooking(newBooking);

      // Create Core Invoice
      const newInvoice: Invoice = {
        id: invoiceId,
        invoiceNumber,
        providerId: currentProvider.id,
        businessId: currentBusiness.id,
        branchId: selectedDress.branchId,
        customerId: selectedCustomerId,
        bookingId,
        issueDate: new Date().toISOString().split('T')[0],
        dueDate: rentalStartDate,
        items: [
          {
            id: 'item_dress',
            description: `إيجار فستان زفاف [${selectedDress.name}] - مقاس ${selectedSize}`,
            type: 'service',
            quantity: 1,
            unitPrice: pricing.basePrice,
            total: pricing.basePrice,
          },
          ...(needsAlteration && Number(alterationCost) > 0
            ? [
                {
                  id: 'item_alt',
                  description: `تعديلات وخياطة خاصة: ${alterationTypes.join(', ')}`,
                  type: 'service' as const,
                  quantity: 1,
                  unitPrice: Number(alterationCost),
                  total: Number(alterationCost),
                },
              ]
            : []),
          ...chosenAccessories.map((acc) => ({
            id: 'item_' + acc.id,
            description: `ملحق فستان: ${acc.name}`,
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
        notes: `عقد إيجار فستان زفاف ${selectedDress.name}. التأمين المسترد: ${pricing.depositAmount} ${currency}`,
        createdAt: new Date().toISOString(),
      };
      storage.saveInvoice(newInvoice);

      // Record Initial Payment if paidNow > 0
      if (paidNow > 0) {
        const newPayment: Payment = {
          id: 'pay_' + Date.now(),
          paymentNumber: 'REC-DR-' + Math.floor(1000 + Math.random() * 9000),
          providerId: currentProvider.id,
          businessId: currentBusiness.id,
          branchId: selectedDress.branchId,
          customerId: selectedCustomerId,
          bookingId,
          invoiceId,
          amount: paidNow,
          currency: currency,
          paymentDate: new Date().toISOString().split('T')[0],
          paymentMethod: 'electronic_wallet',
          paymentProviderName: 'إنستاباي / كاش الأتيليه',
          recordedByEmployeeId: employees[0]?.id || 'usr_employee_1',
          status: 'successful',
          notes: 'دفعة مقدمة / عربون تعاقد إيجار فستان الزفاف',
        };
        storage.savePayment(newPayment);
      }

      // Schedule fitting in DressStorage if requested
      if (hasFitting && fittingDate) {
        dressStorage.saveFitting({
          id: 'fit_' + Date.now(),
          businessId: currentBusiness.id,
          branchId: selectedDress.branchId,
          customerId: selectedCustomerId,
          weddingId: selectedWeddingId || undefined,
          dressId: selectedDress.id,
          bookingId,
          fittingDate,
          fittingTime,
          fittingStage: 'initial_measurements',
          measurements: isCustomFit
            ? {
                bust: Number(customBust) || undefined,
                waist: Number(customWaist) || undefined,
                hips: Number(customHips) || undefined,
                length: Number(customLength) || undefined,
              }
            : {},
          fittingNotes: 'بروفة القياس وتعديل الفستان لزفاف العروس',
          alterationRequirements: alterationTypes,
          status: 'scheduled',
          assignedEmployeeId: assignedEmployeeId || employees[0]?.id || 'usr_employee_1',
          createdAt: new Date().toISOString(),
        });
      }

      // Record Alteration in DressStorage if needed
      if (needsAlteration) {
        dressStorage.saveAlteration({
          id: 'alt_' + Date.now(),
          businessId: currentBusiness.id,
          branchId: selectedDress.branchId,
          dressId: selectedDress.id,
          customerId: selectedCustomerId,
          bookingId,
          types: alterationTypes,
          description: alterationNotes || 'تعديلات قياسية لمقاس العروس',
          estimatedCost: Number(alterationCost) || 0,
          status: 'pending',
          assignedEmployeeId: assignedEmployeeId || employees[0]?.id || 'usr_employee_1',
          dueDate: alterationDueDate || rentalStartDate,
          createdAt: new Date().toISOString(),
        });
      }

      setSuccessMessage(`تم إنشاء وتأكيد حجز الفستان بنجاح! رقم العقد: [${bookingNumber}]`);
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
      title="حجز وتعاقد فستان زفاف جديد"
      subtitle="إدارة دورة إيجار الفستان، المقاسات، البروفات، التعديلات، والفواتير المركزية"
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
            <span>بيانات العروس والزفاف</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="العروس / العميل *"
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(e.target.value)}
              options={customers.map((c) => ({
                value: c.id,
                label: `${c.name} (${c.phone}) - زفاف: ${c.brideName || c.name}`,
              }))}
              required
            />
            <Select
              label="مناسبة الزفاف المرتبطة"
              value={selectedWeddingId}
              onChange={(e) => setSelectedWeddingId(e.target.value)}
              options={[
                { value: '', label: 'بدون تحديد مناسبة سابقة' },
                ...weddings
                  .filter((w) => !selectedCustomerId || w.customerId === selectedCustomerId)
                  .map((w) => ({
                    value: w.id,
                    label: `زفاف ${w.groomName} و ${w.brideName} (${w.weddingDate})`,
                  })),
              ]}
            />
          </div>
        </div>

        {/* Step 2: Dress & Sizing Selection */}
        <div className="space-y-3 pt-3 border-t border-[#E2E8F0]">
          <div className="flex items-center gap-1.5 text-sm font-bold text-[#1E293B]">
            <Sparkles className="w-4 h-4 text-[#582F8E]" />
            <span>اختيار فستان الزفاف والمقاس</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="الفستان المطلوب حجزها *"
              value={selectedDressId}
              onChange={(e) => setSelectedDressId(e.target.value)}
              options={dresses.map((d) => ({
                value: d.id,
                label: `${d.name} [${d.code}] - ${d.designer} (${d.pricing.rentalPrice.toLocaleString()} ${currency})`,
              }))}
              required
            />

            {selectedDress && (
              <Select
                label="المقاس المطلوب *"
                value={selectedSize}
                onChange={(e) => setSelectedSize(e.target.value)}
                options={selectedDress.standardSizes.map((s) => ({ value: s, label: `مقاس: ${s}` }))}
                required
              />
            )}
          </div>

          {/* Custom measurements option */}
          <div className="p-3 bg-[#F8FAFC] rounded-[10px] border border-[#E2E8F0] space-y-2">
            <label className="flex items-center gap-2 cursor-pointer font-bold text-xs text-[#582F8E]">
              <input
                type="checkbox"
                checked={isCustomFit}
                onChange={(e) => setIsCustomFit(e.target.checked)}
                className="w-4 h-4 rounded text-[#582F8E]"
              />
              <span>تخصيص قياسات العروس بالسنتيمتر (Custom Fit)</span>
            </label>

            {isCustomFit && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                <Input
                  label="محيط الصدر (cm)"
                  type="number"
                  value={customBust}
                  onChange={(e) => setCustomBust(e.target.value)}
                  placeholder="90"
                />
                <Input
                  label="محيط الخصر (cm)"
                  type="number"
                  value={customWaist}
                  onChange={(e) => setCustomWaist(e.target.value)}
                  placeholder="68"
                />
                <Input
                  label="محيط الأرداف (cm)"
                  type="number"
                  value={customHips}
                  onChange={(e) => setCustomHips(e.target.value)}
                  placeholder="98"
                />
                <Input
                  label="الطول المطلوب (cm)"
                  type="number"
                  value={customLength}
                  onChange={(e) => setCustomLength(e.target.value)}
                  placeholder="158"
                />
              </div>
            )}
          </div>
        </div>

        {/* Step 3: Rental Period & Conflict Prevention */}
        <div className="space-y-3 pt-3 border-t border-[#E2E8F0]">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-[#1E293B] flex items-center gap-1.5">
              <CalendarDays className="w-4 h-4 text-[#582F8E]" />
              فترة الإيجار والاسترجاع (Rental Period)
            </span>
            {availabilityCheck.isAvailable ? (
              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded flex items-center gap-1">
                <CheckCircle className="w-3.5 h-3.5" />
                الفستان متاح في هذه الفترة
              </span>
            ) : (
              <span className="text-[11px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                تعارض وتضارب في التواريخ!
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="تاريخ استلام الفستان (Delivery / Pickup Date) *"
              type="date"
              value={rentalStartDate}
              onChange={(e) => setRentalStartDate(e.target.value)}
              required
            />
            <Input
              label="تاريخ إعادة الفستان للأتيليه (Expected Return Date) *"
              type="date"
              value={rentalEndDate}
              onChange={(e) => setRentalEndDate(e.target.value)}
              required
            />
          </div>

          {!availabilityCheck.isAvailable && (
            <p className="text-xs text-rose-600 font-semibold bg-rose-50 p-2.5 rounded-[8px] border border-rose-200">
              {availabilityCheck.conflictReason}
            </p>
          )}
        </div>

        {/* Step 4: Fitting Appointment */}
        <div className="space-y-3 pt-3 border-t border-[#E2E8F0]">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-[#1E293B] flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#582F8E]" />
              موعد البروفة وتجربة الفستان
            </span>
            <label className="flex items-center gap-1.5 cursor-pointer font-bold text-xs text-[#582F8E]">
              <input
                type="checkbox"
                checked={hasFitting}
                onChange={(e) => setHasFitting(e.target.checked)}
                className="w-4 h-4 rounded text-[#582F8E]"
              />
              <span>تحديد موعد بروفة مع الحجز</span>
            </label>
          </div>

          {hasFitting && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#F8FAFC] p-3 rounded-[10px] border border-[#E2E8F0]">
              <Input
                label="تاريخ البروفة"
                type="date"
                value={fittingDate}
                onChange={(e) => setFittingDate(e.target.value)}
                required={hasFitting}
              />
              <Input
                label="وقت البروفة"
                type="time"
                value={fittingTime}
                onChange={(e) => setFittingTime(e.target.value)}
              />
              <Select
                label="المسؤولة / مصففة المظهر"
                value={assignedEmployeeId}
                onChange={(e) => setAssignedEmployeeId(e.target.value)}
                options={employees.map((emp) => ({ value: emp.id, label: emp.name }))}
              />
            </div>
          )}
        </div>

        {/* Step 5: Alterations Requirements */}
        <div className="space-y-3 pt-3 border-t border-[#E2E8F0]">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-[#1E293B] flex items-center gap-1.5">
              <Scissors className="w-4 h-4 text-[#582F8E]" />
              متطلبات التعديلات والخياطة (Alterations)
            </span>
            <label className="flex items-center gap-1.5 cursor-pointer font-bold text-xs text-[#582F8E]">
              <input
                type="checkbox"
                checked={needsAlteration}
                onChange={(e) => setNeedsAlteration(e.target.checked)}
                className="w-4 h-4 rounded text-[#582F8E]"
              />
              <span>يحتاج تعديلات خياطة مخصصة</span>
            </label>
          </div>

          {needsAlteration && (
            <div className="space-y-3 bg-[#F8FAFC] p-3 rounded-[10px] border border-[#E2E8F0]">
              <div>
                <span className="text-[11px] font-semibold text-[#1E293B] block mb-1">
                  أنواع التعديل المطلوبة:
                </span>
                <div className="flex flex-wrap gap-2">
                  {[
                    { type: 'waist' as AlterationType, label: 'تضييق/توسيع الخصر' },
                    { type: 'length' as AlterationType, label: 'تقصير/ضبط الطول' },
                    { type: 'sleeve' as AlterationType, label: 'أكمام' },
                    { type: 'bust' as AlterationType, label: 'الصدر والكب' },
                    { type: 'zipper' as AlterationType, label: 'سحاب/أزرار' },
                    { type: 'veil_attachment' as AlterationType, label: 'تثبيت الطرحة' },
                  ].map((item) => {
                    const isSelected = alterationTypes.includes(item.type);
                    return (
                      <button
                        key={item.type}
                        type="button"
                        onClick={() => toggleAlterationType(item.type)}
                        className={`px-2.5 py-1 rounded-[6px] text-xs font-semibold cursor-pointer border ${
                          isSelected
                            ? 'bg-[#582F8E] text-white border-[#582F8E]'
                            : 'bg-white text-[#475569] border-[#CBD5E1]'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label={`تكلفة التعديل الإضافية (${currency})`}
                  type="number"
                  value={alterationCost}
                  onChange={(e) => setAlterationCost(e.target.value)}
                  placeholder="0 إذا كانت مشمولة"
                />
                <Input
                  label="تاريخ الانتهاء من التعديل (Due Date)"
                  type="date"
                  value={alterationDueDate}
                  onChange={(e) => setAlterationDueDate(e.target.value)}
                />
              </div>

              <Input
                label="ملاحظات الخياطة والتعديل"
                value={alterationNotes}
                onChange={(e) => setAlterationNotes(e.target.value)}
                placeholder="مثال: تضييق الخصر 2 سم مع الحفاظ على الدانتيل، تقصير الحاشية 3 سم"
              />
            </div>
          )}
        </div>

        {/* Step 6: Accessories Add-ons */}
        <div className="space-y-3 pt-3 border-t border-[#E2E8F0]">
          <span className="text-sm font-bold text-[#1E293B] block">
            ملحقات وإكسسوارات الفستان (طرحات، جيبونات، أحزمة)
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {accessories.map((acc) => {
              const isSelected = selectedAccessoryIds.includes(acc.id);
              return (
                <label
                  key={acc.id}
                  className={`p-2.5 rounded-[10px] border flex items-center justify-between cursor-pointer transition-all ${
                    isSelected
                      ? 'border-[#582F8E] bg-[#F3EAFA]'
                      : 'border-[#E2E8F0] bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleAccessory(acc.id)}
                      className="w-4 h-4 rounded text-[#582F8E]"
                    />
                    <div>
                      <span className="font-bold text-xs text-[#1E293B] block">{acc.name}</span>
                      <span className="text-[10px] text-[#64748B]">{acc.description}</span>
                    </div>
                  </div>
                  <span className="font-bold text-xs text-[#582F8E] whitespace-nowrap">
                    {acc.isIncluded ? 'مشمول مجاناً' : `+${acc.rentalPrice.toLocaleString()} ${currency}`}
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Step 7: Dynamic Pricing Summary */}
        <div className="p-4 rounded-[12px] bg-gradient-to-r from-purple-50 to-[#F8FAFC] border border-purple-200 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-extrabold text-sm text-[#1E293B] flex items-center gap-1.5">
              <Receipt className="w-4 h-4 text-[#582F8E]" />
              ملخص التسعير والفاتورة
            </span>
            <span className="text-xs font-bold text-[#582F8E] bg-white px-2 py-0.5 rounded shadow-xs">
              الضريبة: {isTaxEnabled ? `${taxRate}% مفعلة` : 'غير مفعلة'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-1">
            <div className="bg-white p-2 rounded border border-[#E2E8F0]">
              <span className="text-[#64748B] block">إيجار الفستان:</span>
              <span className="font-bold text-[#1E293B]">{pricing.basePrice.toLocaleString()} {currency}</span>
            </div>
            <div className="bg-white p-2 rounded border border-[#E2E8F0]">
              <span className="text-[#64748B] block">الملحقات والتعديل:</span>
              <span className="font-bold text-[#1E293B]">
                {(pricing.accessoriesTotal + pricing.alterationCost).toLocaleString()} {currency}
              </span>
            </div>
            <div className="bg-white p-2 rounded border border-[#E2E8F0]">
              <span className="text-[#64748B] block">قيمة الضريبة:</span>
              <span className="font-bold text-[#1E293B]">{pricing.taxAmount.toLocaleString()} {currency}</span>
            </div>
            <div className="bg-white p-2 rounded border border-purple-300">
              <span className="text-[#582F8E] font-bold block">الإجمالي الكلي:</span>
              <span className="font-extrabold text-[#582F8E] text-sm">
                {pricing.totalAmount.toLocaleString()} {currency}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-purple-200">
            <Input
              label={`مبلغ التأمين المسترد (${currency})`}
              type="number"
              value={pricing.depositAmount}
              readOnly
            />
            <Input
              label={`قيمة الخصم إن وجد (${currency})`}
              type="number"
              value={discountAmount}
              onChange={(e) => setDiscountAmount(e.target.value)}
            />
            <Input
              label={`الدفعة المقدمة / العربون الآن (${currency}) *`}
              type="number"
              value={initialPaymentAmount}
              onChange={(e) => setInitialPaymentAmount(e.target.value)}
              required
            />
          </div>
        </div>

        {/* Notes */}
        <Textarea
          label="شروط خاصة أو تعليمات الحجز"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="مثال: يرجى تسليم الفستان مكوي ومحفوظ في كيسه الأصلي مع الطرحة"
          rows={2}
        />

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-2 pt-4 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={!availabilityCheck.isAvailable}
          >
            تأكيد الحجز وإصدار العقد والفاتورة
          </Button>
        </div>
      </form>
    </Modal>
  );
};
