import React, { useState, useMemo } from 'react';
import {
  RotateCcw,
  Sparkles,
  Scissors,
  CheckCircle2,
  AlertTriangle,
  Shirt,
  Calendar,
  Plus,
  RefreshCw,
  Search,
  Filter,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Modal } from '../../../components/common/Modal';
import { dressV2Storage } from '../services/dressV2Storage';
import { dressStorage } from '../services/dressStorage';
import { useAuth } from '../../../context/AuthContext';
import { DressMaintenanceLog, ExtendedDressStatus } from '../types/v2';
import { Dress } from '../types';

export const DressMaintenanceView: React.FC = () => {
  const { currentBusiness, currency, hasPermission } = useAuth();
  const [selectedDressId, setSelectedDressId] = useState<string>('all');
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const dresses = useMemo(() => {
    return dressStorage.getDresses(currentBusiness?.id);
  }, [currentBusiness?.id, refreshKey]);

  const maintenanceLogs = useMemo(() => {
    const list = dressV2Storage.getMaintenanceLogs(
      selectedDressId !== 'all' ? selectedDressId : undefined,
      currentBusiness?.id
    );
    return list;
  }, [selectedDressId, currentBusiness?.id, refreshKey]);

  // Form for new maintenance log
  const [targetDressId, setTargetDressId] = useState('');
  const [maintType, setMaintType] = useState<DressMaintenanceLog['type']>('cleaning');
  const [cost, setCost] = useState('800');
  const [performer, setPerformer] = useState('مغسلة رويال كلين المتخصصة');
  const [notes, setNotes] = useState('');
  const [newDressStatus, setNewDressStatus] = useState<ExtendedDressStatus>('cleaning');

  const handleStatusChange = (dress: Dress, status: ExtendedDressStatus) => {
    dressStorage.updateDressStatus(dress.id, status);
    setRefreshKey((k) => k + 1);
  };

  const handleSaveLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetDressId) return;
    if (!currentBusiness?.id) return;

    const log: DressMaintenanceLog = {
      id: 'maint_' + Date.now(),
      dressId: targetDressId,
      businessId: currentBusiness.id,
      type: maintType,
      cost: Number(cost) || 0,
      performerNameOrVendor: performer,
      notes,
      date: new Date().toISOString().split('T')[0],
      status: 'in_progress',
    };

    dressV2Storage.saveMaintenanceLog(log);
    // Update dress status
    dressStorage.updateDressStatus(targetDressId, newDressStatus);

    setIsLogModalOpen(false);
    setRefreshKey((k) => k + 1);
  };

  return (
    <div className="space-y-6 text-[#1E293B] font-['Cairo']">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#1E293B] tracking-tight">
            دورة حياة الفستان والجودة والصيانة (Dress Lifecycle & Maintenance)
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            تتبع الفستان عبر مراحل: متاح ➔ محجوز ➔ بروفة ➔ تعديل ➔ مؤجر ➔ مسترجع ➔ فحص ➔ تنظيف ➔ ترميم
          </p>
        </div>

        {hasPermission('dress.manage_returns') && (
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => {
              setTargetDressId(dresses[0]?.id || '');
              setIsLogModalOpen(true);
            }}
          >
            تسجيل عملية تنظيف أو صيانة
          </Button>
        )}
      </div>

      {/* Lifecycle Flow Graphic */}
      <div className="p-4 bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs overflow-x-auto">
        <span className="text-xs font-bold text-[#582F8E] block mb-2">مراحل دورة حياة الفستان بالأيقونات:</span>
        <div className="flex items-center gap-2 min-w-[700px] text-center text-xs">
          <div className="flex-1 p-2 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-200 font-bold">
            1. متاح (Available)
          </div>
          <span className="text-[#94A3B8]">➔</span>
          <div className="flex-1 p-2 bg-blue-50 text-blue-800 rounded-xl border border-blue-200 font-bold">
            2. محجوز (Reserved)
          </div>
          <span className="text-[#94A3B8]">➔</span>
          <div className="flex-1 p-2 bg-purple-50 text-purple-800 rounded-xl border border-purple-200 font-bold">
            3. بروفة وتعديل
          </div>
          <span className="text-[#94A3B8]">➔</span>
          <div className="flex-1 p-2 bg-indigo-50 text-indigo-800 rounded-xl border border-indigo-200 font-bold">
            4. مؤجر ومستلم
          </div>
          <span className="text-[#94A3B8]">➔</span>
          <div className="flex-1 p-2 bg-amber-50 text-amber-800 rounded-xl border border-amber-200 font-bold">
            5. فحص الجودة
          </div>
          <span className="text-[#94A3B8]">➔</span>
          <div className="flex-1 p-2 bg-cyan-50 text-cyan-800 rounded-xl border border-cyan-200 font-bold">
            6. مغسلة وترميم
          </div>
        </div>
      </div>

      {/* Dresses Real-Time Status Grid */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold text-[#1E293B] flex items-center gap-1.5">
          <Shirt className="w-4 h-4 text-[#582F8E]" />
          حالة الفساتين الحالية في الأتيليه ({dresses.length} فساتين)
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {dresses.map((dress) => {
            return (
              <div
                key={dress.id}
                className="p-4 bg-white rounded-2xl border border-[#E2E8F0] shadow-xs space-y-3 flex flex-col justify-between"
              >
                <div className="flex items-start gap-3">
                  <img
                    src={dress.coverImage}
                    alt={dress.name}
                    className="w-16 h-20 object-cover rounded-xl border border-[#E2E8F0] shrink-0"
                  />
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-bold text-[#582F8E] px-2 py-0.5 bg-purple-50 rounded">
                      {dress.code}
                    </span>
                    <h4 className="text-xs font-bold text-[#1E293B] mt-1">{dress.name}</h4>
                    <p className="text-[11px] text-[#64748B]">{dress.designer}</p>
                    <span className="text-[10px] text-[#94A3B8] block">
                      الإيجار: {dress.pricing.rentalPrice} {currency}
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-[11px] font-bold text-[#64748B]">الحالة التشغيلية:</span>
                  <select
                    value={dress.status}
                    onChange={(e) => handleStatusChange(dress, e.target.value as ExtendedDressStatus)}
                    className="text-xs p-1.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg font-bold text-[#582F8E] cursor-pointer"
                  >
                    <option value="available">متاح للحجز (Available)</option>
                    <option value="reserved">محجوز لعقد (Reserved)</option>
                    <option value="fitting">في جلسة بروفة (Fitting)</option>
                    <option value="alteration">قيد الخياطة (Alteration)</option>
                    <option value="rented">مؤجر ومستلم (Rented)</option>
                    <option value="returned">تم الاستلام (Returned)</option>
                    <option value="cleaning">في التنظيف والتعقيم (Cleaning)</option>
                    <option value="maintenance">صيانة وترميم (Repair)</option>
                    <option value="sold">تم البيع (Sold)</option>
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Maintenance Logs Table */}
      <div className="p-5 bg-white rounded-2xl border border-[#E2E8F0] shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <h3 className="text-xs font-bold text-[#1E293B] flex items-center gap-1.5">
            <RotateCcw className="w-4 h-4 text-[#582F8E]" />
            سجل عمليات التنظيف الجاف والترميم ({maintenanceLogs.length})
          </h3>

          <div className="w-full sm:w-64">
            <Select
              label=""
              value={selectedDressId}
              onChange={(e) => setSelectedDressId(e.target.value)}
              options={[
                { value: 'all', label: 'كافة الفساتين' },
                ...dresses.map((d) => ({ value: d.id, label: `${d.name} (${d.code})` })),
              ]}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                <th className="py-2.5 px-3">التاريخ</th>
                <th className="py-2.5 px-3">الفستان</th>
                <th className="py-2.5 px-3">نوع العملية</th>
                <th className="py-2.5 px-3">الجهة المنفذة</th>
                <th className="py-2.5 px-3">التكلفة</th>
                <th className="py-2.5 px-3">الملاحظات</th>
                <th className="py-2.5 px-3">الحالة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {maintenanceLogs.map((log) => {
                const dress = dresses.find((d) => d.id === log.dressId);
                return (
                  <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-3 font-mono text-[#64748B]">{log.date}</td>
                    <td className="py-3 px-3 font-bold text-[#1E293B]">
                      {dress?.name || log.dressId}
                    </td>
                    <td className="py-3 px-3 font-bold text-[#582F8E]">
                      {log.type === 'cleaning'
                        ? 'تنظيف وتعقيم'
                        : log.type === 'beadwork'
                        ? 'ترميم خرز وتطريز'
                        : log.type === 'zipper_replacement'
                        ? 'تغيير سحاب'
                        : 'صيانة'}
                    </td>
                    <td className="py-3 px-3 text-[#64748B]">{log.performerNameOrVendor}</td>
                    <td className="py-3 px-3 font-black text-[#1E293B]">
                      {log.cost} {currency}
                    </td>
                    <td className="py-3 px-3 text-[#64748B] max-w-xs truncate">{log.notes}</td>
                    <td className="py-3 px-3">
                      <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-full">
                        {log.status === 'completed' ? 'مكتمل' : 'جاري العمل'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal to Add Log */}
      <Modal
        isOpen={isLogModalOpen}
        onClose={() => setIsLogModalOpen(false)}
        title="تسجيل عملية تنظيف جاف أو ترميم فستان"
        maxWidth="md"
      >
        <form onSubmit={handleSaveLog} className="space-y-4 text-right font-['Cairo']">
          <Select
            label="فستان الزفاف *"
            value={targetDressId}
            onChange={(e) => setTargetDressId(e.target.value)}
            options={dresses.map((d) => ({ value: d.id, label: `${d.name} (${d.code})` }))}
          />
          <Select
            label="نوع العملية *"
            value={maintType}
            onChange={(e) => setMaintType(e.target.value as DressMaintenanceLog['type'])}
            options={[
              { value: 'cleaning', label: 'تنظيف جاف متقدم وتعقيم بالأوزون' },
              { value: 'beadwork', label: 'ترميم وتثبيت تطريز ولؤلؤ يدوي' },
              { value: 'zipper_replacement', label: 'إصلاح / تغيير السحاب والكورسيه' },
              { value: 'repair', label: 'إصلاح تمزق في التول أو الدانتيل' },
            ]}
          />
          <Input
            label="الجهة المنفذة أو المغسلة *"
            value={performer}
            onChange={(e) => setPerformer(e.target.value)}
            required
          />
          <Input
            label="تكلفة العملية (ج.م) *"
            type="number"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
            required
          />
          <Select
            label="تحويل حالة الفستان أثناء العملية إلى:"
            value={newDressStatus}
            onChange={(e) => setNewDressStatus(e.target.value as ExtendedDressStatus)}
            options={[
              { value: 'cleaning', label: 'في التنظيف والتعقيم (Cleaning)' },
              { value: 'repair', label: 'صيانة وترميم (Repair)' },
              { value: 'available', label: 'متاح فوراً (Available)' },
            ]}
          />
          <Textarea
            label="ملاحظات وتفاصيل الفحص"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder="نوع البقع، أو خامات الترميم المطلوبة..."
          />

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setIsLogModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" variant="primary">
              حفظ السجل
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
