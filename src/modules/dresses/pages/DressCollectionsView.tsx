import React, { useState } from 'react';
import { Plus, Sparkles, Layers, Tag, Edit, Trash2 } from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { CollectionModal } from '../components/CollectionModal';
import { DressCollection } from '../types';
import { dressStorage } from '../services/dressStorage';
import { useAuth } from '../../../context/AuthContext';

export const DressCollectionsView: React.FC = () => {
  const { currentBusiness, hasPermission } = useAuth();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingCollection, setEditingCollection] = useState<DressCollection | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const collections = dressStorage.getCollections(currentBusiness?.id);
  const dresses = dressStorage.getDresses(currentBusiness?.id);

  const handleDelete = (col: DressCollection) => {
    if (!hasPermission('dress.delete')) return;
    dressStorage.deleteCollection(col.id);
    setRefreshKey((k) => k + 1);
  };

  return (
    <div className="space-y-6 text-[#1E293B]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#1E293B] tracking-tight">
            مجموعات وخطوط الأزياء (Bridal Collections)
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            إدارة الكولكشنات الموسمية، مصممي الأزياء، وربط الفساتين بكل خط إنتاجي
          </p>
        </div>

        {hasPermission('dress.create') && (
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setIsAddModalOpen(true)}
          >
            إضافة مجموعة جديدة
          </Button>
        )}
      </div>

      {/* Grid of collections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {collections.map((col) => {
          const colDresses = dresses.filter((d) => d.collectionId === col.id);
          return (
            <div
              key={col.id}
              className="bg-white rounded-[16px] border border-[#E2E8F0] overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow"
            >
              <div className="relative h-48 bg-slate-100 overflow-hidden">
                <img
                  src={col.coverImage}
                  alt={col.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                <div className="absolute top-3 inset-x-3 flex items-center justify-between">
                  <span className="text-xs font-bold bg-white/90 text-[#582F8E] backdrop-blur-xs px-2.5 py-1 rounded-md">
                    {col.seasonYear}
                  </span>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                      col.isActive ? 'bg-emerald-500 text-white' : 'bg-slate-400 text-white'
                    }`}
                  >
                    {col.isActive ? 'كولكشن نشط' : 'غير نشط'}
                  </span>
                </div>
                <div className="absolute bottom-3 inset-x-3 text-white">
                  <span className="text-[11px] font-medium text-purple-200 block">
                    {col.designer || 'أتيليه زفاف'}
                  </span>
                  <h3 className="text-lg font-bold truncate drop-shadow-xs">{col.name}</h3>
                </div>
              </div>

              <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                <p className="text-xs text-[#475569] leading-relaxed line-clamp-2">
                  {col.description}
                </p>

                {/* Tags and dress count */}
                <div className="pt-2 border-t border-[#F1F5F9] flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 text-[#582F8E] font-bold">
                    <Layers className="w-4 h-4" />
                    <span>{colDresses.length} فستان في المجموعة</span>
                  </div>

                  {col.tags && col.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 text-[11px] text-[#64748B]">
                      {col.tags.slice(0, 3).map((t, i) => (
                        <span key={i} className="bg-[#F8FAFC] border border-[#E2E8F0] px-1.5 py-0.5 rounded">
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-end gap-2">
                  {hasPermission('dress.edit') && (
                    <Button
                      size="sm"
                      variant="outline"
                      icon={<Edit className="w-3.5 h-3.5 text-[#582F8E]" />}
                      onClick={() => setEditingCollection(col)}
                    >
                      تعديل
                    </Button>
                  )}
                  {hasPermission('dress.delete') && (
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Trash2 className="w-3.5 h-3.5 text-rose-500" />}
                      onClick={() => handleDelete(col)}
                    />
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {(isAddModalOpen || editingCollection) && (
        <CollectionModal
          isOpen={isAddModalOpen || !!editingCollection}
          onClose={() => {
            setIsAddModalOpen(false);
            setEditingCollection(null);
          }}
          collectionToEdit={editingCollection}
          onSaved={() => setRefreshKey((k) => k + 1)}
        />
      )}
    </div>
  );
};
