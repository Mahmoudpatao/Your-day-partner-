import React from 'react';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { CarTrip } from '../types';
import { carStorage } from '../services/carStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { Printer, Car, UserCheck, Calendar, Clock, MapPin, Shield, CheckCircle2, Phone } from 'lucide-react';

interface ChauffeurTripSheetModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: CarTrip | null;
}

export const ChauffeurTripSheetModal: React.FC<ChauffeurTripSheetModalProps> = ({
  isOpen,
  onClose,
  trip,
}) => {
  const { currentBusiness, currency } = useAuth();

  if (!isOpen || !trip) return null;

  const vehicle = carStorage.getVehicleById(trip.vehicleId);
  const driver = trip.driverId ? carStorage.getDriverById(trip.driverId) : null;
  const booking = storage.getBookingById(trip.bookingId);
  const customer = booking ? storage.getCustomerById(booking.customerId) : null;
  const wedding = booking?.weddingId ? storage.getWeddingById(booking.weddingId) : null;

  const handlePrint = () => {
    window.print();
  };

  const legLabel =
    trip.legType === 'bridal_lead'
      ? 'سيارة العروسين الرسمية (Lead Bridal Car)'
      : trip.legType === 'family_convoy'
      ? 'موكب أهل العروسين والوصيفات (Family Convoy)'
      : trip.legType === 'photoshoot_shuttle'
      ? 'جولة جلسة التصوير والسيشن (Photoshoot Shuttle)'
      : 'رحلة العودة لجناح الفندق (Return Transfer)';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`أمر تشغيل وخط سير زفاف رسمي (Chauffeur Trip Waybill) - [${trip.bookingNumber}]`}
      maxWidth="3xl"
    >
      <div className="space-y-6 text-[#1E293B]">
        {/* Printable Paper Canvas */}
        <div className="bg-white p-6 rounded-2xl border-2 border-[#CBD5E1] shadow-xs space-y-6 print:border-none print:p-0">
          {/* Header */}
          <div className="flex items-center justify-between border-b-2 border-[#582F8E] pb-4">
            <div>
              <span className="text-[11px] font-bold tracking-wider text-[#582F8E] uppercase">
                {currentBusiness?.name || 'منظومة سيارات الزفاف والليموزين الملكية'}
              </span>
              <h2 className="text-xl font-black text-[#1E293B] mt-0.5">
                أمر تشغيل ومسار رحلة موكب زفاف
              </h2>
              <p className="text-xs text-[#64748B]">
                عقد موثق رقم: <span className="font-bold text-[#1E293B]">{trip.bookingNumber}</span> • كود الرحلة: <span className="font-mono">{trip.id}</span>
              </p>
            </div>
            <div className="text-end">
              <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-purple-50 text-[#582F8E] border border-purple-200">
                {legLabel}
              </span>
              <p className="text-[11px] text-[#64748B] mt-1 font-semibold">
                تاريخ الرحلة: {trip.scheduledDate}
              </p>
            </div>
          </div>

          {/* Core Info Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            {/* Customer & Wedding */}
            <div className="bg-[#F8FAFC] p-3.5 rounded-xl border border-[#E2E8F0] space-y-1.5">
              <span className="font-bold text-[#582F8E] flex items-center gap-1.5 text-xs">
                <UserCheck className="w-4 h-4" /> العروسين وبيانات التواصل
              </span>
              <div className="pt-1">
                <span className="font-bold text-sm block">
                  {wedding ? `${wedding.groomName} & ${wedding.brideName}` : customer?.name || 'العميل الكريم'}
                </span>
                <span className="text-[#64748B] block mt-0.5">
                  هاتف العميل: <span className="font-mono text-[#1E293B]">{customer?.phone || '+20 100 000 0000'}</span>
                </span>
                {wedding?.venueName && (
                  <span className="text-[#64748B] block">
                    قاعة الفرح: <span className="font-semibold text-[#1E293B]">{wedding.venueName}</span>
                  </span>
                )}
              </div>
            </div>

            {/* Vehicle Details */}
            <div className="bg-[#F8FAFC] p-3.5 rounded-xl border border-[#E2E8F0] space-y-1.5">
              <span className="font-bold text-[#582F8E] flex items-center gap-1.5 text-xs">
                <Car className="w-4 h-4" /> سيارة الزفاف المسندة
              </span>
              <div className="pt-1">
                <span className="font-bold text-sm block">
                  {vehicle ? `${vehicle.make} ${vehicle.model}` : 'مرسيدس مايباخ'}
                </span>
                <span className="text-[#64748B] block mt-0.5">
                  رقم اللوحة: <span className="font-bold text-[#1E293B] px-1.5 py-0.5 bg-white border border-[#CBD5E1] rounded">{vehicle?.plateNumber || 'ق هـ ر 1984'}</span>
                </span>
                <span className="text-[#64748B] block">
                  اللون: <span className="text-[#1E293B]">{vehicle?.color || 'أبيض لؤلؤي'}</span> • الفئة: <span className="text-[#1E293B]">{vehicle?.category}</span>
                </span>
              </div>
            </div>

            {/* Chauffeur Details */}
            <div className="bg-[#F8FAFC] p-3.5 rounded-xl border border-[#E2E8F0] space-y-1.5">
              <span className="font-bold text-[#582F8E] flex items-center gap-1.5 text-xs">
                <Shield className="w-4 h-4" /> الكابتن المكلف بالتشغيل
              </span>
              <div className="pt-1">
                <span className="font-bold text-sm block">
                  {driver?.name || 'كابتن معتمد للزفة'}
                </span>
                <span className="text-[#64748B] block mt-0.5">
                  هاتف الكابتن: <span className="font-mono text-[#1E293B]">{driver?.phone || '+20 100 000 0000'}</span>
                </span>
                <span className="text-[#64748B] block">
                  الرخصة: <span className="text-[#1E293B]">{driver?.licenseInfo || 'درجة أولى سارية'}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Schedule & Buffers */}
          <div className="bg-[#FAF5FF] p-4 rounded-xl border border-purple-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <span className="text-purple-700 block font-bold">بدء التواجد والتجهيز</span>
              <span className="text-base font-black text-[#582F8E]">{trip.scheduledStartTime}</span>
              <span className="text-[10px] text-purple-600 block">(هامش: {trip.preparationBufferMinutes} دقيقة)</span>
            </div>
            <div>
              <span className="text-purple-700 block font-bold">نهاية الرحلة والعودة</span>
              <span className="text-base font-black text-[#582F8E]">{trip.scheduledEndTime}</span>
              <span className="text-[10px] text-purple-600 block">(هامش عودة: {trip.postTripBufferMinutes} دقيقة)</span>
            </div>
            <div>
              <span className="text-purple-700 block font-bold">الحالة التشغيلية</span>
              <span className="font-extrabold text-[#1E293B] block mt-1">
                {trip.status === 'completed'
                  ? 'مكتملة بنجاح'
                  : trip.status === 'in_transit'
                  ? 'الموكب في الطريق'
                  : 'مجدولة ومعتمدة'}
              </span>
            </div>
            <div>
              <span className="text-purple-700 block font-bold">مكافأة السائق المعتمدة</span>
              <span className="font-black text-[#1E293B] text-sm block mt-1">
                {trip.driverCompensationAmount} {currency}
              </span>
            </div>
          </div>

          {/* Ordered Itinerary & Stops */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-[#1E293B] flex items-center gap-1.5 border-b border-[#E2E8F0] pb-2">
              <MapPin className="w-4 h-4 text-[#582F8E]" /> خط السير المعتمد ومحطات التوقف بالتتابع:
            </h4>

            <div className="space-y-2">
              {/* Pickup */}
              <div className="flex items-center gap-3 p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs">
                <span className="px-2 py-1 rounded-md bg-emerald-700 text-white font-bold text-[11px]">
                  محطة الانطلاق
                </span>
                <span className="font-black text-[#1E293B]">{trip.pickupLocation}</span>
                <span className="ms-auto text-[#64748B] font-mono font-bold">الساعة: {trip.scheduledStartTime}</span>
              </div>

              {/* Stops */}
              {trip.stops && trip.stops.map((stop, idx) => (
                <div key={idx} className="flex items-center gap-3 p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs">
                  <span className="w-6 h-6 rounded-full bg-[#582F8E] text-white font-bold text-[11px] flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <span className="font-bold text-[#1E293B]">{stop.location}</span>
                  {stop.arrivalTime && (
                    <span className="ms-auto text-[#64748B] font-mono font-bold">وصول تقديري: {stop.arrivalTime}</span>
                  )}
                </div>
              ))}

              {/* Destination */}
              <div className="flex items-center gap-3 p-2.5 rounded-xl bg-purple-50/70 border border-purple-200 text-xs">
                <span className="px-2 py-1 rounded-md bg-[#582F8E] text-white font-bold text-[11px]">
                  الوصول للقاعة
                </span>
                <span className="font-black text-[#1E293B]">{trip.destinationLocation}</span>
                <span className="ms-auto text-[#64748B] font-mono font-bold">الساعة: {trip.scheduledEndTime}</span>
              </div>
            </div>
          </div>

          {/* Instructions */}
          <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-950 space-y-1">
            <span className="font-bold block">تعليمات الكابتن والسلامة:</span>
            <ul className="list-disc list-inside space-y-0.5 text-[11px] text-amber-900">
              <li>الالتزام التام بالبدلة الرسمية الكاملة واستقبال العروسين بفتح الأبواب بمظلة الحرير.</li>
              <li>التأكد من التثبيت الآمن لورود وزينة الكبوت دون التسبب بأي خدوش للطلاء.</li>
              <li>الالتزام بالسرعة القانونية أثناء مسار الزفة وعدم مخالفة قواعد السير والمرور.</li>
            </ul>
          </div>

          {/* Signatures */}
          <div className="pt-6 border-t-2 border-[#CBD5E1] grid grid-cols-3 gap-4 text-center text-xs text-[#64748B]">
            <div>
              <span className="block font-bold text-[#1E293B]">مسؤول تشغيل الأسطول</span>
              <span className="block mt-8 text-[11px]">التوقيع: ..........................</span>
            </div>
            <div>
              <span className="block font-bold text-[#1E293B]">كابتن الرحلة (السائق)</span>
              <span className="block mt-8 text-[11px]">التوقيع: ..........................</span>
            </div>
            <div>
              <span className="block font-bold text-[#1E293B]">استلام العميل / العريس</span>
              <span className="block mt-8 text-[11px]">التوقيع: ..........................</span>
            </div>
          </div>
        </div>

        {/* Modal Actions */}
        <div className="flex justify-between items-center pt-2">
          <Button variant="secondary" onClick={onClose}>
            إغلاق
          </Button>
          <Button
            variant="primary"
            onClick={handlePrint}
            icon={<Printer className="w-4 h-4" />}
            className="bg-[#582F8E] hover:bg-[#6B3BA7] text-white font-bold"
          >
            طباعة أمر التشغيل الرسمي
          </Button>
        </div>
      </div>
    </Modal>
  );
};
