import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { flowerStorage } from '../services/flowerStorage';
import { FlowerProduct, FlowerCategory } from '../types';
import { FlowerProductModal } from '../components/FlowerProductModal';
import {
  Package,
  Plus,
  Search,
  Filter,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Edit,
  Tag,
  DollarSign,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';

export const FlowerCatalogView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency, hasPermission, currentUser } = useAuth();
  const businessId = currentBusiness?.id || 'biz_flowers_1';

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [onlyLowStock, setOnlyLowStock] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<FlowerProduct | null>(null);

  const products = flowerStorage.getProducts(businessId, currentBranchId);
  const suppliers = flowerStorage.getSuppliers(businessId);

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.nameAr.includes(searchQuery) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.color.includes(searchQuery);

    const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;
    const matchesLowStock = !onlyLowStock || p.stockQuantity <= p.minThreshold;

    return matchesSearch && matchesCategory && matchesLowStock;
  });

  const handleDelete = (id: string, name: string) => {
    if (!window.confirm(`هل أنت متأكد من حذف صنف الزهور «${name}»؟`)) return;
    try {
      flowerStorage.deleteProduct(id, currentUser?.id);
    } catch (err: any) {
      alert(err?.message || 'فشل حذف المنتج');
    }
  };

  const categoryLabels: Record<string, string> = {
    all: 'كافة الأصناف والزهور',
    roses: 'الورود والروز (Roses)',
    cut_flowers: 'زهور القطف (Cut Flowers)',
    exotics: 'الأوركيد والزهور النادرة (Exotics)',
    greenery: 'الفروع والخضرة (Greenery)',
    dried_preserved: 'المجفف والمحفوظ (Dried)',
    vases_bases: 'الفازات والقواعد (Vases)',
    accessories_ribbons: 'الشرائط ومواد التغليف (Ribbons)',
  };

  return (
    <div className="space-y-5 text-right" dir="rtl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-800">
            مستودع وخامات الزهور الطبيعية وسيقان الورد
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            إدارة المخزون الحي للزهور المستوردة والمحلية، أسعار التكلفة والتجزئة، وحدود إعادة الطلب.
          </p>
        </div>

        {hasPermission('flower.manage_products') && (
          <Button
            variant="primary"
            className="flex items-center gap-1.5 self-start sm:self-auto"
            onClick={() => {
              setEditingProduct(null);
              setModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4" />
            إضافة صنف زهور جديد
          </Button>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-[16px] border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="البحث بالاسم، الصنف، اللون، أو رمز SKU..."
              className="w-full pr-9 pl-4 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#582F8E]"
            />
          </div>

          <div className="flex items-center gap-2">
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

            <button
              onClick={() => setOnlyLowStock(!onlyLowStock)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border ${
                onlyLowStock
                  ? 'bg-rose-50 border-rose-200 text-rose-700'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
              <span>النواقص فقط</span>
            </button>
          </div>
        </div>
      </div>

      {/* Catalog Table */}
      <div className="bg-white rounded-[16px] border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/80 text-slate-500 font-bold">
                <th className="py-3 px-4">كود SKU</th>
                <th className="py-3 px-4">اسم صنف الورد</th>
                <th className="py-3 px-4">التصنيف</th>
                <th className="py-3 px-4">اللون</th>
                <th className="py-3 px-4">المصدر</th>
                <th className="py-3 px-4">التكلفة / البيع</th>
                <th className="py-3 px-4 text-center">الرصيد المتاح</th>
                <th className="py-3 px-4 text-center">الحالة</th>
                <th className="py-3 px-4 text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    لا توجد أصناف زهور تطابق معايير البحث
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const isLow = p.stockQuantity <= p.minThreshold;
                  const supplier = suppliers.find((s) => s.id === p.supplierId);

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-4 font-mono font-medium text-slate-600">
                        {p.sku}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-800 block">{p.nameAr || p.name}</span>
                        <span className="text-[10px] text-slate-400 font-sans">{p.name}</span>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {categoryLabels[p.category] || p.category}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium text-[11px]">
                          {p.color}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-600 text-[11px]">
                        {p.origin === 'imported_holland'
                          ? 'هولندا'
                          : p.origin === 'imported_ecuador'
                          ? 'الإكوادور'
                          : p.origin === 'imported_kenya'
                          ? 'كينيا'
                          : 'محلي (مصر)'}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-800 block">
                          {p.salePrice} {currency || 'ج.م'}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          تكلفة: {p.stemPrice} {currency || 'ج.م'} / {p.unit}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1 font-bold px-2.5 py-1 rounded-full text-xs ${
                            isLow
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {isLow && <AlertTriangle className="w-3 h-3" />}
                          {p.stockQuantity} {p.unit}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            p.active
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {p.active ? 'نشط' : 'معطل'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          {hasPermission('flower.manage_products') && (
                            <>
                              <button
                                onClick={() => {
                                  setEditingProduct(p);
                                  setModalOpen(true);
                                }}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-[#582F8E] hover:bg-purple-50 transition-colors cursor-pointer"
                                title="تعديل الصنف"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDelete(p.id, p.nameAr || p.name)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                title="حذف الصنف"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {modalOpen && (
        <FlowerProductModal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          onSuccess={() => setModalOpen(false)}
          product={editingProduct}
        />
      )}
    </div>
  );
};
