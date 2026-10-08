import React, { useState } from 'react';
import { Package, Plus, Copy, Edit2, Trash2, CheckCircle2, XCircle, Users, Utensils, Cake, Sparkles, Music } from 'lucide-react';
import { WeddingPackage } from '../types';
import { hallStorage } from '../services/hallStorage';
import { useAuth } from '../../../context/AuthContext';
import { Button } from '../../../components/common/Button';
import { PackageModal } from '../components/PackageModal';

export const HallPackagesView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency, hasPermission } = useAuth();

  const halls = hallStorage.getHalls(currentBusiness?.id, currentBranchId);
  const [packages, setPackages] = useState<WeddingPackage[]>(() =>
    hallStorage.getPackages(currentBusiness?.id)
  );

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [packageToEdit, setPackageToEdit] = useState<WeddingPackage | null>(null);

  const reloadData = () => {
    setPackages(hallStorage.getPackages(currentBusiness?.id));
  };

  React.useEffect(() => {
    reloadData();
  }, [currentBusiness?.id, currentBranchId]);

  const handleSave = (pkg: WeddingPackage) => {
    if (!hasPermission('hall.manage_packages')) return;
    hallStorage.savePackage(pkg);
    reloadData();
  };

  const handleDuplicate = (id: string) => {
    if (!hasPermission('hall.manage_packages')) return;
    hallStorage.duplicatePackage(id);
    reloadData();
  };

  const handleToggleActive = (pkg: WeddingPackage) => {
    if (!hasPermission('hall.manage_packages')) return;
    hallStorage.savePackage({ ...pkg, isActive: !pkg.isActive });
    reloadData();
  };

  const canManagePackages = hasPermission('hall.manage_packages');

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#1E293B] flex items-center gap-2">
            <Package className="w-5 h-5 text-[#582F8E]" />
            باقات الزفاف والأعراس الملكية الشاملة
          </h2>
          <p className="text-xs text-[#64748B]">
            إدارة الباقات المتكاملة (القاعة، البوفيه، الكوشة، التورتة، والزفة) وتخصيص الأسعار
          </p>
        </div>

        {canManagePackages && (
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => {
              setPackageToEdit(null);
              setIsModalOpen(true);
            }}
          >
            إنشاء باقة جديدة
          </Button>
        )}
      </div>

      {/* Packages Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {packages.map((pkg) => {
          const menu = pkg.menuId ? hallStorage.getMenuById(pkg.menuId) : undefined;
          const cake = pkg.cakeId ? hallStorage.getCakeById(pkg.cakeId) : undefined;
          const decor = pkg.decorationId ? hallStorage.getDecorationById(pkg.decorationId) : undefined;

          return (
            <div
              key={pkg.id}
              className={`bg-white rounded-[16px] border transition-all duration-200 p-5 flex flex-col justify-between space-y-4 shadow-sm hover:shadow-md ${
                pkg.isActive ? 'border-[#E2E8F0]' : 'border-slate-200 opacity-75'
              }`}
            >
              {/* Header Badge & Name */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  {pkg.badgeText ? (
                    <span className="text-[11px] font-bold bg-[#F3EAFA] text-[#582F8E] px-2.5 py-0.5 rounded-full border border-purple-200">
                      {pkg.badgeText}
                    </span>
                  ) : (
                    <span className="text-[11px] font-bold text-[#64748B]">باقة زفاف</span>
                  )}

                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      pkg.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {pkg.isActive ? 'نشطة' : 'معطلة'}
                  </span>
                </div>

                <h3 className="text-base font-extrabold text-[#1E293B] leading-snug">
                  {pkg.name}
                </h3>

                <p className="text-xs text-[#64748B] line-clamp-2 leading-relaxed">
                  {pkg.description}
                </p>
              </div>

              {/* Guest Capacity */}
              <div className="flex items-center gap-1.5 text-xs text-[#1E293B] font-semibold p-2 rounded-[8px] bg-slate-50 border border-[#E2E8F0]">
                <Users className="w-4 h-4 text-[#582F8E]" />
                <span>سعة الضيوف: {pkg.minGuests} - {pkg.maxGuests} فرد</span>
              </div>

              {/* Inclusions Highlights */}
              <div className="space-y-1.5 text-xs">
                <span className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider block">
                  المكونات المشمولة
                </span>
                <div className="space-y-1 text-[11px]">
                  {menu && (
                    <div className="flex items-center gap-1.5 text-[#1E293B]">
                      <Utensils className="w-3.5 h-3.5 text-[#582F8E] shrink-0" />
                      <span className="truncate">بوفيه: {menu.name}</span>
                    </div>
                  )}
                  {cake && (
                    <div className="flex items-center gap-1.5 text-[#1E293B]">
                      <Cake className="w-3.5 h-3.5 text-[#582F8E] shrink-0" />
                      <span className="truncate">تورتة: {cake.name}</span>
                    </div>
                  )}
                  {decor && (
                    <div className="flex items-center gap-1.5 text-[#1E293B]">
                      <Sparkles className="w-3.5 h-3.5 text-[#582F8E] shrink-0" />
                      <span className="truncate">كوشة: {decor.name}</span>
                    </div>
                  )}
                  {pkg.entertainmentIds && pkg.entertainmentIds.length > 0 && (
                    <div className="flex items-center gap-1.5 text-[#1E293B]">
                      <Music className="w-3.5 h-3.5 text-[#582F8E] shrink-0" />
                      <span>فقرات استعراضية وزفة ({pkg.entertainmentIds.length})</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Price & Actions */}
              <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between mt-auto">
                <div>
                  <span className="text-[10px] text-[#64748B] block">السعر الإجمالي</span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-lg font-black text-[#582F8E]">
                      {pkg.price.toLocaleString()}
                    </span>
                    <span className="text-xs font-bold text-[#64748B]">{currency}</span>
                  </div>
                </div>

                {canManagePackages && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleDuplicate(pkg.id)}
                      title="تكرار الباقة لإنشاء نسخة جديدة"
                      className="p-1.5 rounded-[8px] hover:bg-slate-100 text-[#64748B] hover:text-[#1E293B] cursor-pointer"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        setPackageToEdit(pkg);
                        setIsModalOpen(true);
                      }}
                      title="تعديل الباقة"
                      className="p-1.5 rounded-[8px] hover:bg-[#F3EAFA] text-[#64748B] hover:text-[#582F8E] cursor-pointer"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleToggleActive(pkg)}
                      title={pkg.isActive ? 'تعطيل الباقة' : 'تفعيل الباقة'}
                      className="p-1.5 rounded-[8px] hover:bg-slate-100 text-[#64748B] cursor-pointer"
                    >
                      {pkg.isActive ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <XCircle className="w-4 h-4 text-slate-400" />
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <PackageModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        packageToEdit={packageToEdit}
        onSave={handleSave}
        halls={halls}
      />
    </div>
  );
};
