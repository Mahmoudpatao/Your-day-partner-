import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { DJMaintenanceRecord, DJMaintenanceCategory } from '../types/v2';
import { djV2Storage } from '../services/djV2Storage';
import { useAuth } from '../../../context/AuthContext';
import { Wrench, AlertTriangle } from 'lucide-react';

interface DJMaintenanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  recordToEdit?: DJMaintenanceRecord | null;
  onSaved: () => void;
}

export const DJMaintenanceModal: React.FC<DJMaintenanceModalProps> = ({
  isOpen,
  onClose,
  recordToEdit,
  onSaved,
}) => {
  const { currentBusiness, currentBranchId, currentProvider, currency } = useAuth();
  const businessId = currentBusiness?.id;
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const [equipmentId, setEquipmentId] = useState('');
  const [category, setCategory] = useState<DJMaintenanceCategory>('preventive');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [scheduledDate, setScheduledDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('14:00');
  const [cost, setCost] = useState('750');
  const [vendorName, setVendorName] = useState('');
  const [status, setStatus] = useState<DJMaintenanceRecord['status']>('scheduled');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const equipmentList = businessId ? djV2Storage.getEquipment(businessId, branchId) : [];

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      if (recordToEdit) {
        setEquipmentId(recordToEdit.equipmentId);
        setCategory(recordToEdit.category);
        setTitle(recordToEdit.title);
        setDescription(recordToEdit.description);
        setScheduledDate(recordToEdit.scheduledDate);
        setStartTime(recordToEdit.startTime);
        setEndTime(recordToEdit.endTime);
        setCost(String(recordToEdit.cost || 0));
        setVendorName(recordToEdit.vendorOrTechnicianName || '');
        setStatus(recordToEdit.status);
        setNotes(recordToEdit.notes || '');
      } else {
        setEquipmentId(equipmentList[0]?.id || '');
        setCategory('preventive');
        setTitle('فحص وقائي وضبط ترددات ومكثفات');
        setDescription('');
        setScheduledDate(new Date().toISOString().split('T')[0]);
        setStartTime('09:00');
        setEndTime('14:00');
        setCost('750');
        setVendorName('مركز صيانة الصوتيات المعتمد');
        setStatus('scheduled');
        setNotes('');
      }
    }
  }, [isOpen, recordToEdit]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!currentBusiness?.id || !currentProvider?.id) {
      setErrorMsg('سياق المنشأة والمزود غير متوفر.');
      return;
    }
    if (!equipmentId) {
      setErrorMsg('يرجى اختيار المعدة المراد صيانتها.');
      return;
    }
    if (!title.trim()) {
      setErrorMsg('عنوان أو سبب أمر الصيانة مطلوب.');
      return;
    }

    const selectedEq = equipmentList.find((e) => e.id === equipmentId);

    try {
      const record: DJMaintenanceRecord = {
        id: recordToEdit?.id || `maint_dj_${Date.now()}`,
        businessId: currentBusiness.id,
        branchId: branchId || currentBranchId || 'all',
        providerId: currentProvider.id,
        equipmentId,
        equipmentName: selectedEq?.name || 'معدة دي جي',
        category,
        title: title.trim(),
        description: description.trim(),
        scheduledDate,
        startTime,
        endTime,
        cost: Math.max(0, Number(cost) || 0),
        vendorOrTechnicianName: vendorName.trim() || undefined,
        status,
        notes: notes.trim() || undefined,
        createdAt: recordToEdit?.createdAt || new Date().toISOString(),
      };

      djV2Storage.saveMaintenanceRecord(record);
      onSaved();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'حدث خطأ أثناء حفظ أمر الصيانة.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={recordToEdit ? 'تعديل أمر صيانة المعدات' : 'تسجيل أمر صيانة أو فحص وقائي للمعدات'}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-slate-800 font-sans" dir="rtl">
        {errorMsg && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">المعدة المراد جدولتها للصيانة *</label>
          <select
            value={equipmentId}
            onChange={(e) => setEquipmentId(e.target.value)}
            className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3 py-2 font-medium"
            required
          >
            <option value="">-- اختر المعدة الصوتية أو الضوئية --</option>
            {equipmentList.map((eq) => (
              <option key={eq.id} value={eq.id}>
                {eq.name} ({eq.category}) {eq.isSerialized ? `[سيريال: ${eq.serialNumber}]` : `[كمية: ${eq.quantity}]`}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">تصنيف نوع الصيانة *</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as DJMaintenanceCategory)}
              className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3 py-2"
            >
              <option value="preventive">صيانة وقائية دورية (Preventive)</option>
              <option value="corrective">إصلاح عطل طارئ (Corrective)</option>
              <option value="speaker">صيانة ووفر وتويتر سماعات (Speaker)</option>
              <option value="electrical">كهرباء ومحولات باور (Electrical)</option>
              <option value="microphone">صيانة كبسولات وهوائيات مايك (Mic)</option>
              <option value="lighting">صيانة موفينج هيد وليد بار (Lighting)</option>
              <option value="cables">لحام وتجديد كابلات (Cables)</option>
              <option value="mixer">صيانة مكسر وكنترولر (Mixer/Console)</option>
              <option value="cleaning">تنظيف داخلي وفلاتر هواء (Cleaning)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">حالة أمر الصيانة *</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as DJMaintenanceRecord['status'])}
              className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3 py-2 font-bold"
            >
              <option value="scheduled">مجدول للصيانة (Scheduled)</option>
              <option value="in_progress">قيد الفحص بالورشة (In Progress)</option>
              <option value="completed">تم الإصلاح بنجاح (Completed)</option>
              <option value="cancelled">ملغي (Cancelled)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">عنوان أو سبب أمر الصيانة *</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-purple-700"
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs text-slate-600 mb-1">تاريخ الصيانة *</label>
            <input
              type="date"
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
              className="w-full text-xs bg-white border border-slate-300 rounded-lg p-2 font-mono text-center"
              required
            />
          </div>
          <div>
            <label className="block text-xs text-slate-600 mb-1">وقت البدء *</label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full text-xs bg-white border border-slate-300 rounded-lg p-2 font-mono text-center"
              required
            />
          </div>
          <div>
            <label className="block text-xs text-slate-600 mb-1">وقت الانتهاء المتوقع *</label>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full text-xs bg-white border border-slate-300 rounded-lg p-2 font-mono text-center"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              تكلفة الإصيانة والصيانة ({currency || 'ج.م'}) *
            </label>
            <input
              type="number"
              min="0"
              value={cost}
              onChange={(e) => setCost(e.target.value)}
              className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3 py-2 font-bold text-purple-900"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">اسم الورشة أو الفني المعتمد</label>
            <input
              type="text"
              value={vendorName}
              onChange={(e) => setVendorName(e.target.value)}
              placeholder="مثال: ورشة الأهرام للصوتيات"
              className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3 py-2"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">تفاصيل العطل والقطع المستبدلة</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="مثال: تبديل تويتر RCF أصلي مع معايرة الفلتر الداخلي..."
            className="w-full text-xs bg-white border border-slate-300 rounded-xl p-2.5"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" className="bg-purple-800 hover:bg-purple-900 text-white font-bold px-6">
            {recordToEdit ? 'حفظ التعديلات' : 'تسجيل أمر الصيانة'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
