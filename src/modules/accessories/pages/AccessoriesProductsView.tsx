import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { accessoryStorage } from '../services/accessoryStorage';
import { AccessoryProduct, AccessoryCategory, AccessoryMode } from '../types';
import { AccessoryProductModal } from '../components/AccessoryProductModal';
import { Button } from '../../../components/common/Button';
import {
  Gem,
  Plus,
  Search,
  Filter,
  Edit2,
  Trash2,
  Sparkles,
  Tag,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

export const AccessoriesProductsView: React.FC = () => {
  const { currentBusiness, currentBranch, hasPermission } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<AccessoryProduct | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedMode, setSelectedMode] = useState<string>('all');

  const businessId = currentBusiness?.id || 'biz_accessories_1';
  const branchId = currentBranch?.id;
  const products = accessoryStorage.getProducts(businessId, branchId);

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      (p.nameAr || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.sku || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.material || '').toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCat = selectedCategory === 'all' || p.category === selectedCategory;
    const matchesMode = selectedMode === 'all' || p.mode === selectedMode;

    return matchesSearch && matchesCat && matchesMode;
  });

  const handleDelete = (id: string) => {
    if (window.confirm('هل أنت متأكد من رغبتك في حذف هذا الصنف من الكتالوج؟')) {
      accessoryStorage.deleteProduct(id, 'usr_owner_1');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-[16px] border border-[#E2E8F0] shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-[#1E293B] flex items-center gap-2">
            <Gem className="w-5 h-5 text-[#582F8E]" />
            كتالوج ومخزون الإكسسوارات والمجوهرات
          </h1>
          <p className="text-xs text-[#64748B] mt-0.5">
            إدارة التيجان الملكية، أطقم الألماس والزركون، الطرحات الإسبانية، وأزرار البدل
          </p>
        </div>
        {hasPermission('accessory.create') && (
          <Button
            variant="primary"
            onClick={() => {
              setEditingProduct(null);
              setIsModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4 ml-1.5" />
            إضافة قطعة إكسسوارات
          </Button>
        )}
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="البحث بالاسم، الكود (SKU)، أو الخامة..."
            className="w-full pl-3 pr-10 py-2.5 bg-white border border-[#E2E8F0] rounded-xl text-xs focus:outline-none focus:border-[#582F8E]"
          />
        </div>
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="px-3 py-2.5 bg-white border border-[#E2E8F0] rounded-xl text-xs font-medium text-[#1E293B] focus:outline-none focus:border-[#582F8E]"
        >
          <option value="all">جميع التصنيفات ({products.length})</option>
          <option value="tiaras_crowns">تيجان ملكية وزينة رأس</option>
          <option value="jewelry_sets">أطقم مجوهرات كاملة</option>
          <option value="earrings">أقراط وحلقان</option>
          <option value="necklaces">عقود وسلاسل</option>
          <option value="veils">طرح زفاف مطرزة</option>
          <option value="hair_accessories">هيدبيس وتوك شعر</option>
          <option value="handbags">حقائب سواريه</option>
          <option value="groom_accessories">إكسسوارات العريس</option>
        </select>
        <select
          value={selectedMode}
          onChange={(e) => setSelectedMode(e.target.value)}
          className="px-3 py-2.5 bg-white border border-[#E2E8F0] rounded-xl text-xs font-medium text-[#1E293B] focus:outline-none focus:border-[#582F8E]"
        >
          <option value="all">جميع أنماط التشغيل</option>
          <option value="rental">تأجير فقط (Rental)</option>
          <option value="sale">بيع فقط (Sale)</option>
          <option value="both">بيع وتأجير معاً</option>
        </select>
      </div>

      {/* Products Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredProducts.map((prod) => (
          <div
            key={prod.id}
            className="bg-white rounded-[16px] border border-[#E2E8F0] overflow-hidden shadow-sm hover:shadow-md transition flex flex-col justify-between"
          >
            <div>
              {/* Product Header / Image Placeholder */}
              <div className="h-40 bg-gradient-to-tr from-slate-100 to-purple-50 flex items-center justify-center relative p-3">
                {prod.image ? (
                  <img src={prod.image} alt={prod.name} className="h-full w-full object-cover rounded-lg" />
                ) : (
                  <Gem className="w-12 h-12 text-[#582F8E]/40" />
                )}
                <div className="absolute top-3 right-3 flex items-center gap-1.5">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/90 shadow-sm text-[#582F8E]">
                    {prod.sku}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      prod.mode === 'rental'
                        ? 'bg-purple-100 text-[#582F8E]'
                        : prod.mode === 'sale'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {prod.mode === 'rental' ? 'إيجار' : prod.mode === 'sale' ? 'بيع' : 'بيع وإيجار'}
                  </span>
                </div>
              </div>

              {/* Product Body */}
              <div className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#1E293B] line-clamp-1">{prod.nameAr || prod.name}</h3>
                </div>
                <p className="text-xs text-[#64748B] line-clamp-2">{prod.description}</p>

                <div className="text-[11px] text-[#64748B] space-y-0.5 pt-1">
                  <div>الخامة: <span className="font-semibold text-[#1E293B]">{prod.material || 'غير محدد'}</span></div>
                  <div>اللون: <span className="font-semibold text-[#1E293B]">{prod.color || 'غير محدد'}</span></div>
                </div>

                {/* Stock & Availability Pills */}
                <div className="flex items-center justify-between text-xs pt-2 border-t border-[#E2E8F0]">
                  <span className="text-[#64748B]">
                    المتاح: <strong className="text-emerald-600">{prod.availableQuantity}</strong> / {prod.stockQuantity}
                  </span>
                  {prod.reservedQuantity > 0 && (
                    <span className="text-purple-600 font-semibold text-[11px]">
                      {prod.reservedQuantity} محجوز للإيجار
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Price Footer & Actions */}
            <div className="p-4 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-between">
              <div>
                {prod.mode === 'rental' && (
                  <div>
                    <span className="text-xs text-[#64748B] block">سعر الإيجار:</span>
                    <span className="text-sm font-extrabold text-[#582F8E]">{prod.rentalPrice} ج.م</span>
                  </div>
                )}
                {prod.mode === 'sale' && (
                  <div>
                    <span className="text-xs text-[#64748B] block">سعر البيع:</span>
                    <span className="text-sm font-extrabold text-[#1E293B]">{prod.salePrice} ج.م</span>
                  </div>
                )}
                {prod.mode === 'both' && (
                  <div>
                    <span className="text-[10px] text-[#64748B] block">إيجار: {prod.rentalPrice} ج.م</span>
                    <span className="text-xs font-extrabold text-[#582F8E]">بيع: {prod.salePrice} ج.م</span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {hasPermission('accessory.edit') && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="p-1.5 text-xs text-[#582F8E]"
                    onClick={() => {
                      setEditingProduct(prod);
                      setIsModalOpen(true);
                    }}
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </Button>
                )}
                {hasPermission('accessory.delete') && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="p-1.5 text-xs text-rose-500 hover:text-rose-700"
                    onClick={() => handleDelete(prod.id)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredProducts.length === 0 && (
        <div className="bg-white rounded-[16px] border border-[#E2E8F0] p-12 text-center text-[#64748B]">
          <Gem className="w-10 h-10 mx-auto text-slate-300 mb-2" />
          <p className="text-sm font-semibold">لم يتم العثور على قطع إكسسوارات مطابقة لمعايير البحث.</p>
        </div>
      )}

      {/* Modal */}
      <AccessoryProductModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={() => setIsModalOpen(false)}
        product={editingProduct}
        businessId={businessId}
        providerId="prov_egypt_1"
        branchId={branchId}
      />
    </div>
  );
};
