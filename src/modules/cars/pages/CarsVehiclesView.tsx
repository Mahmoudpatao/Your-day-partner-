import React, { useState, useMemo } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { carStorage } from '../services/carStorage';
import { Vehicle, VehicleCategory, VehicleStatus } from '../types';
import { VehicleModal } from '../components/VehicleModal';
import { Button } from '../../../components/common/Button';
import {
  Car,
  Plus,
  Search,
  Filter,
  Edit2,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Wrench,
} from 'lucide-react';

export const CarsVehiclesView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency, hasPermission } = useAuth();
  const businessId = currentBusiness?.id || 'biz_cars_1';
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const [vehicles, setVehicles] = useState<Vehicle[]>(() =>
    carStorage.getVehicles(businessId, branchId)
  );
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);

  const reloadData = () => {
    setVehicles(carStorage.getVehicles(businessId, branchId));
  };

  const filteredVehicles = useMemo(() => {
    return vehicles.filter((v) => {
      const matchCategory = selectedCategory === 'all' || v.category === selectedCategory;
      const matchStatus = selectedStatus === 'all' || v.status === selectedStatus;
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        v.make.toLowerCase().includes(q) ||
        v.model.toLowerCase().includes(q) ||
        v.plateNumber.toLowerCase().includes(q) ||
        v.color.toLowerCase().includes(q);
      return matchCategory && matchStatus && matchSearch;
    });
  }, [vehicles, selectedCategory, selectedStatus, searchQuery]);

  const handleOpenAdd = () => {
    setEditingVehicle(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (v: Vehicle) => {
    setEditingVehicle(v);
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('هل أنت متأكد من حذف هذه السيارة من قائمة الأسطول؟')) {
      carStorage.deleteVehicle(id);
      reloadData();
    }
  };

  const handleToggleMaintenance = (v: Vehicle) => {
    const newStatus: VehicleStatus = v.status === 'maintenance' ? 'available' : 'maintenance';
    carStorage.saveVehicle({
      ...v,
      status: newStatus,
      maintenanceNotes: newStatus === 'maintenance' ? 'فحص دوري ونظافة فنية' : undefined,
    });
    reloadData();
  };

  const categoryLabels: Record<VehicleCategory, string> = {
    luxury_sedan: 'سيدان فاخرة',
    premium_sedan: 'سيدان بريميوم',
    suv: 'دفع رباعي فارهة',
    wedding_classic: 'كلاسيك فينتاج',
    limousine: 'ليموزين سترتش',
    luxury_van: 'فان VIP للمواكب',
    convertible: 'كابورليه مكشوفة',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#1E293B] flex items-center gap-2">
            <Car className="w-5 h-5 text-[#582F8E]" />
            <span>أسطول سيارات الزفاف والليموزين</span>
          </h2>
          <p className="text-xs text-[#64748B]">
            إدارة كافة السيارات الفارهة والكلاسيكية، حالتها التشغيلية، وأسعار المشاوير
          </p>
        </div>

        {hasPermission('cars.manage_vehicles') && (
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={handleOpenAdd}
          >
            إضافة سيارة للأسطول
          </Button>
        )}
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-2xl border border-[#E2E8F0] shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#94A3B8] absolute right-3 top-3" />
            <input
              type="text"
              placeholder="البحث بالماركة، الموديل، رقم اللوحة..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs pr-9 pl-3 py-2 border border-[#E2E8F0] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#582F8E]"
            />
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="text-xs px-3 py-2 border border-[#E2E8F0] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#582F8E] bg-white"
          >
            <option value="all">كافة الفئات والتصنيفات</option>
            <option value="luxury_sedan">سيدان فاخرة (Luxury Sedan)</option>
            <option value="premium_sedan">سيدان بريميوم (Premium Sedan)</option>
            <option value="suv">دفع رباعي فارهة (SUV)</option>
            <option value="wedding_classic">كلاسيك زفاف فينتاج (Classic)</option>
            <option value="limousine">ليموزين سترتش ممتدة (Limousine)</option>
            <option value="luxury_van">فان VIP للمواكب (Luxury Van)</option>
            <option value="convertible">كابورليه مكشوفة (Convertible)</option>
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="text-xs px-3 py-2 border border-[#E2E8F0] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#582F8E] bg-white"
          >
            <option value="all">كافة الحالات التشغيلية</option>
            <option value="available">جاهزة ومتاحة للحجز</option>
            <option value="reserved">محجوزة</option>
            <option value="maintenance">في الصيانة الدورية</option>
            <option value="inactive">غير نشطة</option>
          </select>
        </div>
      </div>

      {/* Vehicles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredVehicles.map((v) => (
          <div
            key={v.id}
            className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
          >
            <div>
              {/* Image & Status Badge */}
              <div className="relative h-44 bg-slate-100 overflow-hidden">
                <img
                  src={v.images[0] || 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=800&q=80'}
                  alt={v.model}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-3 right-3 flex items-center gap-1.5">
                  <span
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-full shadow-xs backdrop-blur-xs ${
                      v.status === 'available'
                        ? 'bg-emerald-600 text-white'
                        : v.status === 'maintenance'
                        ? 'bg-amber-600 text-white'
                        : 'bg-slate-700 text-white'
                    }`}
                  >
                    {v.status === 'available'
                      ? 'متاحة للحجز'
                      : v.status === 'maintenance'
                      ? 'صيانة دورية'
                      : 'محجوزة'}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-black/60 text-white backdrop-blur-xs">
                    {categoryLabels[v.category] || v.category}
                  </span>
                </div>

                <div className="absolute bottom-2 right-3 left-3 bg-black/60 backdrop-blur-xs text-white p-2 rounded-xl flex items-center justify-between text-xs">
                  <span className="font-bold">{v.plateNumber}</span>
                  <span className="text-[11px] text-slate-200">{v.color} • موديل {v.year}</span>
                </div>
              </div>

              {/* Body Info */}
              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-[#1E293B]">
                    {v.make} {v.model}
                  </h3>
                  <span className="text-xs text-[#64748B]">{v.seats} مقاعد</span>
                </div>

                {v.description && (
                  <p className="text-xs text-[#64748B] line-clamp-2 leading-relaxed">
                    {v.description}
                  </p>
                )}

                {v.status === 'maintenance' && v.maintenanceNotes && (
                  <div className="p-2 bg-amber-50 border border-amber-200 rounded-lg text-[11px] text-amber-800 flex items-center gap-1.5">
                    <Wrench className="w-3.5 h-3.5 shrink-0" />
                    <span>ملاحظة الصيانة: {v.maintenanceNotes}</span>
                  </div>
                )}

                {/* V2 Tech & Compliance Row */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[10px]">
                  <span className="px-2 py-0.5 rounded-md bg-purple-50 text-[#582F8E] font-bold border border-purple-200">
                    عداد: {v.odometerKm || 18500} كم
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[#1E293B] font-semibold">
                    {v.fuelType ? (v.fuelType === 'gasoline_95' ? 'بنزين 95' : v.fuelType) : 'بنزين 95'}
                  </span>
                  {v.trafficLicenseExpiry && (
                    <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 font-semibold border border-emerald-200">
                      رخصة حتى: {v.trafficLicenseExpiry}
                    </span>
                  )}
                </div>

                <div className="pt-2 border-t border-[#F1F5F9] grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-[10px] text-[#64748B] block">سعر المشوار الأساسي:</span>
                    <span className="font-bold text-[#582F8E]">{v.baseTripRate.toLocaleString()} {currency}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#64748B] block">سعر الساعة الإضافية:</span>
                    <span className="font-bold text-[#1E293B]">{v.baseHourlyRate.toLocaleString()} {currency}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Actions Footer */}
            <div className="p-3 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-between">
              <button
                onClick={() => handleToggleMaintenance(v)}
                className={`text-[11px] font-bold px-2 py-1 rounded-lg border transition-colors cursor-pointer flex items-center gap-1 ${
                  v.status === 'maintenance'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                    : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                }`}
              >
                <Wrench className="w-3 h-3" />
                <span>{v.status === 'maintenance' ? 'إعادة للإتاحة' : 'تحويل لصيانة'}</span>
              </button>

              <div className="flex items-center gap-1">
                {hasPermission('cars.manage_vehicles') && (
                  <button
                    onClick={() => handleOpenEdit(v)}
                    className="p-1.5 text-[#64748B] hover:text-[#582F8E] hover:bg-white rounded-lg cursor-pointer transition-colors"
                    title="تعديل"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                )}
                {hasPermission('cars.delete') && (
                  <button
                    onClick={() => handleDelete(v.id)}
                    className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer transition-colors"
                    title="حذف"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredVehicles.length === 0 && (
        <div className="text-center py-12 bg-white rounded-2xl border border-[#E2E8F0] p-8 space-y-3">
          <Car className="w-10 h-10 text-[#94A3B8] mx-auto" />
          <h3 className="text-sm font-bold text-[#1E293B]">لا توجد سيارات مطابقة لمعايير البحث</h3>
          <p className="text-xs text-[#64748B]">جرّب تغيير فئة السيارة أو معايير الفلترة</p>
        </div>
      )}

      {/* Modal */}
      <VehicleModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        vehicle={editingVehicle}
        onSuccess={reloadData}
      />
    </div>
  );
};
