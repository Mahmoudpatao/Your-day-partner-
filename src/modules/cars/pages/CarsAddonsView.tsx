import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { carStorage } from '../services/carStorage';
import { CarAddon } from '../types';
import { CarAddonModal } from '../components/CarAddonModal';
import { Button } from '../../../components/common/Button';
import {
  Shield,
  Plus,
  Sparkles,
  Edit2,
  Trash2,
  Flower2,
  CheckCircle2,
} from 'lucide-react';

export const CarsAddonsView: React.FC = () => {
  const { currentBusiness, currency, hasPermission } = useAuth();
  const businessId = currentBusiness?.id || 'biz_cars_1';

  const [addons, setAddons] = useState<CarAddon[]>(() =>
    carStorage.getAddons(businessId)
  );

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAddon, setEditingAddon] = useState<CarAddon | null>(null);

  const reloadData = () => {
    setAddons(carStorage.getAddons(businessId));
  };

  const handleOpenAdd = () => {
    setEditingAddon(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (a: CarAddon) => {
    setEditingAddon(a);
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('هل أنت متأكد من حذف هذا التجهيز؟')) {
      carStorage.deleteAddon(id);
      reloadData();
    }
  };

  const categoryLabels: Record<string, string> = {
    flowers: 'زهور وورود طبيعية',
    decoration: 'أشرطة وزينة كلاسيك',
    vip: 'مراسم وضيافة VIP',
    service: 'خدمات إضافية',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#1E293B] flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#582F8E]" />
            <span>تجهيزات وزينة سيارات الزفاف (Car Addons & Decor)</span>
          </h2>
          <p className="text-xs text-[#64748B]">
            إدارة الورود الطبيعية، أشرطة الساتان، السجاد الأحمر، والضيافة الملوكية لسيارات الزفاف
          </p>
        </div>

        {hasPermission('cars.manage_addons') && (
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={handleOpenAdd}
          >
            إضافة تجهيز جديد
          </Button>
        )}
      </div>

      {/* Addons Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {addons.map((a) => (
          <div
            key={a.id}
            className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-[#582F8E] mb-1 inline-block">
                    {categoryLabels[a.category] || a.category}
                  </span>
                  <h3 className="text-sm font-extrabold text-[#1E293B]">{a.name}</h3>
                </div>
                <div className="text-left shrink-0">
                  <span className="text-base font-black text-[#582F8E] block leading-none">
                    {a.price.toLocaleString()}
                  </span>
                  <span className="text-[10px] text-[#64748B]">{currency}</span>
                </div>
              </div>

              {a.description && (
                <p className="text-xs text-[#64748B] leading-relaxed line-clamp-3">
                  {a.description}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[#F1F5F9]">
              <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                جاهز للتثبيت
              </span>

              <div className="flex items-center gap-1">
                {hasPermission('cars.manage_addons') && (
                  <button
                    onClick={() => handleOpenEdit(a)}
                    className="p-1.5 text-[#64748B] hover:text-[#582F8E] hover:bg-slate-50 rounded-lg cursor-pointer transition-colors"
                    title="تعديل"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                )}
                {hasPermission('cars.manage_addons') && (
                  <button
                    onClick={() => handleDelete(a.id)}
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
      <CarAddonModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        addon={editingAddon}
        onSuccess={reloadData}
      />
    </div>
  );
};
