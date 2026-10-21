import React, { useState, useMemo } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { carStorage } from '../services/carStorage';
import { carV2Storage } from '../services/carV2Storage';
import { CarMaintenanceRecord, MaintenanceCategory } from '../types';
import { CarMaintenanceModal } from '../components/CarMaintenanceModal';
import { Button } from '../../../components/common/Button';
import {
  Wrench,
  Plus,
  Search,
  Filter,
  Car,
  Calendar,
  Clock,
  DollarSign,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Edit2,
  ShieldAlert,
  ArrowUpRight,
} from 'lucide-react';

export const CarsMaintenanceView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency, hasPermission } = useAuth();
  const businessId = currentBusiness?.id;
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const [records, setRecords] = useState<CarMaintenanceRecord[]>(() =>
    businessId ? carV2Storage.getMaintenanceRecords(businessId, branchId) : []
  );
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<CarMaintenanceRecord | null>(null);

  const reloadData = () => {
    if (businessId) {
      setRecords(carV2Storage.getMaintenanceRecords(businessId, branchId));
    }
  };

  const vehicles = useMemo(() => (businessId ? carStorage.getVehicles(businessId, branchId) : []), [businessId, branchId]);

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      const matchStatus = selectedStatus === 'all' || r.status === selectedStatus;
      const matchCat = selectedCategory === 'all' || r.category === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        (r.workshopOrVendorName && r.workshopOrVendorName.toLowerCase().includes(q));

      return matchStatus && matchCat && matchSearch;
    });
  }, [records, selectedStatus, selectedCategory, searchQuery]);

  const totalMaintenanceCost = useMemo(() => {
    return records
      .filter((r) => r.status !== 'cancelled')
      .reduce((sum, r) => sum + (r.cost || 0), 0);
  }, [records]);

  const inProgressCount = useMemo(() => {
    return records.filter((r) => r.status === 'in_progress').length;
  }, [records]);

  const scheduledCount = useMemo(() => {
    return records.filter((r) => r.status === 'scheduled').length;
  }, [records]);

  const handleOpenAdd = () => {
    setEditingRecord(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (r: CarMaintenanceRecord) => {
    setEditingRecord(r);
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('هل أنت متأكد من حذف أمر الصيانة هذا؟')) {
      carV2Storage.deleteMaintenanceRecord(id);
      reloadData();
    }
  };

  const getCategoryLabel = (cat: MaintenanceCategory) => {
    switch (cat) {
      case 'routine_oil_filter':
        return 'تغيير زيت وفلاتر';
      case 'tire_service':
        return 'إطارات وزوايا';
      case 'brake_system':
        return 'فرامل وطنابير';
      case 'detailing_deep_clean':
        return 'نانو سيراميك وتلميع';
      case 'air_conditioning':
        return 'صيانة تكييف';
      case 'suspension_shocks':
        return 'نظام تعليق ومساعدين';
      case 'periodic_inspection':
        return 'فحص وترخيص مروري';
      case 'emergency_repair':
        return 'إصلاح طارئ';
    }
  };

  const getStatusBadge = (status: CarMaintenanceRecord['status']) => {
    switch (status) {
      case 'completed':
        return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">مكتملة ومستلمة</span>;
      case 'in_progress':
        return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 animate-pulse">قيد الصيانة بالورشة</span>;
      case 'scheduled':
        return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-purple-100 text-[#582F8E]">مجدولة بالتقويم</span>;
      case 'cancelled':
        return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800">ملغاة</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-[#582F8E] via-[#6B3BA7] to-[#7C43C7] rounded-2xl p-6 text-white shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/20 text-white backdrop-blur-xs">
              الصيانة الوقائية وسلامة الأسطول V2
            </span>
            <span className="text-xs text-purple-200">
              {currentBusiness?.name || 'رويال ليموزين مصر'}
            </span>
          </div>
          <h2 className="text-xl font-black">الصيانة الدورية وجداول ورش الأسطول</h2>
          <p className="text-xs text-purple-100 mt-1 max-w-xl">
            إدارة متكاملة لأوامر الصيانة وتغيير الزيوت والإطارات والديتيلينج الملكي، مع ربط مباشر بحجب توفر السيارة لمنع أي تعارض مع رحلات الزفاف.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="primary"
            onClick={handleOpenAdd}
            icon={<Plus className="w-4 h-4" />}
            className="bg-white text-[#582F8E] hover:bg-white/90 border-transparent font-bold"
          >
            أمر صيانة جديد
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <span className="text-xs font-bold text-[#64748B] block">إجمالي تكاليف الصيانة</span>
          <span className="text-2xl font-black text-[#1E293B] mt-1 block">
            {totalMaintenanceCost.toLocaleString()} {currency}
          </span>
          <span className="text-[11px] text-[#64748B] font-semibold block mt-1">مصروفات ورش وفحص</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <span className="text-xs font-bold text-[#64748B] block">في الورشة حالياً</span>
          <span className="text-2xl font-black text-amber-600 mt-1 block">{inProgressCount}</span>
          <span className="text-[11px] text-amber-700 font-semibold block mt-1">سيارات قيد الفحص</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <span className="text-xs font-bold text-[#64748B] block">أوامر مجدولة قادمة</span>
          <span className="text-2xl font-black text-[#582F8E] mt-1 block">{scheduledCount}</span>
          <span className="text-[11px] text-purple-700 font-semibold block mt-1">حجوزات ورش معتمدة</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <span className="text-xs font-bold text-[#64748B] block">الحماية المزدوجة</span>
          <span className="text-2xl font-black text-emerald-600 mt-1 block">نشطة 100%</span>
          <span className="text-[11px] text-emerald-700 font-semibold block mt-1">منع تضارب الرحلات والصيانة</span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-[#E2E8F0] shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative flex-1 w-full md:max-w-xs">
          <Search className="w-4 h-4 text-[#64748B] absolute start-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="بحث في أوامر الصيانة، الورش، أو التفاصيل..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs ps-9 pe-3 py-2 border border-[#CBD5E1] rounded-xl text-[#1E293B] bg-white focus:outline-none focus:ring-2 focus:ring-[#582F8E]/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="text-xs p-2 border border-[#CBD5E1] rounded-xl text-[#1E293B] bg-white font-medium"
          >
            <option value="all">كل الحالات</option>
            <option value="scheduled">مجدولة</option>
            <option value="in_progress">قيد التنفيذ</option>
            <option value="completed">مكتملة</option>
            <option value="cancelled">ملغاة</option>
          </select>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="text-xs p-2 border border-[#CBD5E1] rounded-xl text-[#1E293B] bg-white font-medium"
          >
            <option value="all">كل بنود الصيانة</option>
            <option value="routine_oil_filter">تغيير زيت وفلاتر</option>
            <option value="tire_service">إطارات وزوايا</option>
            <option value="brake_system">فرامل وطنابير</option>
            <option value="detailing_deep_clean">تلميع ونانو سيراميك</option>
            <option value="air_conditioning">تكييف</option>
            <option value="suspension_shocks">مساعدين وعفشة</option>
            <option value="periodic_inspection">فحص دوري وترخيص</option>
            <option value="emergency_repair">إصلاح طارئ</option>
          </select>
        </div>
      </div>

      {/* Maintenance Table */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
        {filteredRecords.length === 0 ? (
          <div className="p-12 text-center text-[#64748B]">
            <Wrench className="w-12 h-12 text-[#94A3B8] mx-auto mb-3" />
            <h3 className="text-sm font-bold text-[#1E293B]">لا توجد أوامر صيانة مسجلة</h3>
            <p className="text-xs text-[#64748B] mt-1">سجل أول أمر صيانة للحفاظ على جاهزية الأسطول وعزل فترات التوقف عن جدول الحجوزات.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B] font-bold">
                <tr>
                  <th className="p-3.5 text-start">السيارة والبند</th>
                  <th className="p-3.5 text-start">تفاصيل الصيانة</th>
                  <th className="p-3.5 text-start">تاريخ وفترة الحجز</th>
                  <th className="p-3.5 text-start">الورشة / المركز</th>
                  <th className="p-3.5 text-start">التكلفة الإجمالية</th>
                  <th className="p-3.5 text-start">الحالة</th>
                  <th className="p-3.5 text-end">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[#1E293B]">
                {filteredRecords.map((record) => {
                  const veh = vehicles.find((v) => v.id === record.vehicleId);

                  return (
                    <tr key={record.id} className="hover:bg-[#F8FAFC]/80 transition-colors">
                      <td className="p-3.5">
                        <span className="font-bold text-[#1E293B] block">
                          {veh ? `${veh.make} ${veh.model}` : 'سيارة زفاف'}
                        </span>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="font-mono text-[#582F8E] font-bold text-[11px] bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200">
                            {veh?.plateNumber}
                          </span>
                          <span className="text-[11px] text-[#64748B] font-semibold">
                            {getCategoryLabel(record.category)}
                          </span>
                        </div>
                      </td>

                      <td className="p-3.5">
                        <span className="font-bold text-[#1E293B] block">{record.title}</span>
                        <p className="text-[11px] text-[#64748B] line-clamp-1 mt-0.5 max-w-xs">
                          {record.description}
                        </p>
                      </td>

                      <td className="p-3.5">
                        <span className="font-semibold block">{record.scheduledDate}</span>
                        <span className="text-[11px] text-[#64748B] font-mono block mt-0.5">
                          {record.startTime} ➔ {record.endTime}
                        </span>
                      </td>

                      <td className="p-3.5">
                        <span className="font-semibold text-[#1E293B] block">
                          {record.workshopOrVendorName || 'مركز خدمة داخلي'}
                        </span>
                        {record.invoiceRef && (
                          <span className="text-[11px] text-[#64748B] font-mono block mt-0.5">
                            فاتورة: {record.invoiceRef}
                          </span>
                        )}
                      </td>

                      <td className="p-3.5">
                        <span className="font-black text-[#1E293B] text-sm">
                          {record.cost.toLocaleString()} {currency}
                        </span>
                      </td>

                      <td className="p-3.5">
                        {getStatusBadge(record.status)}
                      </td>

                      <td className="p-3.5 text-end">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenEdit(record)}
                            title="تعديل أمر الصيانة"
                            className="p-1.5 rounded-lg bg-slate-100 text-[#1E293B] hover:bg-slate-200 transition-colors cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(record.id)}
                            title="حذف أمر الصيانة"
                            className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <CarMaintenanceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        recordToEdit={editingRecord}
        onSaved={reloadData}
      />
    </div>
  );
};
