import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { CarMaintenanceRecord, MaintenanceCategory } from '../types';
import { carStorage } from '../services/carStorage';
import { carV2Storage } from '../services/carV2Storage';
import { useAuth } from '../../../context/AuthContext';
import { Wrench, Calendar, Clock, DollarSign, AlertTriangle } from 'lucide-react';

interface CarMaintenanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  recordToEdit?: CarMaintenanceRecord | null;
  preselectedVehicleId?: string;
  onSaved: () => void;
}

export const CarMaintenanceModal: React.FC<CarMaintenanceModalProps> = ({
  isOpen,
  onClose,
  recordToEdit,
  preselectedVehicleId,
  onSaved,
}) => {
  const { currentBusiness, currentBranchId, currentProvider, currency, hasPermission } = useAuth();
  const businessId = currentBusiness?.id;
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const [vehicleId, setVehicleId] = useState('');
  const [category, setCategory] = useState<MaintenanceCategory>('routine_oil_filter');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [scheduledDate, setScheduledDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('13:00');
  const [cost, setCost] = useState('2500');
  const [workshopOrVendorName, setWorkshopOrVendorName] = useState('');
  const [invoiceRef, setInvoiceRef] = useState('');
  const [status, setStatus] = useState<CarMaintenanceRecord['status']>('scheduled');
  const [performedBy, setPerformedBy] = useState('');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const vehicles = businessId ? carStorage.getVehicles(businessId, branchId) : [];

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      if (recordToEdit) {
        setVehicleId(recordToEdit.vehicleId);
        setCategory(recordToEdit.category);
        setTitle(recordToEdit.title);
        setDescription(recordToEdit.description);
        setScheduledDate(recordToEdit.scheduledDate);
        setStartTime(recordToEdit.startTime);
        setEndTime(recordToEdit.endTime);
        setCost(String(recordToEdit.cost || 0));
        setWorkshopOrVendorName(recordToEdit.workshopOrVendorName || '');
        setInvoiceRef(recordToEdit.invoiceRef || '');
        setStatus(recordToEdit.status);
        setPerformedBy(recordToEdit.performedBy || '');
        setNotes(recordToEdit.notes || '');
      } else {
        setVehicleId(preselectedVehicleId || vehicles[0]?.id || '');
        setCategory('routine_oil_filter');
        setTitle('صيانة دورية وتغيير زيت وفلاتر');
        setDescription('تغيير زيت المحرك التخليقي وفلتر الزيت وفحص السيور ونظام التعليق الهوائي');
        setScheduledDate(new Date().toISOString().split('T')[0]);
        setStartTime('09:00');
        setEndTime('14:00');
        setCost('3000');
        setWorkshopOrVendorName('مركز خدمة معتمد');
        setInvoiceRef('');
        setStatus('scheduled');
        setPerformedBy('');
        setNotes('');
      }
    }
  }, [isOpen, recordToEdit, preselectedVehicleId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!businessId) {
      setErrorMsg('سياق المنشأة غير متوفر. يرجى اختيار النشاط التجاري أولاً.');
      return;
    }
    if (!hasPermission('cars.manage_vehicles')) {
      setErrorMsg('غير مصرح لك بإدارة أوامر الصيانة (صلاحية cars.manage_vehicles مطلوبة).');
      return;
    }
    if (!vehicleId) {
      setErrorMsg('يرجى تحديد السيارة المراد إدخالها في الصيانة.');
      return;
    }
    if (!title.trim()) {
      setErrorMsg('عنوان أو سبب أمر الصيانة مطلوب.');
      return;
    }
    if (!scheduledDate || !startTime || !endTime) {
      setErrorMsg('تاريخ وتوقيت الصيانة مطلوب.');
      return;
    }

    const selectedVeh = vehicles.find((v) => v.id === vehicleId);

    const record: CarMaintenanceRecord = {
      id: recordToEdit ? recordToEdit.id : `maint_rec_${Date.now()}`,
      businessId,
      branchId: branchId || selectedVeh?.branchId || 'br_cars_cairo',
      providerId: currentProvider?.id || 'prov_egypt_1',
      vehicleId,
      category,
      title: title.trim(),
      description: description.trim(),
      scheduledDate,
      startTime,
      endTime,
      cost: Math.max(0, parseFloat(cost) || 0),
      workshopOrVendorName: workshopOrVendorName.trim() || undefined,
      invoiceRef: invoiceRef.trim() || undefined,
      status,
      completedDate: status === 'completed' ? new Date().toISOString() : undefined,
      performedBy: performedBy.trim() || undefined,
      notes: notes.trim() || undefined,
      createdAt: recordToEdit ? recordToEdit.createdAt : new Date().toISOString(),
    };

    try {
      carV2Storage.saveMaintenanceRecord(record);
      onSaved();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'حدث خطأ أثناء حفظ أمر الصيانة.');
    }
  };

  const categoryOptions: Array<{ value: MaintenanceCategory; label: string }> = [
    { value: 'routine_oil_filter', label: 'تغيير زيت وفلاتر دورية (Oil & Filters)' },
    { value: 'tire_service', label: 'صيانة وتبديل إطارات وضبط زوايا (Tires)' },
    { value: 'brake_system', label: 'تيل وطنابير وفرامل (Brakes)' },
    { value: 'detailing_deep_clean', label: 'تلميع ونانو سيراميك زفاف (VIP Detailing)' },
    { value: 'air_conditioning', label: 'صيانة وشحن تكييف (A/C Service)' },
    { value: 'suspension_shocks', label: 'نظام التعليق الهوائي والمساعدين (Suspension)' },
    { value: 'periodic_inspection', label: 'فحص فني وتجديد تراخيص المرور (Inspection)' },
    { value: 'emergency_repair', label: 'إصلاح طارئ أو عطل ميكانيكي (Emergency)' },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={recordToEdit ? 'تعديل أمر صيانة دورية' : 'إصدار أمر صيانة وتجهيز فني للسيارة'}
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
            label="السيارة المراد صيانتها *"
            value={vehicleId}
            onChange={(e) => setVehicleId(e.target.value)}
            options={vehicles.map((v) => ({
              value: v.id,
              label: `${v.make} ${v.model} (${v.plateNumber})`,
            }))}
            required
          />

          <Select
            label="تصنيف الصيانة *"
            value={category}
            onChange={(e) => setCategory(e.target.value as MaintenanceCategory)}
            options={categoryOptions}
          />
        </div>

        <Input
          label="عنوان / بيان أمر الصيانة *"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="مثال: صيانة الـ 40,000 كم وتبديل تيل الفرامل الأمامي"
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label="تاريخ حجز الصيانة *"
            type="date"
            value={scheduledDate}
            onChange={(e) => setScheduledDate(e.target.value)}
            required
          />
          <Input
            label="وقت بدء الصيانة *"
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            required
          />
          <Input
            label="وقت انتهاء الصيانة والتسليم *"
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#F8FAFC] p-3 rounded-xl border border-[#E2E8F0]">
          <Input
            label={`التكلفة الإجمالية للصيانة (${currency})`}
            type="number"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
            min="0"
            required
          />
          <Input
            label="اسم الورشة أو مركز الخدمة"
            value={workshopOrVendorName}
            onChange={(e) => setWorkshopOrVendorName(e.target.value)}
            placeholder="مثال: غبور أوتو / مركز المهندسين"
          />
          <Select
            label="حالة أمر الصيانة *"
            value={status}
            onChange={(e) => setStatus(e.target.value as CarMaintenanceRecord['status'])}
            options={[
              { value: 'scheduled', label: 'مجدولة بانتظار الدخول' },
              { value: 'in_progress', label: 'قيد التنفيذ بالورشة (حجز السيارة)' },
              { value: 'completed', label: 'مكتملة ومستلمة' },
              { value: 'cancelled', label: 'ملغاة' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="رقم فاتورة الورشة / إيصال الصيانة"
            value={invoiceRef}
            onChange={(e) => setInvoiceRef(e.target.value)}
            placeholder="مثال: INV-SRV-9081"
          />
          <Input
            label="اسم المشرف / مهندس الاستلام"
            value={performedBy}
            onChange={(e) => setPerformedBy(e.target.value)}
            placeholder="مثال: المهندس عصام فهمي"
          />
        </div>

        <Textarea
          label="تفاصيل الأعمال وقطع الغيار المستبدلة"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="تفاصيل الزيوت المستبدلة، فحص الفرامل، فحص الكمبيوتر، الملاحظات الفنية..."
          rows={3}
        />

        <div className="flex justify-end gap-2 pt-4 border-t border-[#E2E8F0]">
          <Button variant="secondary" type="button" onClick={onClose}>
            إلغاء
          </Button>
          <Button variant="primary" type="submit" className="bg-[#582F8E] hover:bg-[#6B3BA7] text-white font-bold">
            {recordToEdit ? 'حفظ التعديلات' : 'تسجيل أمر الصيانة'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
