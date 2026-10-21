import React, { useState, useMemo } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { carStorage } from '../services/carStorage';
import { Driver, DriverStatus } from '../types';
import { DriverModal } from '../components/DriverModal';
import { Button } from '../../../components/common/Button';
import {
  UserCheck,
  Plus,
  Search,
  Phone,
  Shield,
  Edit2,
  Trash2,
  Calendar,
  CheckCircle2,
  Clock,
} from 'lucide-react';

export const CarsDriversView: React.FC = () => {
  const { currentBusiness, currentBranchId, hasPermission, currency } = useAuth();
  const businessId = currentBusiness?.id || 'biz_cars_1';
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const [drivers, setDrivers] = useState<Driver[]>(() =>
    carStorage.getDrivers(businessId, branchId)
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);

  const reloadData = () => {
    setDrivers(carStorage.getDrivers(businessId, branchId));
  };

  const filteredDrivers = useMemo(() => {
    return drivers.filter((d) => {
      const matchStatus = selectedStatus === 'all' || d.status === selectedStatus;
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.phone.includes(q) ||
        d.licenseInfo.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [drivers, selectedStatus, searchQuery]);

  const handleOpenAdd = () => {
    setEditingDriver(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (d: Driver) => {
    setEditingDriver(d);
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('هل أنت متأكد من حذف هذا السائق من سجل الطاقم؟')) {
      carStorage.deleteDriver(id);
      reloadData();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#1E293B] flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-[#582F8E]" />
            <span>طاقم سائقي الزفاف والليموزين (Chauffeur Roster)</span>
          </h2>
          <p className="text-xs text-[#64748B]">
            إدارة السائقين المحترفين، الرخص المهنية، سنوات الخبرة، والجاهزية للرحلات
          </p>
        </div>

        {hasPermission('cars.manage_drivers') && (
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={handleOpenAdd}
          >
            إضافة سائق جديد
          </Button>
        )}
      </div>

      {/* Search & Filters */}
      <div className="bg-white p-4 rounded-2xl border border-[#E2E8F0] shadow-xs flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#94A3B8] absolute right-3 top-3" />
          <input
            type="text"
            placeholder="البحث باسم السائق، الهاتف، الرخصة..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs pr-9 pl-3 py-2 border border-[#E2E8F0] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#582F8E]"
          />
        </div>

        <select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          className="text-xs px-3 py-2 border border-[#E2E8F0] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#582F8E] bg-white sm:w-48"
        >
          <option value="all">كافة الحالات</option>
          <option value="available">متاح للرحلات</option>
          <option value="busy">في مشوار حالياً</option>
          <option value="off_duty">في إجازة</option>
          <option value="inactive">غير نشط</option>
        </select>
      </div>

      {/* Drivers Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredDrivers.map((d) => (
          <div
            key={d.id}
            className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-purple-50 text-[#582F8E] font-bold flex items-center justify-center text-base">
                    {d.name.split(' ')[1]?.[0] || d.name[0]}
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-[#1E293B]">{d.name}</h3>
                    <span className="text-[11px] text-[#64748B] flex items-center gap-1 mt-0.5">
                      <Phone className="w-3 h-3 text-[#582F8E]" />
                      <span className="dir-ltr text-right">{d.phone}</span>
                    </span>
                  </div>
                </div>

                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    d.status === 'available'
                      ? 'bg-emerald-100 text-emerald-800'
                      : d.status === 'busy'
                      ? 'bg-purple-100 text-purple-800'
                      : d.status === 'off_duty'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-slate-100 text-slate-800'
                  }`}
                >
                  {d.status === 'available'
                    ? 'جاهز ومتاح'
                    : d.status === 'busy'
                    ? 'في مشوار'
                    : d.status === 'off_duty'
                    ? 'إجازة'
                    : 'غير نشط'}
                </span>
              </div>

              <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#64748B]">نوع التعاقد:</span>
                  <span className="font-bold text-[#582F8E]">
                    {d.employeeId ? 'موظف مثبت (Core Employee)' : 'كابتن فريلانسر باليومية'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#64748B]">درجة الرخصة:</span>
                  <span className="font-semibold text-[#1E293B]">
                    {d.licenseCategory ? (d.licenseCategory === 'first_class' ? 'مهنية درجة أولى' : d.licenseCategory) : d.licenseInfo}
                  </span>
                </div>
                {d.defaultTripCompensationRate !== undefined && (
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B]">مكافأة المشوار:</span>
                    <span className="font-bold text-emerald-700">
                      {d.defaultTripCompensationRate} {currency}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-[#64748B]">سنوات الخبرة:</span>
                  <span className="font-bold text-[#1E293B]">{d.experienceYears} سنوات</span>
                </div>
              </div>

              {d.notes && (
                <p className="text-xs text-[#64748B] leading-relaxed line-clamp-2">
                  {d.notes}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-1 pt-3 border-t border-[#F1F5F9]">
              {hasPermission('cars.manage_drivers') && (
                <button
                  onClick={() => handleOpenEdit(d)}
                  className="p-1.5 text-[#64748B] hover:text-[#582F8E] hover:bg-slate-50 rounded-lg cursor-pointer transition-colors"
                  title="تعديل"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
              )}
              {hasPermission('cars.delete') && (
                <button
                  onClick={() => handleDelete(d.id)}
                  className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer transition-colors"
                  title="حذف"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {filteredDrivers.length === 0 && (
        <div className="text-center py-12 bg-white rounded-2xl border border-[#E2E8F0] p-8 space-y-3">
          <UserCheck className="w-10 h-10 text-[#94A3B8] mx-auto" />
          <h3 className="text-sm font-bold text-[#1E293B]">لا يوجد سائقين مطابقين للبحث</h3>
          <p className="text-xs text-[#64748B]">أضف سائقين جدد لطاقم العمل</p>
        </div>
      )}

      {/* Modal */}
      <DriverModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        driver={editingDriver}
        onSuccess={reloadData}
      />
    </div>
  );
};
