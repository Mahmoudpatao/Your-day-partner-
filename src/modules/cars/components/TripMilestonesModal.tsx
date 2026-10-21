import React, { useState } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { CarTrip, TripOperationalStatus } from '../types';
import { carV2Storage } from '../services/carV2Storage';
import { CheckCircle2, Clock, MapPin, Gauge, AlertTriangle } from 'lucide-react';

interface TripMilestonesModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: CarTrip | null;
  onUpdated: () => void;
}

export const TripMilestonesModal: React.FC<TripMilestonesModalProps> = ({
  isOpen,
  onClose,
  trip,
  onUpdated,
}) => {
  if (!trip) return null;

  const [status, setStatus] = useState<TripOperationalStatus>(trip.status);
  const [actualTime, setActualTime] = useState(() => {
    return new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', hour12: false });
  });
  const [odometerKm, setOdometerKm] = useState<string>(
    String(trip.endOdometerKm || trip.startOdometerKm || '')
  );
  const [notes, setNotes] = useState(trip.notes || '');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const odo = odometerKm.trim() ? parseInt(odometerKm) : undefined;
    if (odo !== undefined && odo < 0) {
      setErrorMsg('قراءة العداد لا يمكن أن تكون سالبة.');
      return;
    }

    try {
      carV2Storage.updateTripMilestone(trip.id, status, actualTime, odo, notes.trim());
      onUpdated();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'حدث خطأ أثناء تحديث حالة الرحلة.');
    }
  };

  const statusOptions: Array<{ value: TripOperationalStatus; label: string }> = [
    { value: 'scheduled', label: '1. مجدولة بانتظار الانطلاق (Scheduled)' },
    { value: 'dispatched', label: '2. تحركت من الجراج للتجهيز (Dispatched from Garage)' },
    { value: 'at_pickup', label: '3. وصلت موقع العروسين / الكوافير (At Pickup Location)' },
    { value: 'in_transit', label: '4. الموكب في الطريق إلى القاعة (In Transit Convoy)' },
    { value: 'at_venue', label: '5. وصلت قاعة الزفاف / السيشن (Arrived at Venue)' },
    { value: 'completed', label: '6. اكتملت الرحلة وعادت للجراج (Completed & Returned)' },
    { value: 'cancelled', label: 'ملغاة (Cancelled)' },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`تحديث الحالة التشغيلية للرحلة [${trip.bookingNumber}]`}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl font-medium flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="bg-[#F8FAFC] p-3 rounded-xl border border-[#E2E8F0] space-y-1 text-xs">
          <div className="flex justify-between">
            <span className="text-[#64748B]">العقد التجاري:</span>
            <span className="font-bold text-[#1E293B]">{trip.bookingNumber}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#64748B]">مسار الاستلام والوجهة:</span>
            <span className="font-medium text-[#1E293B]">{trip.pickupLocation} ➔ {trip.destinationLocation}</span>
          </div>
        </div>

        <Select
          label="المرحلة التشغيلية الحالية *"
          value={status}
          onChange={(e) => setStatus(e.target.value as TripOperationalStatus)}
          options={statusOptions}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="الوقت الفعلي لتسجيل المرحلة *"
            type="time"
            value={actualTime}
            onChange={(e) => setActualTime(e.target.value)}
            required
          />

          <Input
            label="قراءة عداد السيارة (كم)"
            type="number"
            value={odometerKm}
            onChange={(e) => setOdometerKm(e.target.value)}
            placeholder="مثال: 18550"
          />
        </div>

        <Textarea
          label="ملاحظات الموكب وحركة السير"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="أي تأخير مروري، انتظار إضافي، حالة العروسين، توقف مفاجئ..."
          rows={3}
        />

        <div className="flex justify-end gap-2 pt-4 border-t border-[#E2E8F0]">
          <Button variant="secondary" type="button" onClick={onClose}>
            إلغاء
          </Button>
          <Button variant="primary" type="submit" className="bg-[#582F8E] hover:bg-[#6B3BA7] text-white font-bold">
            تحديث المرحلة التشغيلية
          </Button>
        </div>
      </form>
    </Modal>
  );
};
