import React, { useState } from 'react';
import { Music, Plus, Clock, Edit2, Trash2 } from 'lucide-react';
import { WeddingEntertainment } from '../types';
import { hallStorage } from '../services/hallStorage';
import { useAuth } from '../../../context/AuthContext';
import { Button } from '../../../components/common/Button';
import { EntertainmentModal } from '../components/EntertainmentModal';

export const HallEntertainmentView: React.FC = () => {
  const { currentBusiness, currency, hasPermission } = useAuth();

  const [entertainments, setEntertainments] = useState<WeddingEntertainment[]>(() =>
    hallStorage.getEntertainments(currentBusiness?.id)
  );

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [entertainmentToEdit, setEntertainmentToEdit] = useState<WeddingEntertainment | null>(null);

  const reloadData = () => {
    setEntertainments(hallStorage.getEntertainments(currentBusiness?.id));
  };

  const canManage = hasPermission('hall.manage_services') || hasPermission('manage_catalog');

  const handleSave = (ent: WeddingEntertainment) => {
    if (!canManage) return;
    hallStorage.saveEntertainment(ent);
    reloadData();
  };

  const handleDelete = (id: string) => {
    if (!canManage) return;
    hallStorage.deleteEntertainment(id);
    reloadData();
  };

  const getTypeBadge = (type: string) => {
    const map: Record<string, string> = {
      traditional_zaffa: 'زفة فلكلورية ومزمار',
      dj: 'دي جي وهندسة صوت',
      fire_show: 'فاير شو وسباركيلز',
      live_band: 'فرقة موسيقية لايف',
      singer: 'مطرب / فنان',
      dancer: 'استعراض فلكلوري',
      other: 'فقرة ترفيهية',
    };
    return map[type] || type;
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#1E293B] flex items-center gap-2">
            <Music className="w-5 h-5 text-[#582F8E]" />
            الفقرات الفنية والزفات والعروض (Entertainment)
          </h2>
          <p className="text-xs text-[#64748B]">
            زفات العروسين، الفرق الفلكلورية، عروض الفاير شو، والدي جي
          </p>
        </div>

        {canManage && (
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => {
              setEntertainmentToEdit(null);
              setIsModalOpen(true);
            }}
          >
            إضافة فقرة جديدة
          </Button>
        )}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {entertainments.map((ent) => (
          <div
            key={ent.id}
            className="bg-white rounded-[16px] border border-[#E2E8F0] shadow-sm hover:shadow-md transition-all p-5 flex flex-col justify-between space-y-4"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold bg-[#F3EAFA] text-[#582F8E] px-2.5 py-0.5 rounded-full border border-purple-200">
                  {getTypeBadge(ent.type)}
                </span>
                <span className="text-[11px] text-[#64748B] flex items-center gap-1 font-semibold">
                  <Clock className="w-3.5 h-3.5 text-[#582F8E]" />
                  {ent.durationMinutes} دقيقة
                </span>
              </div>

              <h3 className="text-base font-extrabold text-[#1E293B]">{ent.name}</h3>

              <p className="text-xs text-[#64748B] line-clamp-3 leading-relaxed">
                {ent.description}
              </p>
            </div>

            <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between mt-auto">
              <div>
                <span className="text-[10px] text-[#64748B] block">تكلفة الفقرة</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-base font-black text-[#582F8E]">
                    {ent.price.toLocaleString()}
                  </span>
                  <span className="text-xs font-bold text-[#64748B]">{currency}</span>
                </div>
              </div>

              {canManage && (
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      setEntertainmentToEdit(ent);
                      setIsModalOpen(true);
                    }}
                    className="p-1.5 rounded hover:bg-[#F3EAFA] text-[#64748B] hover:text-[#582F8E] cursor-pointer"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(ent.id)}
                    className="p-1.5 rounded hover:bg-rose-50 text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <EntertainmentModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        entertainmentToEdit={entertainmentToEdit}
        onSave={handleSave}
      />
    </div>
  );
};
