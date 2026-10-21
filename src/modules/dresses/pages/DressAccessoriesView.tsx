import React, { useState, useMemo } from 'react';
import {
  Sparkles,
  Plus,
  Search,
  Filter,
  Layers,
  Edit,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Shirt,
  DollarSign,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { AccessoryItemModal } from '../components/AccessoryItemModal';
import { dressV2Storage } from '../services/dressV2Storage';
import { dressStorage } from '../services/dressStorage';
import { useAuth } from '../../../context/AuthContext';
import { AtelierAccessoryItem, AtelierAccessoryCategory } from '../types/v2';

export const DressAccessoriesView: React.FC = () => {
  const { currentBusiness, currency, hasPermission } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAccessory, setEditingAccessory] = useState<AtelierAccessoryItem | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const dresses = dressStorage.getDresses(currentBusiness?.id);
  const accessories = useMemo(() => {
    return dressV2Storage.getAtelierAccessories(currentBusiness?.id);
  }, [currentBusiness?.id, refreshKey]);

  const filteredAccessories = useMemo(() => {
    return accessories.filter((a) => {
      if (selectedCategory !== 'all' && a.category !== selectedCategory) return false;
      const matchSearch =
        a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchSearch;
    });
  }, [accessories, selectedCategory, searchQuery]);

  const handleDelete = (id: string) => {
    if (window.confirm('هل أنت متأكد من حذف هذا الإكسسوار من الكتالوج؟')) {
      dressV2Storage.deleteAtelierAccessory(id);
      setRefreshKey((k) => k + 1);
    }
  };

  return (
    <div className="space-y-6 text-[#1E293B] font-['Cairo']">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#1E293B] tracking-tight">
            كتالوج ومخزون إكسسوارات العرائس (Bridal Accessories & Add-ons)
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            إدارة الطرحات الملكية، التيجان، القفازات، الجيبونات، وتوصيات التنسيق التلقائي المقترنة بكل فستان زفاف
          </p>
        </div>

        {hasPermission('dress.create') && (
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => {
              setEditingAccessory(null);
              setIsModalOpen(true);
            }}
          >
            إضافة إكسسوار جديد
          </Button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="p-4 bg-white rounded-2xl border border-[#E2E8F0] shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 absolute right-3 top-3 text-[#94A3B8]" />
            <input
              type="text"
              placeholder="بحث بالاسم، الكود، أو مواصفات الخامة..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-3 pr-9 py-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#582F8E]"
            />
          </div>

          <div className="text-xs font-bold text-[#582F8E] flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            إجمالي قطع المخزون: {accessories.reduce((sum, a) => sum + a.totalQuantity, 0)} قطعة
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs font-bold">
          {[
            { id: 'all', label: 'كافة الإكسسوارات' },
            { id: 'veil', label: 'الطرحات' },
            { id: 'tiara', label: 'التيجان' },
            { id: 'gloves', label: 'القفازات' },
            { id: 'petticoat', label: 'الجيبونات' },
            { id: 'belt', label: 'الأحزمة' },
            { id: 'bridal_bag', label: 'الحقائب' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                selectedCategory === cat.id
                  ? 'bg-[#582F8E] text-white shadow-xs'
                  : 'bg-[#F8FAFC] text-[#64748B] hover:text-[#1E293B] border border-[#E2E8F0]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Accessories */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredAccessories.length === 0 ? (
          <div className="sm:col-span-3 p-12 text-center bg-white rounded-2xl border border-[#E2E8F0] text-xs text-[#94A3B8]">
            لا توجد إكسسوارات مطابقة للفئة المحددة
          </div>
        ) : (
          filteredAccessories.map((item) => {
            const pairedDresses = dresses.filter((d) => item.recommendedWithDressIds.includes(d.id));
            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden flex flex-col justify-between transition-all hover:border-purple-200"
              >
                <div>
                  {/* Photo Banner */}
                  <div className="relative h-48 bg-slate-100 overflow-hidden">
                    <img
                      src={item.photoUrl}
                      alt={item.name}
                      className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                    />
                    <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-xs text-[#582F8E] text-[11px] font-bold px-2.5 py-1 rounded-full border border-purple-200">
                      {item.code}
                    </div>
                    <div className="absolute bottom-3 left-3 bg-[#1E293B]/80 text-white text-[10px] font-bold px-2.5 py-1 rounded-full">
                      المتاح: {item.availableQuantity} من {item.totalQuantity}
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-4 space-y-3">
                    <div>
                      <h3 className="text-sm font-bold text-[#1E293B]">{item.name}</h3>
                      <p className="text-xs text-[#64748B] line-clamp-2 mt-1 leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    {/* Pricing Pill */}
                    <div className="flex items-center justify-between text-xs p-2.5 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]">
                      <div>
                        <span className="text-[10px] text-[#64748B] block">سعر الإيجار</span>
                        <span className="font-extrabold text-[#582F8E]">
                          {item.rentalPrice} {currency}
                        </span>
                      </div>
                      <div className="text-left">
                        <span className="text-[10px] text-[#64748B] block">مبلغ التأمين</span>
                        <span className="font-bold text-[#1E293B]">
                          {item.depositAmount} {currency}
                        </span>
                      </div>
                    </div>

                    {/* Paired Dresses Badge */}
                    {pairedDresses.length > 0 && (
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-[#64748B] block flex items-center gap-1">
                          <Shirt className="w-3 h-3 text-[#582F8E]" />
                          تنسيق مقترح مع:
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {pairedDresses.map((d) => (
                            <span
                              key={d.id}
                              className="text-[10px] px-2 py-0.5 bg-purple-50 text-[#582F8E] rounded-md font-bold"
                            >
                              {d.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Actions Footer */}
                <div className="p-3 bg-slate-50/70 border-t border-[#F1F5F9] flex items-center justify-between">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      item.availableQuantity > 0
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {item.availableQuantity > 0 ? 'جاهز للحجز' : 'مؤجر بالكامل'}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setEditingAccessory(item);
                        setIsModalOpen(true);
                      }}
                      className="p-1.5 text-[#64748B] hover:text-[#582F8E] hover:bg-purple-50 rounded-lg transition-colors cursor-pointer"
                      title="تعديل الإكسسوار"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="p-1.5 text-[#64748B] hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      title="حذف الإكسسوار"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <AccessoryItemModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        accessory={editingAccessory}
        onSaved={() => setRefreshKey((k) => k + 1)}
      />
    </div>
  );
};
