import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { accessoryStorage } from '../services/accessoryStorage';
import { InventoryMovement } from '../types';
import { Package, Search, Plus, Filter, ArrowUpRight, ArrowDownLeft, AlertCircle } from 'lucide-react';
import { Button } from '../../../components/common/Button';

export const AccessoriesInventoryView: React.FC = () => {
  const { currentBusiness, currentBranch, hasPermission } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [adjustModalOpen, setAdjustModalOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [adjustQty, setAdjustQty] = useState<number>(0);
  const [adjustReason, setAdjustReason] = useState('');

  const businessId = currentBusiness?.id || 'biz_accessories_1';
  const branchId = currentBranch?.id;

  const products = accessoryStorage.getProducts(businessId, branchId);
  const movements = accessoryStorage.getInventoryMovements(businessId);

  const filteredMovements = movements.filter((m) => {
    const prod = products.find((p) => p.id === m.productId);
    const prodName = prod?.nameAr || prod?.name || '';
    const matchesSearch =
      prodName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.reason || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.bookingId || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = selectedType === 'all' || m.type === selectedType;
    return matchesSearch && matchesType;
  });

  const handleAdjustSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductId) return;
    try {
      accessoryStorage.adjustStock(selectedProductId, adjustQty, adjustReason, undefined, 'usr_owner_1');
      setAdjustModalOpen(false);
      setAdjustQty(0);
      setAdjustReason('');
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-[16px] border border-[#E2E8F0] shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-[#1E293B] flex items-center gap-2">
            <Package className="w-5 h-5 text-[#582F8E]" />
            سجل حركات وتدقيق مخزون الإكسسوارات
          </h1>
          <p className="text-xs text-[#64748B] mt-0.5">
            سجل التدقيق الرقابي الصارم (Audit Log) لعمليات الشراء، المبيعات، حجز الإيجار، والاسترجاع
          </p>
        </div>
        {hasPermission('accessory.manage_inventory') && (
          <Button variant="primary" onClick={() => setAdjustModalOpen(true)}>
            <Plus className="w-4 h-4 ml-1.5" />
            تسوية مخزون يدوية
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="البحث بالمنتج، السبب، أو رقم الحجز..."
            className="w-full pl-3 pr-10 py-2.5 bg-white border border-[#E2E8F0] rounded-xl text-xs focus:outline-none focus:border-[#582F8E]"
          />
        </div>
        <select
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
          className="px-3 py-2.5 bg-white border border-[#E2E8F0] rounded-xl text-xs font-medium text-[#1E293B] focus:outline-none focus:border-[#582F8E]"
        >
          <option value="all">جميع أنواع العمليات</option>
          <option value="sale">مبيعات</option>
          <option value="rental_reservation">حجز إيجار</option>
          <option value="rental_return">استرجاع إيجار</option>
          <option value="restock">إعادة تزويد / شراء</option>
          <option value="adjustment">تسوية جردية</option>
          <option value="damaged">تالف</option>
          <option value="lost">مفقود</option>
        </select>
      </div>

      {/* Movements Table */}
      <div className="bg-white rounded-[16px] border border-[#E2E8F0] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="py-3 px-4 font-semibold">التاريخ والوقت</th>
                <th className="py-3 px-4 font-semibold">صنف الإكسسوار</th>
                <th className="py-3 px-4 font-semibold">نوع الحركة</th>
                <th className="py-3 px-4 font-semibold">الكمية</th>
                <th className="py-3 px-4 font-semibold">المتاح (قبل / بعد)</th>
                <th className="py-3 px-4 font-semibold">المحجوز (قبل / بعد)</th>
                <th className="py-3 px-4 font-semibold">الإجمالي (قبل / بعد)</th>
                <th className="py-3 px-4 font-semibold">السبب والبيان</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {filteredMovements.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    لا توجد حركات مخزون مسجلة مطابقة للبحث
                  </td>
                </tr>
              ) : (
                filteredMovements.map((m) => {
                  const prod = products.find((p) => p.id === m.productId);
                  return (
                    <tr key={m.id} className="hover:bg-[#F8FAFC]/50 transition-colors">
                      <td className="py-3 px-4 text-[#1E293B] whitespace-nowrap">
                        {new Date(m.timestamp).toLocaleString('ar-EG')}
                      </td>
                      <td className="py-3 px-4 font-bold text-[#1E293B]">
                        {prod ? prod.nameAr || prod.name : m.productId}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            m.type === 'sale'
                              ? 'bg-emerald-50 text-emerald-700'
                              : m.type === 'rental_reservation'
                              ? 'bg-purple-50 text-[#582F8E]'
                              : m.type === 'rental_return'
                              ? 'bg-blue-50 text-blue-700'
                              : m.type === 'damaged' || m.type === 'lost'
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {m.type}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-extrabold text-[#1E293B]">
                        {m.quantity > 0 ? `+${m.quantity}` : m.quantity}
                      </td>
                      <td className="py-3 px-4 text-[#64748B]">
                        {m.previousAvailable} &rarr; <span className="font-bold text-[#1E293B]">{m.newAvailable}</span>
                      </td>
                      <td className="py-3 px-4 text-[#64748B]">
                        {m.previousReserved} &rarr; <span className="font-bold text-[#1E293B]">{m.newReserved}</span>
                      </td>
                      <td className="py-3 px-4 text-[#64748B]">
                        {m.previousStock} &rarr; <span className="font-bold text-[#1E293B]">{m.newStock}</span>
                      </td>
                      <td className="py-3 px-4 text-[#64748B] max-w-xs truncate">
                        {m.reason || (m.bookingId ? `حجز: ${m.bookingId}` : '-')}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Adjust Modal */}
      {adjustModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[20px] max-w-md w-full p-6 shadow-xl border border-slate-200">
            <h2 className="text-base font-bold text-[#1E293B] mb-4 flex items-center gap-2">
              <Package className="w-5 h-5 text-[#582F8E]" />
              تسوية كمية مخزون يدوية
            </h2>
            <form onSubmit={handleAdjustSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-[#1E293B] mb-1">اختر صنف الإكسسوار</label>
                <select
                  required
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl focus:border-[#582F8E] focus:outline-none"
                >
                  <option value="">-- اختر الصنف --</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nameAr || p.name} (المتاح: {p.availableQuantity})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-[#1E293B] mb-1">
                  كمية التعديل (موجبة للزيادة، سالبة للخصم)
                </label>
                <input
                  type="number"
                  required
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl focus:border-[#582F8E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-medium text-[#1E293B] mb-1">سبب التسوية الجردية</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: جرد دوري، إضافة عينات جديدة، تلف أثناء النقل..."
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl focus:border-[#582F8E] focus:outline-none"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <Button variant="outline" type="button" onClick={() => setAdjustModalOpen(false)}>
                  إلغاء
                </Button>
                <Button variant="primary" type="submit">
                  حفظ الحركة
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
