import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { DJExpenseLog, DJExpenseCategory } from '../types/v2';
import { djV2Storage } from '../services/djV2Storage';
import { useAuth } from '../../../context/AuthContext';
import { Receipt, AlertTriangle } from 'lucide-react';

interface DJExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  expenseToEdit?: DJExpenseLog | null;
  onSaved: () => void;
}

export const DJExpenseModal: React.FC<DJExpenseModalProps> = ({
  isOpen,
  onClose,
  expenseToEdit,
  onSaved,
}) => {
  const { currentBusiness, currentBranchId, currentProvider, currency } = useAuth();
  const businessId = currentBusiness?.id;
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const [category, setCategory] = useState<DJExpenseCategory>('transportation');
  const [amount, setAmount] = useState('1200');
  const [expenseDate, setExpenseDate] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<DJExpenseLog['paymentMethod']>('cash_petty');
  const [eventId, setEventId] = useState('');
  const [equipmentId, setEquipmentId] = useState('');
  const [receiptReference, setReceiptReference] = useState('');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const events = businessId ? djV2Storage.getEvents(businessId, branchId) : [];
  const equipmentList = businessId ? djV2Storage.getEquipment(businessId, branchId) : [];

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      if (expenseToEdit) {
        setCategory(expenseToEdit.category);
        setAmount(String(expenseToEdit.amount || 0));
        setExpenseDate(expenseToEdit.expenseDate);
        setPaymentMethod(expenseToEdit.paymentMethod);
        setEventId(expenseToEdit.eventId || '');
        setEquipmentId(expenseToEdit.equipmentId || '');
        setReceiptReference(expenseToEdit.receiptReference || '');
        setNotes(expenseToEdit.notes || '');
      } else {
        setCategory('transportation');
        setAmount('1200');
        setExpenseDate(new Date().toISOString().split('T')[0]);
        setPaymentMethod('cash_petty');
        setEventId(events[0]?.id || '');
        setEquipmentId('');
        setReceiptReference('');
        setNotes('');
      }
    }
  }, [isOpen, expenseToEdit]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!currentBusiness?.id || !currentProvider?.id) {
      setErrorMsg('سياق المنشأة والمزود غير متوفر.');
      return;
    }
    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0) {
      setErrorMsg('مبلغ المصروف التشغيلي يجب أن يكون أكبر من صفر.');
      return;
    }
    if (!expenseDate) {
      setErrorMsg('يرجى تحديد تاريخ تسجيل المصروف.');
      return;
    }

    try {
      const expense: DJExpenseLog = {
        id: expenseToEdit?.id || `exp_dj_${Date.now()}`,
        businessId: currentBusiness.id,
        branchId: branchId || currentBranchId || 'all',
        providerId: currentProvider.id,
        category,
        amount: numAmount,
        expenseDate,
        paymentMethod,
        eventId: eventId || undefined,
        equipmentId: equipmentId || undefined,
        receiptReference: receiptReference.trim() || undefined,
        notes: notes.trim() || undefined,
        createdAt: expenseToEdit?.createdAt || new Date().toISOString(),
      };

      djV2Storage.saveExpense(expense);
      onSaved();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'حدث خطأ أثناء حفظ المصروف.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={expenseToEdit ? 'تعديل المصروف التشغيلي V2' : 'تسجيل مصروف تشغيلي للحفل أو المعدات'}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-slate-800 font-sans" dir="rtl">
        {errorMsg && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">بند المصروف التشغيلي *</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as DJExpenseCategory)}
              className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3 py-2 font-medium"
            >
              <option value="transportation">سيارات نقل المعدات (Transportation)</option>
              <option value="fuel">وقود وبنزين المولدات (Fuel)</option>
              <option value="crew_compensation">أجور وبدلات طاقم العمل (Crew)</option>
              <option value="equipment_maintenance">صيانة وقطع غيار (Maintenance)</option>
              <option value="equipment_procurement">شراء أو تجديد أجهزة (Procurement)</option>
              <option value="consumables">سوائل دخان وبطاريات (Consumables)</option>
              <option value="parking">رسوم انتظار وكارتات طرق (Parking/Tolls)</option>
              <option value="venue_fee">رسوم دخول كهرباء بالقاعة (Venue Fee)</option>
              <option value="repairs">إصلاحات طارئة بالموقع (Repairs)</option>
              <option value="other_operational">مصروفات تشغيلية أخرى (Other)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              قيمة المصروف ({currency || 'ج.م'}) *
            </label>
            <input
              type="number"
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3 py-2 font-bold text-purple-900"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">تاريخ الصرف *</label>
            <input
              type="date"
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
              className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3 py-2 font-mono text-center"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">طريقة الدفع *</label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as DJExpenseLog['paymentMethod'])}
              className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3 py-2"
            >
              <option value="cash_petty">عهدة نقدية (Petty Cash)</option>
              <option value="company_card">بطاقة بنكية للشركة (Company Card)</option>
              <option value="bank_transfer">تحويل بنكي / إنستاباي (Transfer)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">ربط بحدث حفل معين (اختياري)</label>
            <select
              value={eventId}
              onChange={(e) => setEventId(e.target.value)}
              className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3 py-2"
            >
              <option value="">-- بدون ربط بحفل محدد --</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.bookingNumber} - {ev.venueName} ({ev.eventDate})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">رقم الفاتورة أو الإيصال</label>
            <input
              type="text"
              value={receiptReference}
              onChange={(e) => setReceiptReference(e.target.value)}
              placeholder="مثال: REC-99214"
              className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3 py-2 font-mono"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">ملاحظات وبيان الصرف</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="مثال: نقل معدات الإضاءة عبر سيارة نصف نقل من مخزن المعادي إلى فندق مينا هاوس..."
            className="w-full text-xs bg-white border border-slate-300 rounded-xl p-2.5"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" className="bg-purple-800 hover:bg-purple-900 text-white font-bold px-6">
            {expenseToEdit ? 'حفظ التعديلات' : 'تسجيل المصروف'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
