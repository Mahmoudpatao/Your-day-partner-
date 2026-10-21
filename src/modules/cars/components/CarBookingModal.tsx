import React, { useState, useMemo, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { Booking, Payment, Customer, Wedding, Invoice } from '../../../types';
import { TripStop, CarBookingDetails } from '../types';
import { carStorage } from '../services/carStorage';
import { carV2Storage } from '../services/carV2Storage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import {
  Car,
  UserCheck,
  Calendar,
  Clock,
  MapPin,
  Plus,
  Trash2,
  Sparkles,
  AlertTriangle,
  Receipt,
  CreditCard,
} from 'lucide-react';

interface CarBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const CarBookingModal: React.FC<CarBookingModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const {
    currentBusiness,
    currentBranchId,
    currentProvider,
    taxRate,
    isTaxEnabled,
    currency,
  } = useAuth();

  const businessId = currentBusiness?.id || 'biz_cars_1';
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  // Catalog Resources
  const customers = storage.getCustomers(currentProvider?.id);
  const vehicles = carStorage.getVehicles(businessId, branchId);
  const drivers = carStorage.getDrivers(businessId, branchId);
  const packages = carStorage.getPackages(businessId, branchId);
  const addons = carStorage.getAddons(businessId);

  // Form State
  const [customerId, setCustomerId] = useState('');
  const [weddingId, setWeddingId] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [driverId, setDriverId] = useState('');
  const [withDriver, setWithDriver] = useState(true);
  const [packageId, setPackageId] = useState('');

  const [eventDate, setEventDate] = useState('2026-11-20');
  const [startTime, setStartTime] = useState('16:00');
  const [endTime, setEndTime] = useState('22:00');

  const [pickupLocation, setPickupLocation] = useState('فندق ماريوت الزمالك');
  const [destinationLocation, setDestinationLocation] = useState('فندق فورسيزونز نايل بلازا');
  const [bridePickupLocation, setBridePickupLocation] = useState('');
  const [groomPickupLocation, setGroomPickupLocation] = useState('');
  const [venueArrivalLocation, setVenueArrivalLocation] = useState('');
  const [returnTrip, setReturnTrip] = useState(true);
  const [returnTripTime, setReturnTripTime] = useState('01:30');

  // Structured Stops
  const [stops, setStops] = useState<TripStop[]>([
    { order: 1, location: 'صالون الكوافير - الزمالك', arrivalTime: '16:00' },
    { order: 2, location: 'قصر محمد علي بالمنيل (جلسة التصوير)', arrivalTime: '18:00' },
  ]);

  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [discountAmount, setDiscountAmount] = useState('0');
  const [depositAmount, setDepositAmount] = useState('5000');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Initialize Defaults
  useEffect(() => {
    if (isOpen) {
      if (customers.length > 0 && !customerId) {
        setCustomerId(customers[0].id);
      }
      if (vehicles.length > 0 && !vehicleId) {
        const availVeh = vehicles.find((v) => v.status === 'available') || vehicles[0];
        setVehicleId(availVeh.id);
      }
      if (drivers.length > 0 && !driverId) {
        setDriverId(drivers[0].id);
      }
      if (packages.length > 0 && !packageId) {
        setPackageId(packages[0].id);
      }
      setFormError(null);
    }
  }, [isOpen]);

  // Match Weddings for selected customer
  const customerWeddings = useMemo(() => {
    return customerId ? storage.getWeddings(customerId) : [];
  }, [customerId]);

  useEffect(() => {
    if (customerWeddings.length > 0) {
      setWeddingId(customerWeddings[0].id);
      if (customerWeddings[0].weddingDate) {
        setEventDate(customerWeddings[0].weddingDate);
      }
      if (customerWeddings[0].venueName) {
        setDestinationLocation(customerWeddings[0].venueName);
        setVenueArrivalLocation(customerWeddings[0].venueName);
      }
    }
  }, [customerId, customerWeddings]);

  // When package selected, update times & duration if desired
  const selectedPackage = useMemo(() => {
    return packages.find((p) => p.id === packageId);
  }, [packages, packageId]);

  const selectedVehicle = useMemo(() => {
    return vehicles.find((v) => v.id === vehicleId);
  }, [vehicles, vehicleId]);

  const selectedDriver = useMemo(() => {
    return drivers.find((d) => d.id === driverId);
  }, [drivers, driverId]);

  // Calculate Duration
  const durationHours = useMemo(() => {
    const [sH, sM] = (startTime || '16:00').split(':').map(Number);
    const [eH, eM] = (endTime || '22:00').split(':').map(Number);
    let diffMins = (eH * 60 + eM) - (sH * 60 + sM);
    if (diffMins <= 0) diffMins += 1440; // cross midnight
    return Math.max(1, Math.round(diffMins / 60));
  }, [startTime, endTime]);

  // Calculate Pricing Dynamically
  const pricing = useMemo(() => {
    return carStorage.calculatePricing({
      packageId: packageId || undefined,
      vehicleId: vehicleId || undefined,
      withDriver,
      actualHours: durationHours,
      includedHours: selectedPackage?.includedHours || 6,
      extraHourRate: selectedVehicle?.baseHourlyRate || 1000,
      stopsCount: stops.length + 2, // stops + pickup + venue
      stopRate: 800,
      addonIds: selectedAddonIds,
      discountAmount: Math.max(0, parseFloat(discountAmount) || 0),
      taxRate,
      isTaxEnabled,
    });
  }, [
    packageId,
    vehicleId,
    withDriver,
    durationHours,
    selectedPackage,
    selectedVehicle,
    stops.length,
    selectedAddonIds,
    discountAmount,
    taxRate,
    isTaxEnabled,
  ]);

  // Sync deposit default
  useEffect(() => {
    setDepositAmount(String(pricing.depositAmount));
  }, [pricing.depositAmount]);

  // Availability Conflict Check
  const availabilityCheck = useMemo(() => {
    if (!vehicleId || !eventDate || !startTime || !endTime) {
      return { isAvailable: true };
    }
    return carStorage.checkTripAvailability({
      vehicleId,
      driverId: withDriver ? driverId : undefined,
      withDriver,
      eventDate,
      startTime,
      endTime,
      preparationBufferMinutes: selectedPackage?.preparationBufferMinutes || 60,
      postTripBufferMinutes: selectedPackage?.postTripBufferMinutes || 45,
    });
  }, [vehicleId, driverId, withDriver, eventDate, startTime, endTime, selectedPackage]);

  // Stops Handlers
  const handleAddStop = () => {
    setStops([
      ...stops,
      { order: stops.length + 1, location: '', arrivalTime: '' },
    ]);
  };

  const handleRemoveStop = (idx: number) => {
    const updated = stops.filter((_, i) => i !== idx).map((s, i) => ({ ...s, order: i + 1 }));
    setStops(updated);
  };

  const handleUpdateStop = (idx: number, field: keyof TripStop, val: any) => {
    const updated = [...stops];
    updated[idx] = { ...updated[idx], [field]: val };
    setStops(updated);
  };

  // Addon Toggle
  const handleToggleAddon = (addonId: string) => {
    if (selectedAddonIds.includes(addonId)) {
      setSelectedAddonIds(selectedAddonIds.filter((id) => id !== addonId));
    } else {
      setSelectedAddonIds([...selectedAddonIds, addonId]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    try {
      if (!currentBusiness?.id) {
        throw new Error('سياق المنشأة غير متوفر. يرجى اختيار النشاط التجاري قبل تسجيل الحجز.');
      }
      if (!currentProvider?.id) {
        throw new Error('سياق المزود غير متوفر. يرجى تسجيل الدخول بحساب مزود معتمد.');
      }
      if (!customerId) throw new Error('يرجى اختيار العميل.');
      if (!vehicleId) throw new Error('يرجى اختيار سيارة الزفاف.');
      if (withDriver && !driverId) throw new Error('يرجى تعيين سائق الزفاف.');
      if (!eventDate || !startTime || !endTime) throw new Error('يرجى تحديد تاريخ ووقت الرحلة.');
      if (!pickupLocation.trim() || !destinationLocation.trim()) {
        throw new Error('يرجى تحديد موقع الاستلام والوجهة النهائية.');
      }

      if (!availabilityCheck.isAvailable) {
        throw new Error(availabilityCheck.conflictReason || 'يوجد تضارب في المواعيد أو التوفر.');
      }

      const selectedCust = customers.find((c) => c.id === customerId);
      const vehicle = vehicles.find((v) => v.id === vehicleId);
      const driver = drivers.find((d) => d.id === driverId);
      const pkg = packages.find((p) => p.id === packageId);

      const bookingId = `bk_car_${Date.now()}`;
      const bookingNumber = `BK-CAR-${Date.now().toString().slice(-6)}`;
      const depNum = Math.max(0, parseFloat(depositAmount) || 0);

      const prepBuffer = pkg?.preparationBufferMinutes || 60;
      const postBuffer = pkg?.postTripBufferMinutes || 45;

      const effectiveBranch = branchId || vehicle?.branchId || currentBranchId;

      // Frozen Immutable Pricing Snapshot (V2)
      const pricingSnapshot = {
        calculatedAt: new Date().toISOString(),
        pricingEngineVersion: '2.0',
        currency: currency || 'EGP',
        taxRateApplied: isTaxEnabled ? taxRate : 0,
        isTaxEnabled: !!isTaxEnabled,
        basePackageSnapshot: pkg
          ? {
              packageId: pkg.id,
              packageName: pkg.name,
              basePrice: pkg.basePrice,
              includedHours: pkg.includedHours || pkg.durationHours,
              includedTrips: pkg.includedTrips || 1,
            }
          : undefined,
        vehicleRatesSnapshot: {
          vehicleId,
          vehicleName: vehicle ? `${vehicle.make} ${vehicle.model}` : 'سيارة زفاف',
          hourlyRate: vehicle?.baseHourlyRate || 1000,
          tripRate: vehicle?.baseTripRate || 10000,
        },
        breakdown: {
          baseAmount: pricing.basePrice,
          extraHoursCount: pricing.extraHoursCount,
          extraHoursPrice: pricing.extraHoursPrice,
          stopsCount: stops.length,
          extraStopsPrice: pricing.stopsPrice,
          customerDriverFee: pricing.driverFee,
          addonsTotalAmount: pricing.addonsPrice,
          grossSubtotal: pricing.subtotalBeforeDiscount,
          discountAmount: pricing.discount,
          netTaxableSubtotal: pricing.subtotal,
          taxAmount: pricing.taxAmount,
          totalCommercialAmount: pricing.totalAmount,
          depositRequiredAmount: pricing.depositAmount,
        },
      };

      const carDetails: CarBookingDetails = {
        vehicleId,
        vehicleName: vehicle ? `${vehicle.make} ${vehicle.model}` : 'سيارة زفاف ملكية',
        vehiclePlate: vehicle?.plateNumber || '',
        vehicleCategory: vehicle?.category || 'luxury_sedan',
        driverId: withDriver ? driverId : undefined,
        driverName: withDriver && driver ? driver.name : undefined,
        driverPhone: withDriver && driver ? driver.phone : undefined,
        withDriver,
        packageId: packageId || undefined,
        packageName: pkg?.name,
        pickupLocation: pickupLocation.trim(),
        destinationLocation: destinationLocation.trim(),
        pickupTime: startTime,
        eventDate,
        startTime,
        endTime,
        durationHours,
        preparationBufferMinutes: prepBuffer,
        postTripBufferMinutes: postBuffer,
        stops: stops.filter((s) => s.location.trim().length > 0),
        bridePickupLocation: bridePickupLocation.trim() || undefined,
        groomPickupLocation: groomPickupLocation.trim() || undefined,
        venueArrivalLocation: venueArrivalLocation.trim() || undefined,
        returnTrip,
        returnTripTime: returnTrip ? returnTripTime : undefined,
        specialInstructions: notes.trim() || undefined,
        basePrice: pricing.basePrice,
        extraHoursCount: pricing.extraHoursCount,
        extraHourRate: selectedVehicle?.baseHourlyRate || 1000,
        extraHoursPrice: pricing.extraHoursPrice,
        stopsPrice: pricing.stopsPrice,
        driverFee: pricing.driverFee,
        addonsPrice: pricing.addonsPrice,
        selectedAddonIds,
        discountAmount: pricing.discount,
        pricingSnapshot,
      };

      const newBooking: Booking = {
        id: bookingId,
        bookingNumber,
        providerId: currentProvider.id,
        businessId: currentBusiness.id,
        branchId: effectiveBranch,
        customerId,
        weddingId: weddingId || undefined,
        serviceIds: packageId ? [packageId] : ['car_custom_rental'],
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
        carDetails,
        createdAt: new Date().toISOString(),
      };

      // Save via Core Storage Service
      storage.saveBooking(newBooking);

      // Automatically dispatch primary CarTrip in V2 operations
      try {
        carV2Storage.saveTrip({
          id: `trip_car_${Date.now()}`,
          bookingId,
          bookingNumber,
          businessId: currentBusiness.id,
          branchId: effectiveBranch,
          providerId: currentProvider.id,
          vehicleId,
          driverId: withDriver ? driverId : undefined,
          legType: 'bridal_lead',
          pickupLocation: pickupLocation.trim(),
          destinationLocation: destinationLocation.trim(),
          stops: stops.filter((s) => s.location.trim().length > 0),
          scheduledDate: eventDate,
          scheduledStartTime: startTime,
          scheduledEndTime: endTime,
          preparationBufferMinutes: prepBuffer,
          postTripBufferMinutes: postBuffer,
          driverCompensationAmount: driver?.defaultTripCompensationRate || 750,
          status: 'scheduled',
          notes: notes.trim() || undefined,
          createdAt: new Date().toISOString(),
        });
      } catch (tripErr) {
        console.warn('Auto trip dispatch notice:', tripErr);
      }

      // Generate Core Tax Invoice
      const appliedTaxRate = isTaxEnabled ? taxRate : 0;
      const subtotal = appliedTaxRate > 0
        ? Math.round((pricing.totalAmount / (1 + appliedTaxRate / 100)) * 100) / 100
        : pricing.totalAmount;
      const taxAmount = Math.round((pricing.totalAmount - subtotal) * 100) / 100;

      const invoiceId = `inv_car_${Date.now()}`;
      const newInvoice: Invoice = {
        id: invoiceId,
        invoiceNumber: `INV-CAR-${Date.now().toString().slice(-6)}`,
        providerId: currentProvider.id,
        businessId: currentBusiness.id,
        branchId: effectiveBranch,
        customerId,
        bookingId,
        issueDate: new Date().toISOString().split('T')[0],
        dueDate: eventDate,
        subtotal,
        taxRateApplied: appliedTaxRate,
        taxAmount,
        discountAmount: pricing.discount,
        totalAmount: pricing.totalAmount,
        paidAmount: depNum,
        status: depNum >= pricing.totalAmount ? 'paid' : depNum > 0 ? 'partially_paid' : 'issued',
        currency: 'EGP',
        notes: `فاتورة ضريبية رسمية لحجز سيارة زفاف [${carDetails.vehicleName}] - العقد رقم ${bookingNumber}`,
        items: [
          {
            id: `item_c_${Date.now()}_1`,
            description: `تأجير سيارة زفاف: ${carDetails.vehicleName} (${durationHours} ساعات)`,
            type: 'service',
            quantity: 1,
            unitPrice: pricing.basePrice + pricing.extraHoursPrice,
            total: pricing.basePrice + pricing.extraHoursPrice,
          },
          ...(pricing.addonsPrice > 0
            ? [
                {
                  id: `item_c_${Date.now()}_2`,
                  description: 'تجهيزات وزينة زهور إضافية لسيارة الزفاف',
                  type: 'service' as const,
                  quantity: 1,
                  unitPrice: pricing.addonsPrice,
                  total: pricing.addonsPrice,
                },
              ]
            : []),
          ...(pricing.stopsPrice > 0
            ? [
                {
                  id: `item_c_${Date.now()}_3`,
                  description: 'رسوم وقفات وتوصيلات إضافية بخط السير',
                  type: 'service' as const,
                  quantity: 1,
                  unitPrice: pricing.stopsPrice,
                  total: pricing.stopsPrice,
                },
              ]
            : []),
        ],
        createdAt: new Date().toISOString(),
      };

      storage.saveInvoice(newInvoice);

      // Record Core Payment for deposit if paid
      if (depNum > 0) {
        const paymentId = `pay_car_${Date.now()}`;
        const newPayment: Payment = {
          id: paymentId,
          paymentNumber: `RCP-CAR-${Date.now().toString().slice(-6)}`,
          providerId: currentProvider?.id || 'prov_egypt_1',
          businessId,
          branchId: branchId || vehicle?.branchId || 'br_cars_cairo',
          customerId,
          bookingId,
          invoiceId,
          amount: depNum,
          paymentDate: new Date().toISOString().split('T')[0],
          paymentMethod: 'electronic_wallet',
          recordedByEmployeeId: 'emp_1',
          status: 'successful',
          currency: 'EGP',
          transactionRef: `WALLET-CAR-${Date.now().toString().slice(-4)}`,
          notes: `سداد دفعة تأكيد حجز سيارة الزفاف - العقد رقم ${bookingNumber}`,
        };
        storage.savePayment(newPayment);
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setFormError(err.message || 'حدث خطأ أثناء حفظ الحجز');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="تسجيل حجز سيارة زفاف وليموزين جديدة"
      maxWidth="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {formError && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl font-medium flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* Conflict Warning */}
        {!availabilityCheck.isAvailable && (
          <div className="p-3 bg-red-50 border border-red-300 text-red-800 text-xs rounded-xl font-semibold flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
            <div>
              <p className="font-bold">تنبيه تعارض في جدول التوفر والمشاوير:</p>
              <p className="mt-0.5">{availabilityCheck.conflictReason}</p>
            </div>
          </div>
        )}

        {/* Customer & Wedding */}
        <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[#582F8E]">
            <Car className="w-4 h-4" />
            <span>العميل وتفاصيل حفل الزفاف</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Select
              label="العميل (العريس / العروس) *"
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              options={customers.map((c) => ({
                value: c.id,
                label: `${c.name} - ${c.phone}`,
              }))}
            />
            <Select
              label="ملف الزفاف المرتبط *"
              value={weddingId}
              onChange={(e) => setWeddingId(e.target.value)}
              options={
                customerWeddings.length > 0
                  ? customerWeddings.map((w) => ({
                      value: w.id,
                      label: `${w.groomName} و ${w.brideName} (${w.weddingDate})`,
                    }))
                  : [{ value: '', label: 'لا يوجد ملف زفاف مسجل للعميل' }]
              }
            />
          </div>
        </div>

        {/* Vehicle & Package & Driver */}
        <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-[#582F8E]">
              <Sparkles className="w-4 h-4" />
              <span>اختيار السيارة، الباقة، والسائق</span>
            </div>
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#1E293B]">
              <input
                type="checkbox"
                checked={withDriver}
                onChange={(e) => setWithDriver(e.target.checked)}
                className="w-4 h-4 text-[#582F8E] rounded focus:ring-[#582F8E]"
              />
              <span>شامل سائق خاص بزي رسمي</span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Select
              label="سيارة الزفاف المطلوبة *"
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              options={vehicles.map((v) => ({
                value: v.id,
                label: `${v.make} ${v.model} (${v.plateNumber}) - ${v.status === 'maintenance' ? '⚠️ صيانة' : 'متاحة'}`,
              }))}
            />
            <Select
              label="باقة الزفاف (اختياري)"
              value={packageId}
              onChange={(e) => setPackageId(e.target.value)}
              options={[
                { value: '', label: 'تسعير مخصص / بدون باقة محددة' },
                ...packages.map((p) => ({
                  value: p.id,
                  label: `${p.name} - ${p.basePrice.toLocaleString()} ${currency}`,
                })),
              ]}
            />
            {withDriver ? (
              <Select
                label="السائق المعيّن للرحلة *"
                value={driverId}
                onChange={(e) => setDriverId(e.target.value)}
                options={drivers.map((d) => ({
                  value: d.id,
                  label: `${d.name} (${d.phone})`,
                }))}
              />
            ) : (
              <div className="flex items-center justify-center p-2.5 bg-white border border-[#E2E8F0] rounded-xl text-xs text-[#64748B]">
                قيادة ذاتية (بدون سائق)
              </div>
            )}
          </div>
        </div>

        {/* Date & Time Schedule */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Input
            label="تاريخ الزفاف / الرحلة *"
            type="date"
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            required
          />
          <Input
            label="وقت بدء المشوار *"
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            required
          />
          <Input
            label="وقت نهاية المشوار *"
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            required
          />
        </div>

        {/* Route Details */}
        <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-[#582F8E]">
              <MapPin className="w-4 h-4" />
              <span>خط سير الموكب ومحطات التوقف (Route & Stops)</span>
            </div>
            <Button
              variant="secondary"
              size="sm"
              icon={<Plus className="w-3.5 h-3.5" />}
              onClick={handleAddStop}
              type="button"
            >
              إضافة محطة توقف
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Input
              label="نقطة الانطلاق والاستلام الأولى *"
              value={pickupLocation}
              onChange={(e) => setPickupLocation(e.target.value)}
              placeholder="مثال: فندق ماريوت الزمالك / بيت العروس"
              required
            />
            <Input
              label="الوجهة النهائية (القاعة / الفندق) *"
              value={destinationLocation}
              onChange={(e) => setDestinationLocation(e.target.value)}
              placeholder="مثال: فندق الفورسيزونز نايل بلازا"
              required
            />
          </div>

          {/* Structured Stops List */}
          {stops.map((stop, idx) => (
            <div key={idx} className="flex items-center gap-2 bg-white p-2.5 rounded-xl border border-[#E2E8F0]">
              <span className="w-6 h-6 rounded-full bg-[#582F8E] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                {idx + 1}
              </span>
              <div className="flex-1">
                <input
                  type="text"
                  placeholder="موقع المحطة (مثال: صالون التجميل، لوكيشن التصوير، فندق العريس)"
                  value={stop.location}
                  onChange={(e) => handleUpdateStop(idx, 'location', e.target.value)}
                  className="w-full text-xs px-2.5 py-1.5 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#582F8E]"
                />
              </div>
              <div className="w-28 shrink-0">
                <input
                  type="time"
                  value={stop.arrivalTime || ''}
                  onChange={(e) => handleUpdateStop(idx, 'arrivalTime', e.target.value)}
                  className="w-full text-xs px-2 py-1.5 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#582F8E]"
                />
              </div>
              <button
                type="button"
                onClick={() => handleRemoveStop(idx)}
                className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer transition-colors"
                title="حذف المحطة"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}

          <div className="flex items-center gap-4 pt-1">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#1E293B]">
              <input
                type="checkbox"
                checked={returnTrip}
                onChange={(e) => setReturnTrip(e.target.checked)}
                className="w-4 h-4 text-[#582F8E] rounded focus:ring-[#582F8E]"
              />
              <span>توصيل العروسين لجناح الفندق بعد انتهاء الفرح</span>
            </label>
            {returnTrip && (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-[#64748B]">موعد العودة التقريبي:</span>
                <input
                  type="time"
                  value={returnTripTime}
                  onChange={(e) => setReturnTripTime(e.target.value)}
                  className="px-2 py-1 border border-[#E2E8F0] rounded-lg text-xs"
                />
              </div>
            )}
          </div>
        </div>

        {/* Addons Selection */}
        {addons.length > 0 && (
          <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl space-y-3">
            <div className="text-xs font-bold text-[#582F8E] flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              <span>إضافات وتجهيزات الزينة والمراسم الملكية</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {addons.map((addon) => {
                const isSelected = selectedAddonIds.includes(addon.id);
                return (
                  <label
                    key={addon.id}
                    className={`flex items-start justify-between p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-purple-50 border-[#582F8E] text-[#582F8E]'
                        : 'bg-white border-[#E2E8F0] text-[#1E293B] hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleAddon(addon.id)}
                        className="mt-0.5 w-4 h-4 text-[#582F8E] rounded focus:ring-[#582F8E]"
                      />
                      <div>
                        <p className="font-semibold">{addon.name}</p>
                        {addon.description && (
                          <p className="text-[10px] text-[#64748B] line-clamp-1">{addon.description}</p>
                        )}
                      </div>
                    </div>
                    <span className="font-bold shrink-0">{addon.price.toLocaleString()} {currency}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {/* Financial Summary */}
        <div className="p-4 bg-purple-50/70 border border-purple-200 rounded-xl space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-[#582F8E]">
            <div className="flex items-center gap-2">
              <Receipt className="w-4 h-4" />
              <span>ملخص التسعير واحتساب الضريبة والدفعة المقدمة</span>
            </div>
            <span>المدة الإجمالية: {durationHours} ساعات</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-white p-3 rounded-lg border border-purple-100">
            <div>
              <span className="text-[#64748B] block">السعر الأساسي:</span>
              <span className="font-bold text-[#1E293B]">{pricing.basePrice.toLocaleString()} {currency}</span>
            </div>
            <div>
              <span className="text-[#64748B] block">الساعات الإضافية ({pricing.extraHoursCount}):</span>
              <span className="font-bold text-[#1E293B]">{pricing.extraHoursPrice.toLocaleString()} {currency}</span>
            </div>
            <div>
              <span className="text-[#64748B] block">المحطات والإضافات:</span>
              <span className="font-bold text-[#1E293B]">{(pricing.stopsPrice + pricing.addonsPrice).toLocaleString()} {currency}</span>
            </div>
            <div>
              <span className="text-[#64748B] block">الضريبة ({isTaxEnabled ? `${taxRate}%` : 'معفية'}):</span>
              <span className="font-bold text-[#1E293B]">{pricing.taxAmount.toLocaleString()} {currency}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Input
              label={`خصم خاص للعميل (${currency})`}
              type="number"
              value={discountAmount}
              onChange={(e) => setDiscountAmount(e.target.value)}
              min="0"
            />
            <div className="flex flex-col justify-center px-3 py-2 bg-white rounded-xl border border-purple-200">
              <span className="text-[11px] text-[#64748B]">إجمالي الفاتورة النهائي:</span>
              <span className="text-base font-extrabold text-[#582F8E]">
                {pricing.totalAmount.toLocaleString()} {currency}
              </span>
            </div>
            <Input
              label={`مبلغ الدفعة المقدمة المسددة (${currency})`}
              type="number"
              value={depositAmount}
              onChange={(e) => setDepositAmount(e.target.value)}
              min="0"
            />
          </div>
        </div>

        <Textarea
          label="ملاحظات وتوجيهات خاصة بالسائق والموكب"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="تعليمات خاصة بزي السائق، مسار الطريق السريع، شروط الكوافير..."
          rows={2}
        />

        <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
          <Button variant="secondary" type="button" onClick={onClose}>
            إلغاء
          </Button>
          <Button
            variant="primary"
            type="submit"
            disabled={!availabilityCheck.isAvailable}
            icon={<CreditCard className="w-4 h-4" />}
          >
            تأكيد الحجز وإصدار الفاتورة والسند
          </Button>
        </div>
      </form>
    </Modal>
  );
};
