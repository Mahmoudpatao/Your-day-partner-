import React, { useState, useMemo } from 'react';
import {
  Sparkles,
  Plus,
  Truck,
  RotateCcw,
  CheckCircle,
  Clock,
  AlertTriangle,
  History,
  DollarSign,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Input, Select } from '../../../components/common/FormInputs';
import { Modal } from '../../../components/common/Modal';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { suitV2Storage } from '../services/suitV2Storage';
import { SuitCleaningBatch } from '../types/v2';

export const SuitV2CleaningView: React.FC = () => {
  const { currentBusiness, currency, hasPermission } = useAuth();
  const [selectedBranch, setSelectedBranch] = useState<string>('all');
  const [refreshKey, setRefreshKey] = useState(0);

  // Modal State for new cleaning batch
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [vendorName, setVendorName] = useState('مغسلة النور كلينرز لملابس السهرة الفاخرة');
  const [cleanerType, setCleanerType] = useState<'external_dry_cleaner' | 'internal'>('external_dry_cleaner');
  const [selectedGarmentIds, setSelectedGarmentIds] = useState<string[]>([]);
  const [totalCost, setTotalCost] = useState('350');
  const [expectedReturnDate, setExpectedReturnDate] = useState('');
  const [notes, setNotes] = useState('تنظيف جاف وتعقيم بالبخار بعد الحفل');
  const [errorMessage, setErrorMessage] = useState('');

  const branches = storage.getBranches(currentBusiness?.id);
  const garments = suitV2Storage.getPhysicalGarments(currentBusiness?.id, selectedBranch);
  const cleaningBatches = useMemo(() => {
    return suitV2Storage.getCleaningBatches(currentBusiness?.id, selectedBranch);
  }, [currentBusiness?.id, selectedBranch, refreshKey]);

  const lifecycleLogs = useMemo(() => {
    return suitV2Storage.getLifecycleLogs(undefined, currentBusiness?.id);
  }, [currentBusiness?.id, refreshKey]);

  const toggleGarment = (id: string) => {
    setSelectedGarmentIds((prev) =>
      prev.includes(id) ? prev.filter((gid) => gid !== id) : [...prev, id]
    );
  };

  const handleCreateBatch = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!currentBusiness?.id) {
      setErrorMessage('سياق المنشأة غير محدد.');
      return;
    }
    if (selectedGarmentIds.length === 0) {
      setErrorMessage('يرجى اختيار بدلة واحدة على الأقل بالدفعة.');
      return;
    }

    const batchId = `cln_st_${Date.now()}`;
    const batchNumber = `CLN-ST-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;

    const newBatch: SuitCleaningBatch = {
      id: batchId,
      batchNumber,
      businessId: currentBusiness.id,
      branchId: branches[0]?.id || '',
      cleanerType,
      vendorName,
      garmentIds: selectedGarmentIds,
      garmentsCount: selectedGarmentIds.length,
      sentDate: new Date().toISOString().split('T')[0],
      expectedReturnDate: expectedReturnDate || new Date(Date.now() + 2 * 24 * 3600 * 1000).toISOString().split('T')[0],
      totalCost: Number(totalCost) || 0,
      status: 'dispatched',
      notes,
      createdAt: new Date().toISOString(),
    };

    try {
      suitV2Storage.saveCleaningBatch(newBatch);
      setIsModalOpen(false);
      setSelectedGarmentIds([]);
      setRefreshKey((k) => k + 1);
    } catch (err: any) {
      setErrorMessage(err.message || 'فشل في حفظ دفعة التنظيف.');
    }
  };

  const handleMarkDelivered = (batch: SuitCleaningBatch) => {
    try {
      suitV2Storage.saveCleaningBatch({
        ...batch,
        status: 'delivered',
        actualReturnDate: new Date().toISOString().split('T')[0],
      });
      setRefreshKey((k) => k + 1);
    } catch (err: any) {
      alert(err.message || 'فشل في تحديث حالة الدفعة.');
    }
  };

  return (
    <div className="space-y-6 text-[#1E293B]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold bg-[#F3EAFA] text-[#582F8E] px-2.5 py-0.5 rounded-full">
              التنظيف الجاف والتعقيم V2
            </span>
          </div>
          <h2 className="text-xl font-extrabold text-[#1E293B] tracking-tight mt-1">
            دفعات المغاسل وتكلفة دورة حياة البدلة (Cleaning & Lifecycle)
          </h2>
          <p className="text-xs text-[#64748B]">
            إرسال واستلام دفعات الدراي كلين، تتبع تكاليف الصيانة والكي، ومراقبة استهلاك الأقمشة
          </p>
        </div>

        <div className="flex items-center gap-2">
          {hasPermission('suit.manage_cleaning') && (
            <Button
              variant="primary"
              onClick={() => setIsModalOpen(true)}
              icon={<Plus className="w-4 h-4" />}
            >
              إرسال دفعة تنظيف جديدة
            </Button>
          )}
        </div>
      </div>

      {/* Batches Table */}
      <div className="bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs overflow-hidden">
        <div className="p-4 border-b border-[#E2E8F0] flex items-center justify-between">
          <h3 className="font-extrabold text-sm text-[#1E293B]">دفعات التنظيف الجاف النشطة والتاريخية</h3>
          <span className="text-xs text-[#64748B]">إجمالي: {cleaningBatches.length} دفعة</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-[#F8FAFC] text-[#64748B] font-bold border-b border-[#E2E8F0]">
              <tr>
                <th className="py-3.5 px-4">رقم الدفعة</th>
                <th className="py-3.5 px-4">المغسلة / الشريك</th>
                <th className="py-3.5 px-4">عدد البدلات</th>
                <th className="py-3.5 px-4">تاريخ الإرسال</th>
                <th className="py-3.5 px-4">موعد الاستلام المتوقع</th>
                <th className="py-3.5 px-4">التكلفة الإجمالية</th>
                <th className="py-3.5 px-4">الحالة</th>
                <th className="py-3.5 px-4">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {cleaningBatches.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-[#94A3B8]">
                    لا توجد دفعات تنظيف مسجلة حالياً.
                  </td>
                </tr>
              ) : (
                cleaningBatches.map((b) => (
                  <tr key={b.id} className="hover:bg-[#F8FAFC]/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-[#582F8E]">{b.batchNumber}</td>
                    <td className="py-3 px-4 font-bold text-[#1E293B]">{b.vendorName || 'مغسلة معتمدة'}</td>
                    <td className="py-3 px-4 font-bold">{b.garmentsCount} بدلات</td>
                    <td className="py-3 px-4 font-mono">{b.sentDate}</td>
                    <td className="py-3 px-4 font-mono text-amber-700 font-bold">{b.expectedReturnDate}</td>
                    <td className="py-3 px-4 font-bold text-[#1E293B]">{b.totalCost} {currency}</td>
                    <td className="py-3 px-4">
                      {b.status === 'delivered' ? (
                        <span className="px-2.5 py-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 rounded-full border border-emerald-200">
                          مستلم وجاهز
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 text-[11px] font-bold text-blue-700 bg-blue-50 rounded-full border border-blue-200">
                          قيد التنظيف
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {b.status !== 'delivered' && hasPermission('suit.manage_cleaning') && (
                        <button
                          onClick={() => handleMarkDelivered(b)}
                          className="px-2.5 py-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-[6px] transition-colors"
                        >
                          تأكيد الاستلام
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Lifecycle Cost Ledger */}
      <div className="bg-white p-5 rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-3">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-[#582F8E]" />
          <h3 className="font-extrabold text-sm text-[#1E293B]">سجل التكاليف التشغيلية لدورة حياة البدلات (Lifecycle Logs)</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {lifecycleLogs.slice(0, 6).map((log) => (
            <div key={log.id} className="bg-[#F8FAFC] p-3 rounded-[12px] border border-[#E2E8F0] text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#1E293B] uppercase">{log.eventType}</span>
                <span className="font-mono text-[10px] text-[#94A3B8]">{log.date}</span>
              </div>
              <p className="text-[#64748B] text-[11px]">{log.notes}</p>
              <div className="flex items-center justify-between font-bold pt-1">
                <span className="text-rose-600">{log.cost > 0 ? `تكلفة: ${log.cost} ج.م` : ''}</span>
                <span className="text-emerald-600">{log.revenue > 0 ? `إيراد: +${log.revenue} ج.م` : ''}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modal: Create Cleaning Batch */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="إرسال دفعة تنظيف جاف جديدة للمغسلة"
      >
        <form onSubmit={handleCreateBatch} className="space-y-4 text-xs">
          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-[10px] text-xs font-bold">
              {errorMessage}
            </div>
          )}

          <Input
            label="اسم المغسلة أو الشريك الخارجي *"
            value={vendorName}
            onChange={(e) => setVendorName(e.target.value)}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="تاريخ الاستلام المتوقع *"
              type="date"
              value={expectedReturnDate}
              onChange={(e) => setExpectedReturnDate(e.target.value)}
            />
            <Input
              label="التكلفة الإجمالية للدفعة (ج.م) *"
              type="number"
              value={totalCost}
              onChange={(e) => setTotalCost(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#475569] mb-1.5">
              اختر البدلات المراد إرسالها للغسيل والكي *
            </label>
            <div className="max-h-40 overflow-y-auto space-y-1 bg-[#F8FAFC] p-2.5 rounded-[10px] border border-[#E2E8F0]">
              {garments.map((g) => (
                <label key={g.id} className="flex items-center gap-2 p-1.5 hover:bg-white rounded cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={selectedGarmentIds.includes(g.id)}
                    onChange={() => toggleGarment(g.id)}
                    className="rounded text-[#582F8E] focus:ring-[#582F8E]"
                  />
                  <span className="font-mono text-[#582F8E] font-bold">{g.barcode}</span>
                  <span className="text-[#1E293B]">{g.suitName}</span>
                  <span className="text-[#94A3B8] text-[10px] mr-auto">مقاس {g.size}</span>
                </label>
              ))}
            </div>
          </div>

          <Input
            label="ملاحظات الدفعة"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button variant="ghost" onClick={() => setIsModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" variant="primary">
              تأكيد وإرسال الدفعة
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
