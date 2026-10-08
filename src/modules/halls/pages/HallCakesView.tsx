import React, { useState } from 'react';
import { Cake, Plus, Edit2, Trash2 } from 'lucide-react';
import { WeddingCake } from '../types';
import { hallStorage } from '../services/hallStorage';
import { useAuth } from '../../../context/AuthContext';
import { Button } from '../../../components/common/Button';
import { CakeModal } from '../components/CakeModal';

export const HallCakesView: React.FC = () => {
  const { currentBusiness, currency, hasPermission } = useAuth();

  const [cakes, setCakes] = useState<WeddingCake[]>(() =>
    hallStorage.getCakes(currentBusiness?.id)
  );

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [cakeToEdit, setCakeToEdit] = useState<WeddingCake | null>(null);

  const reloadData = () => {
    setCakes(hallStorage.getCakes(currentBusiness?.id));
  };

  const canManage = hasPermission('hall.manage_services') || hasPermission('manage_catalog');

  const handleSave = (cake: WeddingCake) => {
    if (!canManage) return;
    hallStorage.saveCake(cake);
    reloadData();
  };

  const handleDelete = (id: string) => {
    if (!canManage) return;
    hallStorage.deleteCake(id);
    reloadData();
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#1E293B] flex items-center gap-2">
            <Cake className="w-5 h-5 text-[#582F8E]" />
            خيارات وتصاميم تورتات الزفاف (Wedding Cakes)
          </h2>
          <p className="text-xs text-[#64748B]">
            سجل تورتات الأعراس متعددة الأدوار، النكهات، سعة التقديم، والأسعار
          </p>
        </div>

        {canManage && (
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => {
              setCakeToEdit(null);
              setIsModalOpen(true);
            }}
          >
            إضافة تورتة زفاف جديدة
          </Button>
        )}
      </div>

      {/* Cakes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {cakes.map((cake) => (
          <div
            key={cake.id}
            className="bg-white rounded-[16px] border border-[#E2E8F0] shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col justify-between"
          >
            <div className="relative h-48 bg-slate-100">
              <img
                src={cake.image}
                alt={cake.name}
                className="w-full h-full object-cover"
              />
              <span className="absolute top-2.5 start-2.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/95 text-[#582F8E] shadow-xs">
                {cake.tiers} أدوار • تكفي {cake.servings} فرد
              </span>
            </div>

            <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
              <div className="space-y-1">
                <h3 className="text-base font-extrabold text-[#1E293B]">{cake.name}</h3>
                <p className="text-xs text-[#64748B] line-clamp-2">{cake.description}</p>
                {cake.flavor && (
                  <p className="text-[11px] text-[#582F8E] font-medium pt-1">
                    النكهة: {cake.flavor}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between mt-auto">
                <div>
                  <span className="text-[10px] text-[#64748B] block">السعر المستقل</span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-base font-black text-[#582F8E]">
                      {cake.price.toLocaleString()}
                    </span>
                    <span className="text-xs font-bold text-[#64748B]">{currency}</span>
                  </div>
                </div>

                {canManage && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setCakeToEdit(cake);
                        setIsModalOpen(true);
                      }}
                      className="p-1.5 rounded hover:bg-[#F3EAFA] text-[#64748B] hover:text-[#582F8E] cursor-pointer"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(cake.id)}
                      className="p-1.5 rounded hover:bg-rose-50 text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <CakeModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        cakeToEdit={cakeToEdit}
        onSave={handleSave}
      />
    </div>
  );
};
