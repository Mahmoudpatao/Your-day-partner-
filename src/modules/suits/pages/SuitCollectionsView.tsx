import React, { useState } from 'react';
import { Plus, Layers, Edit, Trash2, Calendar, Tag, Briefcase } from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { CollectionModal } from '../components/CollectionModal';
import { SuitCollection } from '../types';
import { suitStorage } from '../services/suitStorage';
import { useAuth } from '../../../context/AuthContext';

export const SuitCollectionsView: React.FC = () => {
  const { currentBusiness, hasPermission } = useAuth();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingCollection, setEditingCollection] = useState<SuitCollection | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const collections = suitStorage.getCollections(currentBusiness?.id);
  const allSuits = suitStorage.getSuits(currentBusiness?.id);

  const handleDelete = (col: SuitCollection) => {
    if (!hasPermission('suit.delete') && !hasPermission('suit.manage_collections')) {
      return;
    }
    suitStorage.deleteCollection(col.id);
    setRefreshKey((k) => k + 1);
  };

  return (
    <div className="space-y-6 text-[#1E293B]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#1E293B] tracking-tight">
            تشكيلات ومجموعات بدلات العريس (Suit Collections)
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            إدارة الكولكشنات الموسمية، خطوط الأزياء الرجالية، وتصنيف البدلات حسب المناسبات
          </p>
        </div>

        {(hasPermission('suit.create') || hasPermission('suit.manage_collections')) && (
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setIsAddModalOpen(true)}
          >
            إضافة تشكيلة جديدة
          </Button>
        )}
      </div>

      {/* Collections Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {collections.map((col) => {
          const count = allSuits.filter((s) => s.collectionId === col.id).length;
          return (
            <div
              key={col.id}
              className="bg-white rounded-[16px] border border-[#E2E8F0] overflow-hidden hover:shadow-md transition-all duration-200 flex flex-col justify-between group"
            >
              <div>
                <div className="relative h-48 bg-slate-100 overflow-hidden">
                  <img
                    src={col.coverImage}
                    alt={col.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
                  <div className="absolute top-3 inset-x-3 flex items-center justify-between pointer-events-none">
                    <span className="text-[11px] font-bold bg-white/90 text-[#1E293B] px-2.5 py-1 rounded-md shadow-xs">
                      {col.seasonYear}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        col.isActive ? 'bg-emerald-500 text-white' : 'bg-slate-400 text-white'
                      }`}
                    >
                      {col.isActive ? 'نشطة' : 'غير نشطة'}
                    </span>
                  </div>
                  <div className="absolute bottom-3 inset-x-3 text-white pointer-events-none">
                    <h3 className="text-base font-bold truncate drop-shadow-xs">{col.name}</h3>
                    {col.nameEn && <span className="text-[11px] text-purple-200 block truncate">{col.nameEn}</span>}
                  </div>
                </div>

                <div className="p-4 space-y-2.5">
                  {col.designer && (
                    <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
                      <Briefcase className="w-3.5 h-3.5 text-[#582F8E]" />
                      <span>المصمم: <strong className="text-[#1E293B]">{col.designer}</strong></span>
                    </div>
                  )}

                  <p className="text-xs text-[#64748B] line-clamp-2 leading-relaxed">
                    {col.description || 'لا يوجد وصف مضاف لهذه التشكيلة.'}
                  </p>

                  {col.tags && col.tags.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap pt-1">
                      {col.tags.map((t) => (
                        <span
                          key={t}
                          className="text-[10px] bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-0.5 rounded text-[#64748B]"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="p-4 pt-3 border-t border-[#E2E8F0] bg-slate-50/50 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#582F8E]">
                  {count} {count === 1 ? 'بدلة مسجلة' : 'بدلات مسجلة'}
                </span>

                <div className="flex items-center gap-1">
                  {(hasPermission('suit.edit') || hasPermission('suit.manage_collections')) && (
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Edit className="w-3.5 h-3.5 text-[#582F8E]" />}
                      onClick={() => setEditingCollection(col)}
                    />
                  )}
                  {hasPermission('suit.delete') && (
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

      <CollectionModal
        isOpen={isAddModalOpen || !!editingCollection}
        collectionToEdit={editingCollection}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingCollection(null);
        }}
        onSaved={() => setRefreshKey((k) => k + 1)}
      />
    </div>
  );
};
