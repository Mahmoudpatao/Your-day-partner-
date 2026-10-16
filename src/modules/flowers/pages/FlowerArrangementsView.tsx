import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { flowerStorage } from '../services/flowerStorage';
import { FlowerArrangement, FlowerArrangementCategory } from '../types';
import { FlowerArrangementModal } from '../components/FlowerArrangementModal';
import {
  Flower2,
  Plus,
  Search,
  Clock,
  Sparkles,
  Edit,
  Trash2,
  Percent,
  Layers,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';

export const FlowerArrangementsView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency, hasPermission, currentUser } = useAuth();
  const businessId = currentBusiness?.id || 'biz_flowers_1';

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [expandedArrId, setExpandedArrId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingArrangement, setEditingArrangement] = useState<FlowerArrangement | null>(null);

  const arrangements = flowerStorage.getArrangements(businessId, currentBranchId);

  const filteredArrangements = arrangements.filter((a) => {
    const matchesSearch =
      a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.description.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory = selectedCategory === 'all' || a.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const handleDelete = (id: string, name: string) => {
    if (!window.confirm(`هل أنت متأكد من حذف تصميم التنسيق «${name}»؟`)) return;
    try {
      flowerStorage.deleteArrangement(id, currentUser?.id);
    } catch (err: any) {
      alert(err?.message || 'فشل حذف التنسيق');
    }
  };

  const categoryLabels: Record<string, string> = {
    all: 'كافة التصاميم والتنسيقات',
    bridal_bouquet: 'مسكات وباقات العرائس (Bridal Bouquets)',
    bridesmaid_bouquet: 'باقات وصيفات العروس (Bridesmaids)',
    boutonniere: 'وردة جيب العريس والبدلة (Boutonniere)',
    centerpiece: 'سنتربيس طاولات المعازيم (Centerpieces)',
    car_decoration: 'تزيين سيارة الزفاف (Car Decor)',
    entrance_arch: 'أقواس ومداخل القاعة (Entrance Arches)',
    stage_backdrop: 'خلفيات وكوشة المسرح (Stage Backdrop)',
    flower_box: 'بوكس وهدايا الزهور (Flower Box)',
    flower_stand: 'حامل واستند زهور (Flower Stand)',
  };

  return (
    <div className="space-y-5 text-right" dir="rtl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-800">
            كتالوج التنسيقات ومسكات العرائس وتجهيز القاعات
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            وصفات التنسيق الفنية (BOM)، مكونات السيقان والزهور، مصنعية التنسيق وهامش الربحية.
          </p>
        </div>

        {hasPermission('flower.manage_arrangements') && (
          <Button
            variant="primary"
            className="flex items-center gap-1.5 self-start sm:self-auto"
            onClick={() => {
              setEditingArrangement(null);
              setModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4" />
            تصميم تنسيق / مسكة جديدة
          </Button>
        )}
      </div>

      {/* Filter and Search */}
      <div className="bg-white p-4 rounded-[16px] border border-slate-200/80 shadow-xs flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="البحث باسم المسكة أو التنسيق أو كود التصميم..."
            className="w-full pr-9 pl-4 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#582F8E]"
          />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="text-xs px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-[#582F8E] text-slate-700"
        >
          {Object.entries(categoryLabels).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {/* Arrangements Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredArrangements.length === 0 ? (
          <div className="col-span-full py-12 text-center text-slate-400 bg-white rounded-[16px] border border-slate-200/80">
            لا توجد تنسيقات زهور مطابقة في هذا التصنيف
          </div>
        ) : (
          filteredArrangements.map((arr) => {
            const isExpanded = expandedArrId === arr.id;
            const grossProfit = arr.price - arr.totalCost;
            const profitMarginPct = arr.price > 0 ? Math.round((grossProfit / arr.price) * 100) : 0;

            return (
              <div
                key={arr.id}
                className="bg-white rounded-[16px] border border-slate-200/80 shadow-xs p-5 flex flex-col justify-between space-y-4 hover:border-purple-200 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-[11px] text-slate-400 bg-slate-100 px-2 py-0.5 rounded">
                      {arr.sku}
                    </span>
                    <span className="text-[11px] font-bold text-[#582F8E] bg-purple-50 px-2.5 py-0.5 rounded-full">
                      {categoryLabels[arr.category] || arr.category}
                    </span>
                  </div>

                  <h3 className="font-bold text-slate-800 text-sm mb-1">{arr.name}</h3>
                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                    {arr.description}
                  </p>

                  {/* Color Palette Chips */}
                  {arr.colorPalette && arr.colorPalette.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap mt-2.5">
                      {arr.colorPalette.map((color, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-medium"
                        >
                          {color}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Financials & Recipe Metrics */}
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 block">سعر البيع المعتمد</span>
                      <span className="text-base font-black text-[#582F8E]">
                        {arr.price.toLocaleString()} {currency || 'ج.م'}
                      </span>
                    </div>

                    <div className="text-left">
                      <span className="text-[10px] text-slate-400 block">التكلفة والربحية</span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-medium text-slate-600 text-xs">
                          {arr.totalCost.toLocaleString()} {currency || 'ج.م'}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                            profitMarginPct >= 40
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {profitMarginPct}%
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 bg-slate-50 p-2 rounded-xl">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      تجهيز: {arr.preparationMinutes} دقيقة
                    </span>
                    <span className="flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5 text-slate-400" />
                      مكونات: {arr.components.length} أصناف زهور
                    </span>
                  </div>

                  {/* Accordion: Recipe BOM Breakdown */}
                  {isExpanded && (
                    <div className="p-3 bg-purple-50/50 rounded-xl border border-purple-100 space-y-1.5 text-[11px]">
                      <div className="font-bold text-slate-700 pb-1 border-b border-purple-100">
                        وصفة التنسيق ومكونات السيقان (Recipe):
                      </div>
                      {arr.components.map((comp, idx) => (
                        <div key={idx} className="flex justify-between text-slate-600">
                          <span>
                            {comp.productName} ({comp.quantity} ساق/قطعة)
                          </span>
                          <span className="font-medium">{comp.total} {currency || 'ج.م'}</span>
                        </div>
                      ))}
                      <div className="flex justify-between text-slate-600 pt-1 border-t border-purple-100">
                        <span>أتعاب ومصنعية المنسق:</span>
                        <span className="font-medium">{arr.laborFee} {currency || 'ج.م'}</span>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-1">
                    <button
                      onClick={() => setExpandedArrId(isExpanded ? null : arr.id)}
                      className="text-[11px] font-bold text-[#582F8E] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>{isExpanded ? 'إخفاء المكونات' : 'عرض وصفة الزهور'}</span>
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>

                    <div className="flex items-center gap-1">
                      {hasPermission('flower.manage_arrangements') && (
                        <>
                          <button
                            onClick={() => {
                              setEditingArrangement(arr);
                              setModalOpen(true);
                            }}
                            className="p-1 rounded-lg text-slate-400 hover:text-[#582F8E] hover:bg-purple-50 transition-colors cursor-pointer"
                            title="تعديل التصميم"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(arr.id, arr.name)}
                            className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="حذف التصميم"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal */}
      {modalOpen && (
        <FlowerArrangementModal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          onSuccess={() => setModalOpen(false)}
          arrangement={editingArrangement}
        />
      )}
    </div>
  );
};
