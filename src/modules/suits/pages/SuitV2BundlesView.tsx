import React, { useState, useMemo } from 'react';
import {
  Sparkles,
  Package,
  Plus,
  ShoppingBag,
  CheckCircle,
  Tag,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Input, Select } from '../../../components/common/FormInputs';
import { Modal } from '../../../components/common/Modal';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { suitV2Storage } from '../services/suitV2Storage';
import { SuitBundleDefinition, SuitAccessoryInventoryItem } from '../types/v2';

export const SuitV2BundlesView: React.FC = () => {
  const { currentBusiness, currency, hasPermission } = useAuth();
  const [selectedBranch, setSelectedBranch] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'bundles' | 'inventory'>('bundles');
  const [refreshKey, setRefreshKey] = useState(0);

  // Modal State for new bundle
  const [isBundleModalOpen, setIsBundleModalOpen] = useState(false);
  const [bundleName, setBundleName] = useState('باقة التاكسيدو الملكي الفاخرة');
  const [bundleNameEn, setBundleNameEn] = useState('Royal Tuxedo Luxury Bundle');
  const [bundleDesc, setBundleDesc] = useState('تشمل بدلة تاكسيدو + قميص سهرة وينج + بابيون حرير + أزرار أكمام بلاتين + حذاء جلد رسمي.');
  const [packagePrice, setPackagePrice] = useState('11500');
  const [standalonePrice, setStandalonePrice] = useState('14500');
  const [errorMessage, setErrorMessage] = useState('');

  const branches = storage.getBranches(currentBusiness?.id);
  const bundles = useMemo(() => {
    return suitV2Storage.getBundles(currentBusiness?.id);
  }, [currentBusiness?.id, refreshKey]);

  const accessoryInventory = useMemo(() => {
    return suitV2Storage.getAccessoryInventory(currentBusiness?.id, selectedBranch);
  }, [currentBusiness?.id, selectedBranch, refreshKey]);

  const handleCreateBundle = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!currentBusiness?.id) {
      setErrorMessage('سياق المنشأة غير محدد.');
      return;
    }

    const bId = `bnd_${Date.now()}`;
    const pPrice = Number(packagePrice) || 0;
    const sPrice = Number(standalonePrice) || 0;

    const newBundle: SuitBundleDefinition = {
      id: bId,
      businessId: currentBusiness.id,
      branchId: branches[0]?.id,
      name: bundleName,
      nameEn: bundleNameEn,
      description: bundleDesc,
      includedComponentCategories: ['tuxedo', 'shirt', 'bow_tie', 'cufflinks', 'shoes'],
      packagePrice: pPrice,
      standaloneSumPrice: sPrice,
      discountAmount: Math.max(0, sPrice - pPrice),
      isActive: true,
      coverImage: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=600&q=80',
    };

    try {
      suitV2Storage.saveBundle(newBundle);
      setIsBundleModalOpen(false);
      setRefreshKey((k) => k + 1);
    } catch (err: any) {
      setErrorMessage(err.message || 'فشل في حفظ الباقة.');
    }
  };

  return (
    <div className="space-y-6 text-[#1E293B]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold bg-[#F3EAFA] text-[#582F8E] px-2.5 py-0.5 rounded-full">
              باقات العروض وإكسسوارات البدلات V2
            </span>
          </div>
          <h2 className="text-xl font-extrabold text-[#1E293B] tracking-tight mt-1">
            باقات التاكسيدو المتكاملة ومخزون الملحقات (Bundles & Accessories)
          </h2>
          <p className="text-xs text-[#64748B]">
            تسعير الباقات الشاملة، إدارة أرصدة القمصان والأحذية والأزرار، وتفادي حجز إكسسوارات غير متوفرة
          </p>
        </div>

        <div className="flex items-center gap-2">
          {hasPermission('suit.manage_pricing') && (
            <Button
              variant="primary"
              onClick={() => setIsBundleModalOpen(true)}
              icon={<Plus className="w-4 h-4" />}
            >
              إنشاء باقة جديدة
            </Button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[#E2E8F0]">
        <button
          onClick={() => setActiveTab('bundles')}
          className={`pb-3 px-4 text-xs font-bold transition-colors border-b-2 cursor-pointer ${
            activeTab === 'bundles'
              ? 'border-[#582F8E] text-[#582F8E]'
              : 'border-transparent text-[#64748B] hover:text-[#1E293B]'
          }`}
        >
          باقات التاكسيدو المتكاملة ({bundles.length})
        </button>
        <button
          onClick={() => setActiveTab('inventory')}
          className={`pb-3 px-4 text-xs font-bold transition-colors border-b-2 cursor-pointer ${
            activeTab === 'inventory'
              ? 'border-[#582F8E] text-[#582F8E]'
              : 'border-transparent text-[#64748B] hover:text-[#1E293B]'
          }`}
        >
          أرصدة مخزون الإكسسوارات والملحقات ({accessoryInventory.length})
        </button>
      </div>

      {/* Content */}
      {activeTab === 'bundles' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {bundles.map((b) => (
            <div key={b.id} className="bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs overflow-hidden flex flex-col justify-between">
              <div className="p-5 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-extrabold text-base text-[#1E293B]">{b.name}</h4>
                    <p className="text-xs text-[#64748B]">{b.nameEn}</p>
                  </div>
                  <span className="px-2.5 py-1 text-xs font-bold bg-emerald-50 text-emerald-700 rounded-full border border-emerald-200">
                    وفر {b.discountAmount.toLocaleString()} {currency}
                  </span>
                </div>

                <p className="text-xs text-[#475569] leading-relaxed">{b.description}</p>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {b.includedComponentCategories.map((cat, idx) => (
                    <span key={idx} className="bg-purple-50 text-[#582F8E] font-bold text-[10px] px-2.5 py-1 rounded-[6px]">
                      {cat === 'tuxedo' ? 'بدلة تاكسيدو فاخرة' : cat === 'shirt' ? 'قميص وينج' : cat === 'bow_tie' ? 'بابيون حرير' : cat === 'cufflinks' ? 'أزرار كبس' : cat === 'shoes' ? 'حذاء جلد سهرة' : cat}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-4 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-[#94A3B8] line-through block">
                    {b.standaloneSumPrice.toLocaleString()} {currency}
                  </span>
                  <span className="font-black text-lg text-[#582F8E]">
                    {b.packagePrice.toLocaleString()} {currency}
                  </span>
                </div>
                <span className="text-xs font-bold text-[#64748B]">سعر الباقة الموحد</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-[#F8FAFC] text-[#64748B] font-bold border-b border-[#E2E8F0]">
                <tr>
                  <th className="py-3.5 px-4">اسم الإكسسوار</th>
                  <th className="py-3.5 px-4">الفئة</th>
                  <th className="py-3.5 px-4">إجمالي الرصيد</th>
                  <th className="py-3.5 px-4">المتاح حالياً</th>
                  <th className="py-3.5 px-4">المحجوز للعقود</th>
                  <th className="py-3.5 px-4">سعر الإيجار</th>
                  <th className="py-3.5 px-4">تكلفة الاستبدال عند الفقد</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {accessoryInventory.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F8FAFC]/80 transition-colors">
                    <td className="py-3 px-4 font-bold text-[#1E293B]">{item.name}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-[6px] bg-slate-100 text-slate-700 text-[11px] font-semibold">
                        {item.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-bold">{item.totalQuantity} قطعة</td>
                    <td className="py-3 px-4 font-bold text-emerald-600">{item.availableQuantity} قطعة</td>
                    <td className="py-3 px-4 font-bold text-purple-600">{item.reservedQuantity} قطعة</td>
                    <td className="py-3 px-4 font-bold text-[#1E293B]">{item.rentalPrice} {currency}</td>
                    <td className="py-3 px-4 font-mono text-rose-600">{item.replacementCost} {currency}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Create Bundle */}
      <Modal
        isOpen={isBundleModalOpen}
        onClose={() => setIsBundleModalOpen(false)}
        title="إنشاء باقة تاكسيدو متكاملة جديدة"
      >
        <form onSubmit={handleCreateBundle} className="space-y-4 text-xs">
          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-[10px] text-xs font-bold">
              {errorMessage}
            </div>
          )}

          <Input
            label="اسم الباقة بالعربية *"
            value={bundleName}
            onChange={(e) => setBundleName(e.target.value)}
          />

          <Input
            label="اسم الباقة بالإنجليزية"
            value={bundleNameEn}
            onChange={(e) => setBundleNameEn(e.target.value)}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="سعر الباقة الإجمالي (ج.م) *"
              type="number"
              value={packagePrice}
              onChange={(e) => setPackagePrice(e.target.value)}
            />
            <Input
              label="مجموع الأسعار المنفردة (ج.م) *"
              type="number"
              value={standalonePrice}
              onChange={(e) => setStandalonePrice(e.target.value)}
            />
          </div>

          <Input
            label="وصف مكونات الباقة"
            value={bundleDesc}
            onChange={(e) => setBundleDesc(e.target.value)}
          />

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button variant="ghost" onClick={() => setIsBundleModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" variant="primary">
              حفظ الباقة
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
