import React, { useState, useMemo } from 'react';
import { Plus, Search, Filter, Edit, Trash2, PackageCheck, AlertTriangle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { makeupStorage } from '../services/makeupStorage';
import { MakeupSupplyItem } from '../types';
import { SupplyModal } from '../components/SupplyModal';
import { Button } from '../../../components/common/Button';
import { storage } from '../../../services/storage';

export const MakeupSuppliesView: React.FC = () => {
  const { currentBusiness, currentBranchId, currentUser, hasPermission } = useAuth();
  const businessId = currentBusiness?.id || 'biz_makeup_1';
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;
  const branches = storage.getBranches(businessId);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedSupply, setSelectedSupply] = useState<MakeupSupplyItem | null>(null);

  const supplies = useMemo(() => {
    return makeupStorage.getSupplies(businessId, branchId);
  }, [businessId, branchId]);

  const filteredSupplies = useMemo(() => {
    return supplies.filter((s) => {
      const matchSearch =
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.brand.toLowerCase().includes(searchQuery.toLowerCase());
      const matchStatus = statusFilter === 'all' || s.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [supplies, searchQuery, statusFilter]);

  const handleEdit = (item: MakeupSupplyItem) => {
    setSelectedSupply(item);
    setModalOpen(true);
  };

  const handleDelete = (itemId: string) => {
    if (window.confirm('هل أنت متأكد من حذف هذا المستحضر من الحقيبة؟')) {
      try {
        makeupStorage.deleteSupplyItem(itemId, currentUser?.id);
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
            <PackageCheck className="w-5 h-5 text-[#582F8E]" />
            <span>حقيبة المستحضرات ومخزون التجميل (Beauty Kit & Supplies)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            متابعة المستحضرات والماركات العالمية، صلاحية المواد، ومستوى حد الأمان لإعادة الطلب الفوري.
          </p>
        </div>

        {hasPermission('makeup.manage_supplies') && (
          <Button
            variant="primary"
            onClick={() => {
              setSelectedSupply(null);
              setModalOpen(true);
            }}
            icon={<Plus className="w-4 h-4" />}
          >
            إضافة مستحضر جديد
          </Button>
        )}
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث بالاسم أو البراند..."
            className="w-full pl-3 pr-9 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#582F8E] focus:bg-white"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <Filter className="w-4 h-4 text-slate-400 shrink-0" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full md:w-auto px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#582F8E]"
          >
            <option value="all">كافة الحالات</option>
            <option value="in_stock">متوفر بشكل كافي (In Stock)</option>
            <option value="low_stock">منخفض وقارب على النفاد (Low Stock)</option>
            <option value="out_of_stock">نفد من الحقيبة (Out of Stock)</option>
          </select>
        </div>
      </div>

      {/* Supplies Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 text-[11px]">
              <tr>
                <th className="p-3.5">المستحضر والاسم التجاري</th>
                <th className="p-3.5">الماركة / البراند</th>
                <th className="p-3.5">القسم</th>
                <th className="p-3.5">الكمية الحالية</th>
                <th className="p-3.5">حد الأمان</th>
                <th className="p-3.5">تاريخ الصلاحية</th>
                <th className="p-3.5">الحالة</th>
                <th className="p-3.5">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredSupplies.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400">
                    لا توجد مستحضرات تجميل مسجلة مطابقة للبحث.
                  </td>
                </tr>
              ) : (
                filteredSupplies.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-all">
                    <td className="p-3.5 font-bold text-slate-900">
                      <div>{item.name}</div>
                      {item.notes && <div className="text-[10px] text-slate-400 font-normal">{item.notes}</div>}
                    </td>

                    <td className="p-3.5 font-semibold text-[#582F8E]">
                      {item.brand}
                    </td>

                    <td className="p-3.5 text-slate-500">
                      {item.category === 'foundation'
                        ? 'كريم أساس'
                        : item.category === 'powder'
                        ? 'بودرة وآيشادو'
                        : item.category === 'lashes'
                        ? 'رموش'
                        : item.category === 'lipstick'
                        ? 'روج ومحددات'
                        : item.category === 'hygiene'
                        ? 'تعقيم وفرش'
                        : item.category === 'hair_product'
                        ? 'تصفيف شعر'
                        : 'عناية بشرة'}
                    </td>

                    <td className="p-3.5 font-black text-slate-900 font-mono text-sm">
                      {item.quantity} <span className="text-[11px] font-normal text-slate-400">{item.unit}</span>
                    </td>

                    <td className="p-3.5 text-slate-500 font-mono">
                      {item.minThreshold} {item.unit}
                    </td>

                    <td className="p-3.5 font-mono text-[11px] text-slate-500">
                      {item.expirationDate || 'غير محدد'}
                    </td>

                    <td className="p-3.5">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
                          item.status === 'in_stock'
                            ? 'bg-emerald-100 text-emerald-800'
                            : item.status === 'low_stock'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {item.status === 'in_stock' ? (
                          <>
                            <CheckCircle2 className="w-3 h-3" /> متوفر
                          </>
                        ) : item.status === 'low_stock' ? (
                          <>
                            <AlertTriangle className="w-3 h-3" /> قارب على النفاد
                          </>
                        ) : (
                          'نفد'
                        )}
                      </span>
                    </td>

                    <td className="p-3.5">
                      <div className="flex items-center gap-1">
                        {hasPermission('makeup.manage_supplies') && (
                          <button
                            onClick={() => handleEdit(item)}
                            className="p-1.5 text-slate-500 hover:text-[#582F8E] hover:bg-purple-50 rounded-lg"
                            title="تعديل"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {hasPermission('makeup.manage_supplies') && (
                          <button
                            onClick={() => handleDelete(item.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                            title="حذف"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Supply Modal */}
      <SupplyModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        item={selectedSupply}
        onSuccess={() => setModalOpen(false)}
      />
    </div>
  );
};
