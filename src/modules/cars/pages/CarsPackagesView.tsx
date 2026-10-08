import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { carStorage } from '../services/carStorage';
import { CarPackage, VehicleCategory } from '../types';
import { CarPackageModal } from '../components/CarPackageModal';
import { Button } from '../../../components/common/Button';
import {
  Sparkles,
  Plus,
  Clock,
  Car,
  UserCheck,
  Check,
  Edit2,
  Trash2,
  Shield,
} from 'lucide-react';

export const CarsPackagesView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency, hasPermission } = useAuth();
  const businessId = currentBusiness?.id || 'biz_cars_1';
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const [packages, setPackages] = useState<CarPackage[]>(() =>
    carStorage.getPackages(businessId, branchId)
  );

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState<CarPackage | null>(null);

  const reloadData = () => {
    setPackages(carStorage.getPackages(businessId, branchId));
  };

  const handleOpenAdd = () => {
    setEditingPkg(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (p: CarPackage) => {
    setEditingPkg(p);
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('هل أنت متأكد من حذف هذه الباقة؟')) {
      carStorage.deletePackage(id);
      reloadData();
    }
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
            <Sparkles className="w-5 h-5 text-[#582F8E]" />
            <span>باقات وعروض سيارات الزفاف (Wedding Car Packages)</span>
          </h2>
          <p className="text-xs text-[#64748B]">
            باقات الزفة الملكية، اليوم الكامل، الليموزين، وسيارات الكلاسيك مع السائق والتزيين
          </p>
        </div>

        {hasPermission('cars.manage_packages') && (
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={handleOpenAdd}
          >
            إنشاء باقة جديدة
          </Button>
        )}
      </div>

      {/* Packages Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {packages.map((pkg) => (
          <div
            key={pkg.id}
            className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4"
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-purple-50 text-[#582F8E] mb-1 inline-block">
                    {categoryLabels[pkg.vehicleCategory] || pkg.vehicleCategory}
                  </span>
                  <h3 className="text-base font-extrabold text-[#1E293B]">{pkg.name}</h3>
                </div>
                <div className="text-left">
                  <span className="text-lg font-black text-[#582F8E] block leading-none">
                    {pkg.basePrice.toLocaleString()}
                  </span>
                  <span className="text-[10px] text-[#64748B]">{currency}</span>
                </div>
              </div>

              <p className="text-xs text-[#64748B] leading-relaxed line-clamp-3">
                {pkg.description}
              </p>

              {/* Package Specs */}
              <div className="grid grid-cols-2 gap-2 text-xs bg-[#F8FAFC] p-3 rounded-xl border border-[#E2E8F0]">
                <div className="flex items-center gap-1.5 text-[#1E293B]">
                  <Clock className="w-3.5 h-3.5 text-[#582F8E]" />
                  <span>{pkg.includedHours} ساعات مشمولة</span>
                </div>
                <div className="flex items-center gap-1.5 text-[#1E293B]">
                  <Car className="w-3.5 h-3.5 text-[#582F8E]" />
                  <span>{pkg.includedTrips} مشاوير / وقفات</span>
                </div>
                <div className="flex items-center gap-1.5 text-[#1E293B] col-span-2 pt-1 border-t border-[#E2E8F0]">
                  <UserCheck className="w-3.5 h-3.5 text-[#582F8E]" />
                  <span>{pkg.driverIncluded ? 'سائق بزي رسمي مشمول' : 'بدون سائق (تأجير ذاتي)'}</span>
                </div>
              </div>

              {/* Features List */}
              {pkg.includedAddons && pkg.includedAddons.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <span className="text-[11px] font-bold text-[#64748B] block">المميزات المشمولة:</span>
                  {pkg.includedAddons.map((addon, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs text-[#1E293B]">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>{addon}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[#F1F5F9]">
              <div className="text-[10px] text-[#64748B]">
                تجهيز: {pkg.preparationBufferMinutes}د • عودة: {pkg.postTripBufferMinutes}د
              </div>

              <div className="flex items-center gap-1">
                {hasPermission('cars.manage_packages') && (
                  <button
                    onClick={() => handleOpenEdit(pkg)}
                    className="p-1.5 text-[#64748B] hover:text-[#582F8E] hover:bg-slate-50 rounded-lg cursor-pointer transition-colors"
                    title="تعديل"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                )}
                {hasPermission('cars.delete') && (
                  <button
                    onClick={() => handleDelete(pkg.id)}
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

      {/* Modal */}
      <CarPackageModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        pkg={editingPkg}
        onSuccess={reloadData}
      />
    </div>
  );
};
