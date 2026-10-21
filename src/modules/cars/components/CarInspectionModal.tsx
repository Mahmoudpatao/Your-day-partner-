import React, { useState } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { CarInspectionSheet, CarTrip } from '../types';
import { carV2Storage } from '../services/carV2Storage';
import { CheckCircle2, ShieldCheck, Gauge, AlertTriangle } from 'lucide-react';

interface CarInspectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: CarTrip | null;
  type: 'pre_trip_handover' | 'post_trip_return';
  onSaved: () => void;
}

export const CarInspectionModal: React.FC<CarInspectionModalProps> = ({
  isOpen,
  onClose,
  trip,
  type,
  onSaved,
}) => {
  if (!trip) return null;

  const [inspectorName, setInspectorName] = useState('مسؤول تشغيل الأسطول');
  const [odometerKm, setOdometerKm] = useState(
    String(type === 'pre_trip_handover' ? trip.startOdometerKm || 18500 : trip.endOdometerKm || 18600)
  );
  const [fuelLevelQuarter, setFuelLevelQuarter] = useState<'1' | '2' | '3' | '4'>('4');
  const [exteriorCleanliness, setExteriorCleanliness] = useState<CarInspectionSheet['exteriorCleanliness']>('spotless');
  const [interiorCondition, setInteriorCondition] = useState<CarInspectionSheet['interiorCondition']>('flawless');
  const [acAirConditioningWorking, setAcAirConditioningWorking] = useState(true);
  const [soundSystemAndScreensWorking, setSoundSystemAndScreensWorking] = useState(true);
  const [decorRibbonsSafelyMounted, setDecorRibbonsSafelyMounted] = useState(true);
  const [existingScratchesOrDamages, setExistingScratchesOrDamages] = useState('');
  const [customerSignatureOrAcknowledgment, setCustomerSignatureOrAcknowledgment] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const odo = parseInt(odometerKm);
    if (isNaN(odo) || odo < 0) {
      setErrorMsg('قراءة العداد غير صالحة.');
      return;
    }

    const sheet: CarInspectionSheet = {
      id: `insp_${type === 'pre_trip_handover' ? 'pre' : 'post'}_${Date.now()}`,
      tripId: trip.id,
      bookingId: trip.bookingId,
      vehicleId: trip.vehicleId,
      driverId: trip.driverId,
      inspectorName: inspectorName.trim(),
      type,
      inspectionTimestamp: new Date().toISOString(),
      odometerKm: odo,
      fuelLevelQuarter: parseInt(fuelLevelQuarter) as 1 | 2 | 3 | 4,
      exteriorCleanliness,
      interiorCondition,
      acAirConditioningWorking,
      soundSystemAndScreensWorking,
      decorRibbonsSafelyMounted,
      existingScratchesOrDamages: existingScratchesOrDamages.trim() || undefined,
      customerSignatureOrAcknowledgment,
      createdAt: new Date().toISOString(),
    };

    try {
      carV2Storage.saveInspection(sheet);
      onSaved();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'حدث خطأ أثناء حفظ كشف المعاينة.');
    }
  };

  const isPre = type === 'pre_trip_handover';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isPre ? 'كشف فحص وتسليم السيارة قبل انطلاق الزفة (Pre-Trip Handover)' : 'كشف فحص واستلام السيارة بعد عودة الزفة (Post-Trip Return)'}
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
            <span className="text-[#64748B]">المسار المجدول:</span>
            <span className="font-medium text-[#1E293B]">{trip.pickupLocation} ➔ {trip.destinationLocation}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="اسم القائم بالفحص الفني *"
            value={inspectorName}
            onChange={(e) => setInspectorName(e.target.value)}
            required
          />
          <Input
            label="قراءة عداد السرعة (كم) *"
            type="number"
            value={odometerKm}
            onChange={(e) => setOdometerKm(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Select
            label="مستوى الوقود *"
            value={fuelLevelQuarter}
            onChange={(e) => setFuelLevelQuarter(e.target.value as any)}
            options={[
              { value: '4', label: 'ممتلئ كامل (Full 4/4)' },
              { value: '3', label: 'ثلاثة أرباع (3/4)' },
              { value: '2', label: 'نصف التانك (2/4)' },
              { value: '1', label: 'الربع (1/4 - يحتاج تموين)' },
            ]}
          />
          <Select
            label="نظافة الطلاء الخارجي *"
            value={exteriorCleanliness}
            onChange={(e) => setExteriorCleanliness(e.target.value as any)}
            options={[
              { value: 'spotless', label: 'لامع ونظيف تماماً' },
              { value: 'good', label: 'جيد ومقبول' },
              { value: 'dusty', label: 'غبار خفيف بحاجة لمسح' },
              { value: 'dirty', label: 'بحاجة لغسيل كامل' },
            ]}
          />
          <Select
            label="حالة الصالون الداخلي *"
            value={interiorCondition}
            onChange={(e) => setInteriorCondition(e.target.value as any)}
            options={[
              { value: 'flawless', label: 'معقم وبحالة الزيرو' },
              { value: 'good', label: 'نظيف وجيد' },
              { value: 'needs_cleaning', label: 'بحاجة لتنظيف وتطهير' },
            ]}
          />
        </div>

        {/* Electrical & Equipment Checkboxes */}
        <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] space-y-2 text-xs">
          <label className="font-bold text-[#1E293B] block">الفحص الوظيفي للأنظمة الفاخرة:</label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={acAirConditioningWorking}
                onChange={(e) => setAcAirConditioningWorking(e.target.checked)}
                className="rounded border-gray-300 text-[#582F8E] focus:ring-[#582F8E]"
              />
              <span className="text-[#1E293B]">التكييف يعمل بكفاءة</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={soundSystemAndScreensWorking}
                onChange={(e) => setSoundSystemAndScreensWorking(e.target.checked)}
                className="rounded border-gray-300 text-[#582F8E] focus:ring-[#582F8E]"
              />
              <span className="text-[#1E293B]">الشاشات والساوند سيستم</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={decorRibbonsSafelyMounted}
                onChange={(e) => setDecorRibbonsSafelyMounted(e.target.checked)}
                className="rounded border-gray-300 text-[#582F8E] focus:ring-[#582F8E]"
              />
              <span className="text-[#1E293B]">تثبيت الزهور آمن للدهان</span>
            </label>
          </div>
        </div>

        <Textarea
          label="أي خدوش أو ملاحظات فنية ملحوظة"
          value={existingScratchesOrDamages}
          onChange={(e) => setExistingScratchesOrDamages(e.target.value)}
          placeholder="مثال: لا توجد أي خدوش مسبقة، إطارات بحالة ممتازة، الفرش الجلدي سليم تماماً..."
          rows={2}
        />

        <div className="flex items-center gap-2 pt-2">
          <input
            type="checkbox"
            id="ack"
            checked={customerSignatureOrAcknowledgment}
            onChange={(e) => setCustomerSignatureOrAcknowledgment(e.target.checked)}
            className="rounded border-gray-300 text-[#582F8E] focus:ring-[#582F8E]"
          />
          <label htmlFor="ack" className="text-xs text-[#1E293B] font-semibold cursor-pointer">
            إقرار بمطابقة الفحص الفني وتوقيع استلام الكابتن / العميل
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t border-[#E2E8F0]">
          <Button variant="secondary" type="button" onClick={onClose}>
            إلغاء
          </Button>
          <Button variant="primary" type="submit" className="bg-[#582F8E] hover:bg-[#6B3BA7] text-white font-bold">
            اعتماد وحفظ كشف الفحص
          </Button>
        </div>
      </form>
    </Modal>
  );
};
