import React, { useState, useMemo } from 'react';
import {
  Wrench,
  Plus,
  Calendar,
  Clock,
  DollarSign,
  AlertCircle,
  CheckCircle,
  Speaker,
  Sparkles,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { djV2Storage } from '../services/djV2Storage';
import { DJMaintenanceRecord } from '../types/v2';
import { useAuth } from '../../../context/AuthContext';
import { DJMaintenanceModal } from '../components/DJMaintenanceModal';

export const DJMaintenanceView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency } = useAuth();
  const businessId = currentBusiness?.id;
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [recordToEdit, setRecordToEdit] = useState<DJMaintenanceRecord | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const reload = () => setRefreshKey((k) => k + 1);

  const records = useMemo(() => {
    if (!businessId) return [];
    return djV2Storage.getMaintenanceRecords(businessId, branchId);
  }, [businessId, branchId, refreshKey]);

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (selectedStatus !== 'all' && r.status !== selectedStatus) return false;
      return true;
    });
  }, [records, selectedStatus]);

  const totalMaintenanceCost = useMemo(() => {
    return records
      .filter((r) => r.status !== 'cancelled')
      .reduce((sum, r) => sum + (r.cost || 0), 0);
  }, [records]);

  return (
    <div className="space-y-6 text-slate-800 font-sans" dir="rtl">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <Wrench className="w-7 h-7 text-purple-700" />
            <span>صيانة وتجهيز معدات الصوت والإضاءة V2 (Maintenance)</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            أوامر الصيانة الدورية، فحص مكثفات السماعات، لحام الكابلات، وتأمين جاهزية الأجهزة للحفلات
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-purple-50 px-4 py-2 rounded-xl border border-purple-200 text-left">
            <span className="block text-[11px] text-purple-700 font-medium">إجمالي تكاليف الورش</span>
            <span className="font-mono font-bold text-purple-950 text-base">
              {totalMaintenanceCost.toLocaleString()} {currency || 'ج.م'}
            </span>
          </div>

          <Button
            onClick={() => {
              setRecordToEdit(null);
              setIsModalOpen(true);
            }}
            className="bg-purple-800 hover:bg-purple-900 text-white font-bold flex items-center gap-2 px-5 py-2.5 rounded-xl self-start sm:self-auto"
          >
            <Plus className="w-5 h-5" />
            <span>أمر صيانة جديد</span>
          </Button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {[
          { key: 'all', label: 'كافة الأوامر' },
          { key: 'scheduled', label: 'مجدولة' },
          { key: 'in_progress', label: 'قيد الصيانة بالورشة' },
          { key: 'completed', label: 'تمت الصيانة بنجاح' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setSelectedStatus(tab.key)}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all whitespace-nowrap ${
              selectedStatus === tab.key
                ? 'bg-purple-900 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Maintenance Cards List */}
      {filteredRecords.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-3">
          <Wrench className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-700">لا توجد أوامر صيانة في هذا القسم</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            جميع معدات الصوت والإضاءة في حالة تشغيلية ممتازة ومتاحة للحفلات المباشرة
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredRecords.map((record) => (
            <div
              key={record.id}
              className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:border-purple-300 transition-all space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-base text-slate-900">{record.title}</h3>
                    <span className="text-xs text-purple-800 font-bold block mt-0.5">
                      {record.equipmentName}
                    </span>
                  </div>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-lg border ${
                      record.status === 'completed'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : record.status === 'in_progress'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-blue-50 text-blue-800 border-blue-200'
                    }`}
                  >
                    {record.status === 'completed' ? 'تم الإصلاح' : record.status === 'in_progress' ? 'قيد العمل' : 'مجدول'}
                  </span>
                </div>

                <div className="text-xs text-slate-600 space-y-1 pt-1 border-t border-slate-100">
                  <div className="flex items-center gap-1.5 font-mono">
                    <Calendar className="w-3.5 h-3.5 text-purple-700" />
                    <span>تاريخ الحجز:</span>
                    <span className="font-bold text-slate-800">{record.scheduledDate}</span>
                    <span className="text-slate-400">({record.startTime} - {record.endTime})</span>
                  </div>

                  {record.vendorOrTechnicianName && (
                    <div className="flex items-center gap-1.5">
                      <Wrench className="w-3.5 h-3.5 text-slate-400" />
                      <span>الورشة:</span>
                      <span className="font-semibold text-slate-800">{record.vendorOrTechnicianName}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-slate-500">التكلفة الفعلية:</span>
                    <span className="font-bold font-mono text-purple-900 text-sm">
                      {record.cost.toLocaleString()} {currency || 'ج.م'}
                    </span>
                  </div>
                </div>

                {record.description && (
                  <p className="text-xs text-slate-500 bg-slate-50 p-2 rounded-xl line-clamp-2">
                    {record.description}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setRecordToEdit(record);
                    setIsModalOpen(true);
                  }}
                  className="text-xs font-bold text-purple-800 hover:text-purple-950 transition-colors"
                >
                  تعديل وتحديث الحالة
                </button>
                <span className="text-[11px] text-slate-400">تصنيف: {record.category}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Maintenance Modal */}
      {isModalOpen && (
        <DJMaintenanceModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          recordToEdit={recordToEdit}
          onSaved={reload}
        />
      )}
    </div>
  );
};
