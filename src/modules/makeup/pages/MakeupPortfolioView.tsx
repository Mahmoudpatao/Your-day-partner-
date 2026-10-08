import React, { useState, useMemo } from 'react';
import { Plus, Image, Sparkles, Filter, Trash2, Edit, Star, Eye } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { makeupStorage } from '../services/makeupStorage';
import { MakeupPortfolioItem } from '../types';
import { PortfolioModal } from '../components/PortfolioModal';
import { Button } from '../../../components/common/Button';

export const MakeupPortfolioView: React.FC = () => {
  const { currentBusiness, currentUser, hasPermission } = useAuth();
  const businessId = currentBusiness?.id || 'biz_makeup_1';

  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MakeupPortfolioItem | null>(null);
  const [previewItem, setPreviewItem] = useState<MakeupPortfolioItem | null>(null);

  const portfolio = useMemo(() => makeupStorage.getPortfolio(businessId), [businessId]);
  const artists = useMemo(() => makeupStorage.getArtists(businessId), [businessId]);

  const filteredItems = useMemo(() => {
    return portfolio.filter((item) => {
      if (categoryFilter === 'all') return true;
      return item.category === categoryFilter;
    });
  }, [portfolio, categoryFilter]);

  const handleEdit = (item: MakeupPortfolioItem) => {
    setSelectedItem(item);
    setModalOpen(true);
  };

  const handleDelete = (itemId: string) => {
    if (window.confirm('هل أنت متأكد من حذف هذه الإطلالة من المعرض؟')) {
      try {
        makeupStorage.deletePortfolioItem(itemId, currentUser?.id);
      } catch (err: any) {
        alert(err.message || 'حدث خطأ أثناء الحذف');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <Image className="w-5 h-5 text-[#582F8E]" />
            <span>معرض إطلالات العرائس والكتالوج (Lookbook & Portfolio)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            استعراض إطلالات العرائس الملكية، المحجبات، السوفت جلام، وتفاصيل تسريحات الشعر لعرضها على العروس.
          </p>
        </div>

        {hasPermission('makeup.manage_portfolio') && (
          <Button
            variant="primary"
            onClick={() => {
              setSelectedItem(null);
              setModalOpen(true);
            }}
            icon={<Plus className="w-4 h-4" />}
          >
            إضافة لوك جديد
          </Button>
        )}
      </div>

      {/* Category Pills Filter */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
        <button
          onClick={() => setCategoryFilter('all')}
          className={`px-3 py-1.5 rounded-xl font-bold transition-all shrink-0 ${
            categoryFilter === 'all'
              ? 'bg-[#582F8E] text-white shadow-xs'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          كافة الإطلالات ({portfolio.length})
        </button>
        <button
          onClick={() => setCategoryFilter('bridal')}
          className={`px-3 py-1.5 rounded-xl font-bold transition-all shrink-0 ${
            categoryFilter === 'bridal'
              ? 'bg-[#582F8E] text-white shadow-xs'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          عرايس ملكي (Bridal)
        </button>
        <button
          onClick={() => setCategoryFilter('veiled')}
          className={`px-3 py-1.5 rounded-xl font-bold transition-all shrink-0 ${
            categoryFilter === 'veiled'
              ? 'bg-[#582F8E] text-white shadow-xs'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          عرايس محجبات (Veiled)
        </button>
        <button
          onClick={() => setCategoryFilter('natural_glam')}
          className={`px-3 py-1.5 rounded-xl font-bold transition-all shrink-0 ${
            categoryFilter === 'natural_glam'
              ? 'bg-[#582F8E] text-white shadow-xs'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          سوفت جلام وطبيعي
        </button>
        <button
          onClick={() => setCategoryFilter('bold_glam')}
          className={`px-3 py-1.5 rounded-xl font-bold transition-all shrink-0 ${
            categoryFilter === 'bold_glam'
              ? 'bg-[#582F8E] text-white shadow-xs'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          هوليوود وجريء
        </button>
        <button
          onClick={() => setCategoryFilter('hair')}
          className={`px-3 py-1.5 rounded-xl font-bold transition-all shrink-0 ${
            categoryFilter === 'hair'
              ? 'bg-[#582F8E] text-white shadow-xs'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          تسريحات شعر وتيجان
        </button>
      </div>

      {/* Gallery Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
        {filteredItems.length === 0 ? (
          <div className="col-span-full py-16 text-center bg-white rounded-2xl border border-dashed border-slate-200 text-slate-400 text-xs">
            لا توجد إطلالات مسجلة في هذا القسم.
          </div>
        ) : (
          filteredItems.map((item) => {
            const artist = artists.find((a) => a.id === item.artistId);
            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition-all group flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-64 overflow-hidden bg-slate-100">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-all duration-300"
                    />

                    {item.isFeatured && (
                      <span className="absolute top-2.5 right-2.5 bg-[#582F8E] text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-xs flex items-center gap-1">
                        <Star className="w-3 h-3 fill-white" /> مميز
                      </span>
                    )}

                    <span className="absolute bottom-2.5 right-2.5 bg-slate-900/70 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-md">
                      {item.category === 'bridal'
                        ? 'عرايس ملكي'
                        : item.category === 'veiled'
                        ? 'عرايس محجبات'
                        : item.category === 'natural_glam'
                        ? 'سوفت جلام'
                        : item.category === 'bold_glam'
                        ? 'هوليوود'
                        : item.category === 'hair'
                        ? 'شعر وتيجان'
                        : 'إطلالة'}
                    </span>
                  </div>

                  <div className="p-4 space-y-2">
                    <h3 className="text-xs font-bold text-slate-900 leading-snug line-clamp-1">
                      {item.title}
                    </h3>

                    {artist && (
                      <p className="text-[11px] text-purple-700 font-medium">
                        الخبيرة: {artist.name}
                      </p>
                    )}

                    {item.description && (
                      <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>
                    )}

                    {item.tags && item.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {item.tags.map((t, idx) => (
                          <span
                            key={idx}
                            className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded"
                          >
                            #{t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-3 border-t border-slate-100 flex items-center justify-between text-xs bg-slate-50/50">
                  <button
                    onClick={() => setPreviewItem(item)}
                    className="text-[#582F8E] hover:text-[#43236e] font-bold text-[11px] flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" /> معاينة بالحجم الكامل
                  </button>

                  <div className="flex items-center gap-1">
                    {hasPermission('makeup.manage_portfolio') && (
                      <button
                        onClick={() => handleEdit(item)}
                        className="p-1 text-slate-500 hover:text-[#582F8E]"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {hasPermission('makeup.manage_portfolio') && (
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="p-1 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Preview Modal */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="bg-white rounded-3xl overflow-hidden max-w-2xl w-full max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-96 bg-black">
              <img
                src={previewItem.imageUrl}
                alt={previewItem.title}
                className="w-full h-full object-contain"
              />
            </div>
            <div className="p-5 space-y-2">
              <h3 className="text-sm font-bold text-slate-900">{previewItem.title}</h3>
              <p className="text-xs text-slate-600">{previewItem.description}</p>
              <div className="flex justify-end pt-2">
                <Button variant="ghost" size="sm" onClick={() => setPreviewItem(null)}>
                  إغلاق
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Portfolio Modal */}
      <PortfolioModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        item={selectedItem}
        onSuccess={() => setModalOpen(false)}
      />
    </div>
  );
};
