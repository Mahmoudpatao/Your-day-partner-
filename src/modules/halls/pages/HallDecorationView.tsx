import React, { useState } from 'react';
import { Sparkles, Plus, Edit2, Trash2 } from 'lucide-react';
import { WeddingDecoration } from '../types';
import { hallStorage } from '../services/hallStorage';
import { useAuth } from '../../../context/AuthContext';
import { Button } from '../../../components/common/Button';
import { DecorationModal } from '../components/DecorationModal';

export const HallDecorationView: React.FC = () => {
  const { currentBusiness, currency, hasPermission } = useAuth();

  const [decorations, setDecorations] = useState<WeddingDecoration[]>(() =>
    hallStorage.getDecorations(currentBusiness?.id)
  );

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [decorToEdit, setDecorToEdit] = useState<WeddingDecoration | null>(null);

  const reloadData = () => {
    setDecorations(hallStorage.getDecorations(currentBusiness?.id));
  };

  const canManage = hasPermission('hall.manage_services') || hasPermission('manage_catalog');

  const handleSave = (decor: WeddingDecoration) => {
    if (!canManage) return;
    hallStorage.saveDecoration(decor);
    reloadData();
  };

  const handleDelete = (id: string) => {
    if (!canManage) return;
    hallStorage.deleteDecoration(id);
    reloadData();
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#1E293B] flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#582F8E]" />
            تصاميم الكوشة والديكور والمسرح (Decor & Stages)
          </h2>
          <p className="text-xs text-[#64748B]">
            أنماط الثيمات، تنسيق الزهور الطبيعية، كوش المسرح، وممرات العروسين
          </p>
        </div>

        {canManage && (
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => {
              setDecorToEdit(null);
              setIsModalOpen(true);
            }}
          >
            إضافة تصميم كوشة جديد
          </Button>
        )}
      </div>

      {/* Decorations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {decorations.map((decor) => (
          <div
            key={decor.id}
            className="bg-white rounded-[16px] border border-[#E2E8F0] shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col justify-between"
          >
            <div className="relative h-48 bg-slate-100">
              <img
                src={decor.image}
                alt={decor.name}
                className="w-full h-full object-cover"
              />
              <span className="absolute top-2.5 start-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/95 text-[#582F8E] shadow-xs">
                {decor.theme}
              </span>
            </div>

            <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
              <div className="space-y-1">
                <h3 className="text-base font-extrabold text-[#1E293B]">{decor.name}</h3>
                <p className="text-xs text-[#64748B] line-clamp-2">{decor.description}</p>
              </div>

              <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between mt-auto">
                <div>
                  <span className="text-[10px] text-[#64748B] block">تكلفة التصميم</span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-base font-black text-[#582F8E]">
                      {decor.price.toLocaleString()}
                    </span>
                    <span className="text-xs font-bold text-[#64748B]">{currency}</span>
                  </div>
                </div>

                {canManage && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setDecorToEdit(decor);
                        setIsModalOpen(true);
                      }}
                      className="p-1.5 rounded hover:bg-[#F3EAFA] text-[#64748B] hover:text-[#582F8E] cursor-pointer"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(decor.id)}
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

      <DecorationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        decorToEdit={decorToEdit}
        onSave={handleSave}
      />
    </div>
  );
};
