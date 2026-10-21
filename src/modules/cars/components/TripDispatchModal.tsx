import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { CarTrip, TripLegType, TripStop } from '../types';
import { carStorage } from '../services/carStorage';
import { carV2Storage } from '../services/carV2Storage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { Car, UserCheck, Calendar, Clock, MapPin, Plus, Trash2, AlertTriangle, Shield } from 'lucide-react';

interface TripDispatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  tripToEdit?: CarTrip | null;
  onSaved: () => void;
}

export const TripDispatchModal: React.FC<TripDispatchModalProps> = ({
  isOpen,
  onClose,
  tripToEdit,
  onSaved,
}) => {
  const { currentBusiness, currentBranchId, currentProvider, currency, hasPermission } = useAuth();
  const businessId = currentBusiness?.id;
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const [bookingId, setBookingId] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [driverId, setDriverId] = useState('');
  const [legType, setLegType] = useState<TripLegType>('bridal_lead');
  const [pickupLocation, setPickupLocation] = useState('');
  const [destinationLocation, setDestinationLocation] = useState('');
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledStartTime, setScheduledStartTime] = useState('16:00');
  const [scheduledEndTime, setScheduledEndTime] = useState('22:00');
  const [preparationBufferMinutes, setPreparationBufferMinutes] = useState('60');
  const [postTripBufferMinutes, setPostTripBufferMinutes] = useState('45');
  const [driverCompensationAmount, setDriverCompensationAmount] = useState('750');
  const [notes, setNotes] = useState('');
  const [stops, setStops] = useState<TripStop[]>([
    { order: 1, location: 'صالون العروسة', arrivalTime: '16:00' },
  ]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const bookings = businessId ? storage.getBookings(businessId, branchId).filter((b) => b.status !== 'cancelled') : [];
  const vehicles = businessId ? carStorage.getVehicles(businessId, branchId) : [];
  const drivers = businessId ? carStorage.getDrivers(businessId, branchId) : [];

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      if (tripToEdit) {
        setBookingId(tripToEdit.bookingId);
        setVehicleId(tripToEdit.vehicleId);
        setDriverId(tripToEdit.driverId || '');
        setLegType(tripToEdit.legType);
        setPickupLocation(tripToEdit.pickupLocation);
        setDestinationLocation(tripToEdit.destinationLocation);
        setScheduledDate(tripToEdit.scheduledDate);
        setScheduledStartTime(tripToEdit.scheduledStartTime);
        setScheduledEndTime(tripToEdit.scheduledEndTime);
        setPreparationBufferMinutes(String(tripToEdit.preparationBufferMinutes || 60));
        setPostTripBufferMinutes(String(tripToEdit.postTripBufferMinutes || 45));
        setDriverCompensationAmount(String(tripToEdit.driverCompensationAmount || 750));
        setNotes(tripToEdit.notes || '');
        setStops(tripToEdit.stops && tripToEdit.stops.length > 0 ? tripToEdit.stops : [{ order: 1, location: '', arrivalTime: '' }]);
      } else {
        const firstBk = bookings[0];
        setBookingId(firstBk ? firstBk.id : '');
        setVehicleId(vehicles[0]?.id || '');
        setDriverId(drivers[0]?.id || '');
        setLegType('bridal_lead');
        setPickupLocation(firstBk?.carDetails?.pickupLocation || 'فندق ماريوت الزمالك');
        setDestinationLocation(firstBk?.carDetails?.destinationLocation || 'قاعة الماسة - مدينة نصر');
        setScheduledDate(firstBk?.eventDate || new Date().toISOString().split('T')[0]);
        setScheduledStartTime(firstBk?.startTime || '16:00');
        setScheduledEndTime(firstBk?.endTime || '22:00');
        setPreparationBufferMinutes('60');
        setPostTripBufferMinutes('45');
        setDriverCompensationAmount('750');
        setNotes('');
        setStops([
          { order: 1, location: 'صالون الكوافير بالزمالك', arrivalTime: '16:00' },
          { order: 2, location: 'جلسة التصوير بالحديقة', arrivalTime: '18:00' },
        ]);
      }
    }
  }, [isOpen, tripToEdit]);

  // When booking changes, auto-fill event date and locations
  const handleBookingChange = (bId: string) => {
    setBookingId(bId);
    const bk = bookings.find((b) => b.id === bId);
    if (bk) {
      if (bk.eventDate) setScheduledDate(bk.eventDate);
      if (bk.startTime) setScheduledStartTime(bk.startTime);
      if (bk.endTime) setScheduledEndTime(bk.endTime);
      if (bk.carDetails?.pickupLocation) setPickupLocation(bk.carDetails.pickupLocation);
      if (bk.carDetails?.destinationLocation) setDestinationLocation(bk.carDetails.destinationLocation);
      if (bk.carDetails?.vehicleId) setVehicleId(bk.carDetails.vehicleId);
      if (bk.carDetails?.driverId) setDriverId(bk.carDetails.driverId);
    }
  };

  const handleAddStop = () => {
    setStops([...stops, { order: stops.length + 1, location: '', arrivalTime: '' }]);
  };

  const handleRemoveStop = (idx: number) => {
    const filtered = stops.filter((_, i) => i !== idx).map((s, i) => ({ ...s, order: i + 1 }));
    setStops(filtered);
  };

  const handleUpdateStop = (idx: number, field: keyof TripStop, val: any) => {
    const updated = [...stops];
    updated[idx] = { ...updated[idx], [field]: val };
    setStops(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!businessId) {
      setErrorMsg('سياق المنشأة غير متوفر. يرجى اختيار النشاط التجاري أولاً.');
      return;
    }
    if (!hasPermission('cars.manage_bookings')) {
      setErrorMsg('غير مصرح لك بجدولة أو تعديل رحلات سيارات الزفاف (صلاحية cars.manage_bookings مطلوبة).');
      return;
    }
    if (!bookingId) {
      setErrorMsg('يرجى اختيار العقد التجاري المرتبط بالرحلة.');
      return;
    }
    if (!vehicleId) {
      setErrorMsg('يرجى تحديد سيارة الزفاف للرحلة.');
      return;
    }
    if (!pickupLocation.trim() || !destinationLocation.trim()) {
      setErrorMsg('يرجى تحديد موقع الاستلام وموقع الوصول النهائي.');
      return;
    }

    const selectedBooking = bookings.find((b) => b.id === bookingId);
    const bNum = selectedBooking?.bookingNumber || 'BK-CAR-TRIP';

    const cleanStops = stops.filter((s) => s.location && s.location.trim().length > 0);

    const tripData: CarTrip = {
      id: tripToEdit ? tripToEdit.id : `trip_car_${Date.now()}`,
      bookingId,
      bookingNumber: bNum,
      businessId,
      branchId: branchId || selectedBooking?.branchId || vehicles.find((v) => v.id === vehicleId)?.branchId || 'br_cars_cairo',
      providerId: currentProvider?.id || 'prov_egypt_1',
      vehicleId,
      driverId: driverId || undefined,
      legType,
      pickupLocation: pickupLocation.trim(),
      destinationLocation: destinationLocation.trim(),
      stops: cleanStops,
      scheduledDate,
      scheduledStartTime,
      scheduledEndTime,
      preparationBufferMinutes: Math.max(0, parseInt(preparationBufferMinutes) || 60),
      postTripBufferMinutes: Math.max(0, parseInt(postTripBufferMinutes) || 45),
      driverCompensationAmount: Math.max(0, parseFloat(driverCompensationAmount) || 0),
      status: tripToEdit ? tripToEdit.status : 'scheduled',
      notes: notes.trim() || undefined,
      createdAt: tripToEdit ? tripToEdit.createdAt : new Date().toISOString(),
    };

    try {
      carV2Storage.saveTrip(tripData);
      onSaved();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'حدث خطأ أثناء جدولة الرحلة.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={tripToEdit ? 'تعديل تفاصيل رحلة الزفاف التشغيلية' : 'إصدار أمر تشغيل ورحلة زفاف جديدة'}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl font-medium flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Select
            label="العقد التجاري المرتبط (Booking) *"
            value={bookingId}
            onChange={(e) => handleBookingChange(e.target.value)}
            options={bookings.map((b) => ({
              value: b.id,
              label: `${b.bookingNumber} - ${b.eventDate} (${b.carDetails?.vehicleName || 'عقد زفاف'})`,
            }))}
            required
          />

          <Select
            label="نوع مسار الرحلة في الموكب *"
            value={legType}
            onChange={(e) => setLegType(e.target.value as TripLegType)}
            options={[
              { value: 'bridal_lead', label: 'سيارة العروسين الرئيسية (Lead Bridal Car)' },
              { value: 'family_convoy', label: 'موكب أهل العروسين والوصيفات (Family Convoy)' },
              { value: 'photoshoot_shuttle', label: 'جولة السيشن والتصوير الخارجي (Photoshoot)' },
              { value: 'after_party_return', label: 'التوصيل للفندق بعد انتهاء الفرح (Return Transfer)' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Select
            label="سيارة الزفاف المخصصة *"
            value={vehicleId}
            onChange={(e) => setVehicleId(e.target.value)}
            options={vehicles.map((v) => ({
              value: v.id,
              label: `${v.make} ${v.model} (${v.plateNumber}) - ${v.status === 'available' ? 'متاحة' : v.status}`,
            }))}
            required
          />

          <Select
            label="الكابتن / سائق الزفاف"
            value={driverId}
            onChange={(e) => setDriverId(e.target.value)}
            options={[
              { value: '', label: '-- بدون سائق (تسليم قيادة ذاتية) --' },
              ...drivers.map((d) => ({
                value: d.id,
                label: `${d.name} (${d.phone}) - ${d.status === 'available' ? 'متاح' : d.status}`,
              })),
            ]}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label="تاريخ الرحلة *"
            type="date"
            value={scheduledDate}
            onChange={(e) => setScheduledDate(e.target.value)}
            required
          />
          <Input
            label="وقت بدء التواجد *"
            type="time"
            value={scheduledStartTime}
            onChange={(e) => setScheduledStartTime(e.target.value)}
            required
          />
          <Input
            label="وقت انتهاء الرحلة *"
            type="time"
            value={scheduledEndTime}
            onChange={(e) => setScheduledEndTime(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#F8FAFC] p-3 rounded-xl border border-[#E2E8F0]">
          <Input
            label="هامش تزيين وتجهيز (دقيقة)"
            type="number"
            value={preparationBufferMinutes}
            onChange={(e) => setPreparationBufferMinutes(e.target.value)}
            min="0"
          />
          <Input
            label="هامش عودة وفحص (دقيقة)"
            type="number"
            value={postTripBufferMinutes}
            onChange={(e) => setPostTripBufferMinutes(e.target.value)}
            min="0"
          />
          <Input
            label={`مكافأة السائق الفعلية (${currency})`}
            type="number"
            value={driverCompensationAmount}
            onChange={(e) => setDriverCompensationAmount(e.target.value)}
            min="0"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label="موقع استلام العروسين أول المشوار *"
            value={pickupLocation}
            onChange={(e) => setPickupLocation(e.target.value)}
            placeholder="مثال: فندق ماريوت الزمالك / صالون التجميل"
            required
          />
          <Input
            label="الوجهة النهائية للرحلة *"
            value={destinationLocation}
            onChange={(e) => setDestinationLocation(e.target.value)}
            placeholder="مثال: فندق فورسيزونز / قاعة الزفاف"
            required
          />
        </div>

        {/* Structured Route Stops */}
        <div className="space-y-2 pt-2 border-t border-[#F1F5F9]">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-[#1E293B]">محطات التوقف وجلسات التصوير الوسيطة (Stops)</label>
            <Button type="button" variant="secondary" size="sm" onClick={handleAddStop} icon={<Plus className="w-3.5 h-3.5" />}>
              إضافة محطة
            </Button>
          </div>

          <div className="space-y-2">
            {stops.map((stop, idx) => (
              <div key={idx} className="flex items-center gap-2 bg-[#F8FAFC] p-2 rounded-xl border border-[#E2E8F0]">
                <span className="w-6 h-6 rounded-full bg-[#582F8E] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <input
                  type="text"
                  placeholder="عنوان المحطة (مثال: قصر عابدين للتصوير)"
                  value={stop.location}
                  onChange={(e) => handleUpdateStop(idx, 'location', e.target.value)}
                  className="flex-1 text-xs p-1.5 border border-[#CBD5E1] rounded-lg bg-white text-[#1E293B]"
                />
                <input
                  type="time"
                  value={stop.arrivalTime || ''}
                  onChange={(e) => handleUpdateStop(idx, 'arrivalTime', e.target.value)}
                  className="w-24 text-xs p-1.5 border border-[#CBD5E1] rounded-lg bg-white text-[#1E293B]"
                />
                {stops.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveStop(idx)}
                    className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <Textarea
          label="ملاحظات وتوجيهات تشغيلية للكابتن"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="تعليمات الزي الرسمي، زينة السيارة، مسار كارتة الطريق السريع، شروط حفل الزفاف..."
          rows={2}
        />

        <div className="flex justify-end gap-2 pt-4 border-t border-[#E2E8F0]">
          <Button variant="secondary" type="button" onClick={onClose}>
            إلغاء
          </Button>
          <Button variant="primary" type="submit" className="bg-[#582F8E] hover:bg-[#6B3BA7] text-white font-bold">
            {tripToEdit ? 'حفظ التعديلات' : 'إصدار أمر تشغيل الرحلة'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
