import React, { useState, useEffect } from 'react';
import { Clock, Calendar, CheckCircle2, AlertTriangle, User, Shirt, MapPin } from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { SmartFittingAppointment, FittingTypeV2 } from '../types/v2';
import { dressV2Storage } from '../services/dressV2Storage';
import { dressStorage } from '../services/dressStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';

interface SmartFittingModalProps {
  isOpen: boolean;
  onClose: () => void;
  appointment?: SmartFittingAppointment | null;
  onSaved?: () => void;
}

const FITTING_TYPE_LABELS: Record<FittingTypeV2, string> = {
  initial_consultation: 'استشارة وتجربة أولى (First Consultation)',
  first_fitting: 'بروفة القياس الأولى (First Fitting)',
  alteration_fitting: 'بروفة تفقد التعديلات (Alteration Check)',
  second_fitting: 'البروفة الثانية (Second Fitting)',
  final_fitting: 'البروفة النهائية وتنسيق الإكسسوارات (Final Look)',
  pickup: 'استلام الفستان والملحقات (Dress Pickup)',
  return_inspection: 'فحص الاسترجاع وتسوية التأمين (Return & Inspection)',
};

export const SmartFittingModal: React.FC<SmartFittingModalProps> = ({
  isOpen,
  onClose,
  appointment,
  onSaved,
}) => {
  const { currentBusiness, currentBranch, currentProvider, hasPermission } = useAuth();
  const branches = storage.getBranches(currentBusiness?.id);
  const customers = storage.getCustomers(currentProvider?.id);
  const dresses = dressStorage.getDresses(currentBusiness?.id);
  const employees = storage.getEmployees(currentProvider?.id);
  const rooms = dressV2Storage.getFittingRooms(currentBusiness?.id);

  const [customerId, setCustomerId] = useState('');
  const [dressId, setDressId] = useState('');
  const [branchId, setBranchId] = useState('');
  const [fittingType, setFittingType] = useState<FittingTypeV2>('first_fitting');
  const [fittingDate, setFittingDate] = useState('');
  const [startTime, setStartTime] = useState('16:00');
  const [endTime, setEndTime] = useState('17:15');
  const [fittingRoomId, setFittingRoomId] = useState('');
  const [assignedStylistId, setAssignedStylistId] = useState('');
  const [assignedTailorId, setAssignedTailorId] = useState('');
  const [clientNotes, setClientNotes] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [status, setStatus] = useState<SmartFittingAppointment['status']>('scheduled');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setErrorMsg('');
      setSuccessMsg('');
      if (appointment) {
        setCustomerId(appointment.customerId);
        setDressId(appointment.dressId);
        setBranchId(appointment.branchId || '');
        setFittingType(appointment.fittingType);
        setFittingDate(appointment.fittingDate);
        setStartTime(appointment.startTime);
        setEndTime(appointment.endTime);
        setFittingRoomId(appointment.fittingRoomId);
        setAssignedStylistId(appointment.assignedStylistId);
        setAssignedTailorId(appointment.assignedTailorId || '');
        setClientNotes(appointment.clientNotes || '');
        setInternalNotes(appointment.internalNotes || '');
        setStatus(appointment.status);
      } else {
        setCustomerId(customers[0]?.id || '');
        setDressId(dresses[0]?.id || '');
        setBranchId(currentBranch?.id !== 'all' ? currentBranch?.id || '' : branches[0]?.id || '');
        setFittingType('first_fitting');
        setFittingDate(new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
        setStartTime('16:00');
        setEndTime('17:15');
        setFittingRoomId(rooms[0]?.id || '');
        setAssignedStylistId(employees[0]?.id || '');
        setAssignedTailorId('');
        setClientNotes('');
        setInternalNotes('');
        setStatus('scheduled');
      }
    }
  }, [isOpen, appointment, currentBranch, branches]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasPermission('dress.manage_fittings') && !hasPermission('dress.create')) {
      setErrorMsg('غير مصرح لك بحجز أو جدولة مواعيد البروفات.');
      return;
    }
    if (!currentBusiness?.id) {
      setErrorMsg('سياق المنشأة غير متوفر. لا يمكن حجز موعد البروفة.');
      return;
    }
    const selectedRoom = rooms.find((r) => r.id === fittingRoomId);
    const resolvedBranchId =
      branchId ||
      selectedRoom?.branchId ||
      (currentBranch?.id !== 'all' ? currentBranch?.id : undefined) ||
      branches[0]?.id;

    if (!resolvedBranchId) {
      setErrorMsg('يرجى تحديد فرع الأتيليه التابع له موعد البروفة.');
      return;
    }
    if (!customerId || !dressId || !fittingDate || !startTime || !endTime || !fittingRoomId || !assignedStylistId) {
      setErrorMsg('يرجى ملء كافة الحقول الأساسية (العروس، الفستان، التاريخ، الوقت، الغرفة، والستايلست).');
      return;
    }

    // Collision Check
    const collision = dressV2Storage.checkFittingCollision({
      businessId: currentBusiness.id,
      fittingRoomId,
      assignedStylistId,
      dressId,
      fittingDate,
      startTime,
      endTime,
      excludeAppointmentId: appointment?.id,
    });

    if (collision.hasConflict) {
      setErrorMsg(`تعارض زمني غير مسموح: ${collision.reason}`);
      return;
    }

    const appt: SmartFittingAppointment = {
      id: appointment?.id || 'fit_appt_' + Date.now(),
      businessId: currentBusiness.id,
      branchId: resolvedBranchId,
      customerId,
      dressId,
      fittingType,
      fittingDate,
      startTime,
      endTime,
      fittingRoomId,
      assignedStylistId,
      assignedTailorId: assignedTailorId || undefined,
      status,
      clientNotes,
      internalNotes,
      createdAt: appointment?.createdAt || new Date().toISOString(),
    };

    dressV2Storage.saveSmartFitting(appt);
    setSuccessMsg('تم تأكيد وجدولة موعد البروفة بنجاح بدون أي تعارض زمني!');
    setTimeout(() => {
      onSaved?.();
      onClose();
    }, 800);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={appointment ? 'تعديل موعد البروفة' : 'حجز وتأكيد موعد بروفة ذكي (Smart Fitting)'}
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-right font-['Cairo']">
        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select
            label="العروس *"
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
            options={customers.map((c) => ({ value: c.id, label: `${c.name} (${c.phone})` }))}
          />
          <Select
            label="فستان الزفاف التجريبي *"
            value={dressId}
            onChange={(e) => setDressId(e.target.value)}
            options={dresses.map((d) => ({ value: d.id, label: `${d.name} (${d.code})` }))}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select
            label="نوع ومرحلة البروفة *"
            value={fittingType}
            onChange={(e) => setFittingType(e.target.value as SmartFittingAppointment['fittingType'])}
            options={Object.entries(FITTING_TYPE_LABELS).map(([k, v]) => ({ value: k, label: v }))}
          />
          <Select
            label="غرفة القياس والتجهيز *"
            value={fittingRoomId}
            onChange={(e) => setFittingRoomId(e.target.value)}
            options={rooms.map((r) => ({ value: r.id, label: r.name }))}
          />
        </div>

        {/* Date & Time Interval */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-[#F8FAFC] rounded-2xl border border-[#E2E8F0]">
          <Input
            label="تاريخ البروفة *"
            type="date"
            value={fittingDate}
            onChange={(e) => setFittingDate(e.target.value)}
            required
          />
          <Input
            label="وقت البدء *"
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            required
          />
          <Input
            label="وقت الانتهاء *"
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select
            label="منسقة المظهر / الستايلست المسؤولة *"
            value={assignedStylistId}
            onChange={(e) => setAssignedStylistId(e.target.value)}
            options={employees.map((emp) => ({ value: emp.id, label: emp.name }))}
          />
          <Select
            label="الترزي المرافق (اختياري للتعديل)"
            value={assignedTailorId}
            onChange={(e) => setAssignedTailorId(e.target.value)}
            options={[
              { value: '', label: 'بدون حضور ترزي' },
              ...employees.map((emp) => ({ value: emp.id, label: emp.name })),
            ]}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="ملاحظات العروس وتفضيلاتها"
            value={clientNotes}
            onChange={(e) => setClientNotes(e.target.value)}
            placeholder="e.g. ترغب في تجربة التاج مع الطرحة"
          />
          <Input
            label="توجيهات داخلية لفريق العمل"
            value={internalNotes}
            onChange={(e) => setInternalNotes(e.target.value)}
            placeholder="e.g. كي الفستان بالبخار الرأسي قبل الموعد بـ ساعتين"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary" icon={<Clock className="w-4 h-4" />}>
            تأكيد وجدولة الموعد
          </Button>
        </div>
      </form>
    </Modal>
  );
};
