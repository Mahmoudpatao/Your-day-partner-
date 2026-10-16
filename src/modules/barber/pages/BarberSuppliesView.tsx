import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { barberStorage } from '../services/barberStorage';
import { storage } from '../../../services/storage';
import { BarberSupplyItem } from '../types';
import { BarberSupplyModal } from '../components/BarberSupplyModal';
import { Button } from '../../../components/common/Button';
import {
  Package,
  Plus,
  Edit2,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Search,
} from 'lucide-react';

export const BarberSuppliesView: React.FC = () => {
  const { currentBusiness, currentBranchId, hasPermission, currentUser } = useAuth();
  const businessId = currentBusiness?.id || 'biz_barber_1';
  const branches = storage.getBranches(businessId);

  const [selectedBranch, setSelectedBranch] = useState(currentBranchId);
  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [supplyToEdit, setSupplyToEdit] = useState<BarberSupplyItem | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const supplies = barberStorage.getSupplies(businessId, selectedBranch === 'all' ? undefined : selectedBranch);

  const filteredSupplies = supplies.filter((s) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return s.name.toLowerCase().includes(q) || s.brand.toLowerCase().includes(q);
  });

  const lowStockCount = supplies.filter((s) => s.status === 'low_stock' || s.status === 'out_of_stock').length;

  const handleDelete = (supply: BarberSupplyItem) => {
    if (!window.confirm(`هل أنت متأكد من حذف المستحضر (${supply.name})؟`)) {
      return;
    }
    try {
      barberStorage.deleteSupplyItem(supply.id, currentUser?.id);
      setRefreshKey((k) => k + 1);
    } catch (err: any) {
      alert(err.message || 'فشل حذف المستحضر.');
    }
  };

  return (
    <div className="space-y-6 text-right" dir="rtl">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
            <Package className="w-6 h-6 text-[#582F8E]" />
            مخزون مستحضرات وأدوات الحلاقة والتعقيم
          </h2>
          <p className="text-xs text-slate-500">
            متابعة ماكينات الحلاقة، الشفرات، سوائل التعقيم Barbicide، كريمات الحلاقة، والماسكات.
          </p>
        </div>

        {hasPermission('barber.manage_supplies') && (
          <Button
            variant="primary"
            className="flex items-center gap-2 text-xs font-bold"
            onClick={() => {
              setSupplyToEdit(null);
              setModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4" />
            إضافة مستحضر أو أداة جديدة
          </Button>
        )}
      </div>

      {/* Low Stock Warning Banner */}
      {lowStockCount > 0 && (
        <div className="p-4 bg-amber-50 rounded-[16px] border border-amber-200 text-amber-800 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
          <div className="text-xs">
            <span className="font-bold">تنبيه نقص المخزون: </span>
            يوجد {lowStockCount} مستحضر أو أداة وصلت للحد الأدنى الحرج أو نفدت تماماً، يرجى إعادة الطلب من المورد.
          </div>
        </div>
      )}

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-[16px] border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث بالاسم أو الماركة..."
            className="w-full pl-3 pr-9 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#582F8E]"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <span className="text-xs text-slate-500 font-semibold whitespace-nowrap">الفرع:</span>
          <select
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-1 focus:ring-[#582F8E]"
          >
            <option value="all">كافة الفروع</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-[16px] border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <tr>
                <th className="p-3.5">الأداة / المستحضر</th>
                <th className="p-3.5">الماركة</th>
                <th className="p-3.5">التصنيف</th>
                <th className="p-3.5">الكمية الحالية</th>
                <th className="p-3.5">حد النقص</th>
                <th className="p-3.5">حالة المخزون</th>
                <th className="p-3.5 text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSupplies.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/50">
                  <td className="p-3.5 font-bold text-slate-800">{item.name}</td>
                  <td className="p-3.5 text-slate-600">{item.brand}</td>
                  <td className="p-3.5 text-slate-500">
                    {item.category === 'clippers_blades'
                      ? 'ماكينات وشفرات'
                      : item.category === 'creams_gels'
                      ? 'كريمات ورغوة'
                      : item.category === 'sanitization'
                      ? 'سوائل تعقيم'
                      : item.category === 'facial_masks'
                      ? 'ماسكات بشرة'
                      : 'مستحضرات'}
                  </td>
                  <td className="p-3.5 font-bold text-slate-800">
                    {item.quantity} {item.unit}
                  </td>
                  <td className="p-3.5 text-slate-500">
                    {item.minThreshold} {item.unit}
                  </td>
                  <td className="p-3.5">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold inline-flex items-center gap-1 ${
                        item.status === 'in_stock'
                          ? 'bg-emerald-50 text-emerald-700'
                          : item.status === 'low_stock'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {item.status === 'in_stock' ? (
                        <>
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          متوفر كافي
                        </>
                      ) : item.status === 'low_stock' ? (
                        <>
                          <AlertTriangle className="w-3 h-3 text-amber-600" />
                          منخفض حرج
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3 h-3 text-rose-600" />
                          نافد
                        </>
                      )}
                    </span>
                  </td>
                  <td className="p-3.5 text-center">
                    <div className="flex items-center justify-center gap-1">
                      {hasPermission('barber.manage_supplies') && (
                        <>
                          <button
                            onClick={() => {
                              setSupplyToEdit(item);
                              setModalOpen(true);
                            }}
                            className="p-1 rounded text-slate-500 hover:text-[#582F8E]"
                            title="تعديل"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(item)}
                            className="p-1 rounded text-slate-400 hover:text-rose-600"
                            title="حذف"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      <BarberSupplyModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        supply={supplyToEdit}
        onSuccess={() => setRefreshKey((k) => k + 1)}
      />
    </div>
  );
};
