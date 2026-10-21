import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { DJEquipmentInspection, DJInspectionReturnItem } from '../types/v2';
import { djV2Storage } from '../services/djV2Storage';
import { useAuth } from '../../../context/AuthContext';
import { ClipboardCheck, AlertTriangle, CheckCircle, ShieldAlert } from 'lucide-react';

interface DJInspectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  eventId: string;
  type: 'pre_event' | 'post_event';
  onSaved: () => void;
}

export const DJInspectionModal: React.FC<DJInspectionModalProps> = ({
  isOpen,
  onClose,
  eventId,
  type,
  onSaved,
}) => {
  const { currentBusiness, currentBranchId, currentProvider, currentUser, currency } = useAuth();
  const businessId = currentBusiness?.id;
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const event = djV2Storage.getEventById(eventId);

  const [inspectorName, setInspectorName] = useState(currentUser?.name || 'مهندس فحص المعدات');
  const [cleanliness, setCleanliness] = useState<DJEquipmentInspection['cleanliness']>('spotless');
  const [workingCondition, setWorkingCondition] = useState<DJEquipmentInspection['workingCondition']>('fully_operational');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<DJInspectionReturnItem[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && event) {
      setErrorMsg(null);
      setInspectorName(currentUser?.name || 'مهندس فحص المعدات');
      setCleanliness('spotless');
      setWorkingCondition('fully_operational');
      setNotes('');

      // Populate items from event equipment assignments
      const returnItems: DJInspectionReturnItem[] = (event.equipmentAssignments || []).map((ea) => ({
        equipmentId: ea.equipmentId,
        equipmentName: ea.equipmentName,
        dispatchedQty: ea.quantity,
        returnedQty: ea.quantity,
        status: 'returned',
        damageNotes: '',
        assessedRepairFee: 0,
      }));
      setItems(returnItems);
    }
  }, [isOpen, eventId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!currentBusiness?.id || !currentProvider?.id || !event) {
      setErrorMsg('سياق المنشأة أو بيانات الحدث غير متوفرة.');
      return;
    }
    if (!inspectorName.trim()) {
      setErrorMsg('اسم القائم بالفحص الفني مطلوب.');
      return;
    }

    try {
      const inspection: DJEquipmentInspection = {
        id: `insp_dj_${Date.now()}`,
        eventId: event.id,
        bookingId: event.bookingId,
        businessId: currentBusiness.id,
        branchId: branchId || currentBranchId || 'all',
        providerId: currentProvider.id,
        type,
        inspectorName: inspectorName.trim(),
        timestamp: new Date().toISOString(),
        items,
        cleanliness,
        workingCondition,
        notes: notes.trim() || undefined,
        createdAt: new Date().toISOString(),
      };

      djV2Storage.saveInspection(inspection);
      onSaved();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'حدث خطأ أثناء حفظ محضر الفحص.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={type === 'pre_event' ? 'محضر فحص وتسليم المعدات قبل الحفل' : 'محضر استلام وفحص المعدات بعد انتهاء الحفل'}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-slate-800 font-sans" dir="rtl">
        {errorMsg && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="bg-purple-50 p-3 rounded-xl border border-purple-200 text-xs text-purple-900 flex items-center justify-between">
          <div>
            <span className="font-bold">رقم الحفل: {event?.bookingNumber}</span>
            <span className="mx-2">·</span>
            <span>القاعة: {event?.venueName}</span>
          </div>
          <span className="font-mono">{event?.eventDate}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">اسم القائم بالفحص *</label>
            <input
              type="text"
              value={inspectorName}
              onChange={(e) => setInspectorName(e.target.value)}
              className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3 py-2"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">مستوى النظافة العامة *</label>
            <select
              value={cleanliness}
              onChange={(e) => setCleanliness(e.target.value as DJEquipmentInspection['cleanliness'])}
              className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3 py-2"
            >
              <option value="spotless">نظيفة تماماً ومعقمة (Spotless)</option>
              <option value="good">بحالة جيدة (Good)</option>
              <option value="dusty">أتربة خفيفة (Dusty)</option>
              <option value="dirty">تحتاج تنظيف عميق (Dirty)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">الحالة التشغيلية *</label>
            <select
              value={workingCondition}
              onChange={(e) => setWorkingCondition(e.target.value as DJEquipmentInspection['workingCondition'])}
              className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3 py-2 font-bold"
            >
              <option value="fully_operational">تعمل بكفاءة 100% (Operational)</option>
              <option value="has_issues">يوجد ملاحظات تشغيل بسيطة (Issues)</option>
              <option value="failed">يوجد عطل فني صريح (Failed)</option>
            </select>
          </div>
        </div>

        {/* Comparison list */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-800">
            فحص ومطابقة المعدات المسلمة مقابل المرتجعة
          </label>
          {items.length === 0 ? (
            <p className="text-xs text-slate-500 py-3 text-center bg-slate-50 rounded-xl">
              لا توجد معدات مخصصة لهذا الحفل.
            </p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {items.map((item, idx) => (
                <div key={idx} className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs space-y-2">
                  <div className="flex items-center justify-between font-bold text-slate-800">
                    <span>{item.equipmentName}</span>
                    <span className="text-slate-500">المخرج: {item.dispatchedQty} وحدة</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-600 mb-0.5">حالة الاستلام</label>
                      <select
                        value={item.status}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx].status = e.target.value as DJInspectionReturnItem['status'];
                          setItems(next);
                        }}
                        className="w-full text-xs bg-white border border-slate-300 rounded p-1 font-semibold"
                      >
                        <option value="returned">سليم ومستلم بالكامل</option>
                        <option value="damaged">تالف أو به عطل</option>
                        <option value="missing">مفقود / لم يرجع للمخزن</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-600 mb-0.5">الكمية المستلمة</label>
                      <input
                        type="number"
                        min="0"
                        max={item.dispatchedQty}
                        value={item.returnedQty}
                        onChange={(e) => {
                          const val = Number(e.target.value) || 0;
                          const next = [...items];
                          next[idx].returnedQty = val;
                          setItems(next);
                        }}
                        className="w-full text-xs text-center bg-white border border-slate-300 rounded p-1 font-bold"
                      />
                    </div>

                    {item.status === 'damaged' && (
                      <div>
                        <label className="block text-[11px] text-red-600 mb-0.5">قيمة التلف التقديرية</label>
                        <input
                          type="number"
                          min="0"
                          value={item.assessedRepairFee || 0}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 0;
                            const next = [...items];
                            next[idx].assessedRepairFee = val;
                            setItems(next);
                          }}
                          className="w-full text-xs text-center bg-white border border-red-300 text-red-700 rounded p-1 font-bold"
                        />
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">ملاحظات الفحص الفني والتسليم</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="ملاحظات حول حالة الأجهزة، الكابلات، الشاشات..."
            className="w-full text-xs bg-white border border-slate-300 rounded-xl p-2.5"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" className="bg-purple-800 hover:bg-purple-900 text-white font-bold px-6">
            اعتماد وحفظ محضر الفحص
          </Button>
        </div>
      </form>
    </Modal>
  );
};
