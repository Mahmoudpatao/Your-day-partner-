import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { accessoryStorage } from '../services/accessoryStorage';
import { AccessoryCustomOrder } from '../types';
import { Sparkles, Plus, Search, Filter, Edit2, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { Button } from '../../../components/common/Button';

export const AccessoriesCustomOrdersView: React.FC = () => {
  const { currentBusiness, currentBranch, hasPermission } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<AccessoryCustomOrder | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  const businessId = currentBusiness?.id || 'biz_accessories_1';
  const branchId = currentBranch?.id;

  const orders = accessoryStorage.getCustomOrders(businessId, branchId);
  const customers = storage.getCustomers(businessId);

  const filteredOrders = orders.filter((o) => {
    const cust = customers.find((c) => c.id === o.customerId);
    const matchesSearch =
      o.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (cust?.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.materials.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = selectedStatus === 'all' || o.status === selectedStatus;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-[16px] border border-[#E2E8F0] shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-[#1E293B] flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#582F8E]" />
            الطلبات والتصاميم الخاصة (Bespoke & Custom Orders)
          </h1>
          <p className="text-xs text-[#64748B] mt-0.5">
            إدارة التيجان المصنوعة يدوياً حسب الطلب، الحفر بالليزر على أزرار الأكمام، وتفصيل الطرحات الإسبانية
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="البحث بعنوان الطلب، اسم العميل، أو الخامات..."
            className="w-full pl-3 pr-10 py-2.5 bg-white border border-[#E2E8F0] rounded-xl text-xs focus:outline-none focus:border-[#582F8E]"
          />
        </div>
        <select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          className="px-3 py-2.5 bg-white border border-[#E2E8F0] rounded-xl text-xs font-medium text-[#1E293B] focus:outline-none focus:border-[#582F8E]"
        >
          <option value="all">جميع الحالات</option>
          <option value="inquiry">استفسار أولي</option>
          <option value="approved">معتمد ومؤكد</option>
          <option value="in_production">قيد التصنيع والتنفيذ</option>
          <option value="ready">جاهز للاستلام</option>
          <option value="delivered">تم التسليم</option>
        </select>
      </div>

      {/* Orders Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredOrders.map((ord) => {
          const cust = customers.find((c) => c.id === ord.customerId);
          return (
            <div
              key={ord.id}
              className="bg-white rounded-[16px] p-5 border border-[#E2E8F0] shadow-sm hover:border-[#582F8E]/30 transition-all flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold text-[#1E293B] text-sm">{ord.title}</h3>
                    <p className="text-[11px] text-[#64748B] mt-0.5">
                      العميل: <span className="font-semibold text-[#1E293B]">{cust?.name || 'عميل نقدي'}</span>
                    </p>
                  </div>
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      ord.status === 'ready'
                        ? 'bg-emerald-50 text-emerald-700'
                        : ord.status === 'in_production'
                        ? 'bg-purple-50 text-[#582F8E]'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {ord.status}
                  </span>
                </div>

                <div className="bg-[#F8FAFC] p-3 rounded-xl space-y-1.5 text-xs">
                  <div className="text-[11px] text-[#64748B]">
                    <span className="font-semibold text-[#1E293B]">الخامات: </span>
                    {ord.materials}
                  </div>
                  <div className="text-[11px] text-[#64748B]">
                    <span className="font-semibold text-[#1E293B]">موعد التسليم المستهدف: </span>
                    {ord.targetDate}
                  </div>
                  <div className="text-[11px] text-[#64748B] line-clamp-2">
                    <span className="font-semibold text-[#1E293B]">ملاحظات التصميم: </span>
                    {ord.designNotes}
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
                  <span className="text-[#64748B]">السعر المتفق عليه:</span>
                  <span className="font-bold text-[#582F8E] text-sm">{ord.price} ج.م</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#64748B]">العربون المدفوع:</span>
                  <span className="font-bold text-emerald-600">{ord.depositPaid} ج.م</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
