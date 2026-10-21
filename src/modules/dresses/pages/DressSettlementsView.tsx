import React, { useState, useMemo } from 'react';
import {
  ShieldCheck,
  Plus,
  Receipt,
  CreditCard,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Search,
  Filter,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { DepositSettlementModal } from '../components/DepositSettlementModal';
import { dressV2Storage } from '../services/dressV2Storage';
import { dressStorage } from '../services/dressStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { AtelierDepositSettlement } from '../types/v2';

export const DressSettlementsView: React.FC = () => {
  const { currentBusiness, currentProvider, currency, hasPermission } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [refreshKey, setRefreshKey] = useState(0);

  const customers = storage.getCustomers(currentProvider?.id);
  const dresses = dressStorage.getDresses(currentBusiness?.id);
  const settlements = useMemo(() => {
    return dressV2Storage.getSettlements(currentBusiness?.id);
  }, [currentBusiness?.id, refreshKey]);

  const filteredSettlements = useMemo(() => {
    return settlements.filter((s) => {
      if (statusFilter !== 'all' && s.settlementStatus !== statusFilter) return false;
      const cust = customers.find((c) => c.id === s.customerId);
      const dress = dresses.find((d) => d.id === s.dressId);
      const matchSearch =
        (cust?.name && cust.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (dress?.name && dress.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        s.bookingId.toLowerCase().includes(searchQuery.toLowerCase());
      return matchSearch;
    });
  }, [settlements, statusFilter, searchQuery, customers, dresses]);

  const totalOriginalDeposits = settlements.reduce((sum, s) => sum + s.originalDepositAmount, 0);
  const totalDeductions = settlements.reduce((sum, s) => sum + s.totalDeductions, 0);
  const totalNetRefunded = settlements.reduce((sum, s) => sum + s.netRefundAmount, 0);

  return (
    <div className="space-y-6 text-[#1E293B] font-['Cairo']">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#1E293B] tracking-tight">
            تسوية التأمينات وفحص الاسترجاع (Security Deposit Settlements)
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            إدارة استرداد مبالغ التأمين، خصم تكاليف التلفيات والغرامات، وتوليد الفواتير وسندات الصرف رسمياً
          </p>
        </div>

        {hasPermission('dress.manage_returns') && (
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setIsModalOpen(true)}
          >
            تسوية تأمين عقد جديد
          </Button>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs">
          <span className="text-xs font-bold text-[#64748B]">إجمالي مبالغ التأمين المحصلة</span>
          <div className="text-2xl font-black text-[#1E293B] mt-1">
            {totalOriginalDeposits} {currency}
          </div>
        </div>
        <div className="p-4 bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs">
          <span className="text-xs font-bold text-rose-600">إجمالي الغرامات والاستقطاعات</span>
          <div className="text-2xl font-black text-rose-600 mt-1">
            {totalDeductions} {currency}
          </div>
        </div>
        <div className="p-4 bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs">
          <span className="text-xs font-bold text-emerald-600">صافي المبالغ المستردة للعرائس</span>
          <div className="text-2xl font-black text-emerald-600 mt-1">
            {totalNetRefunded} {currency}
          </div>
        </div>
      </div>

      {/* Settlements Table */}
      <div className="p-5 bg-white rounded-2xl border border-[#E2E8F0] shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute right-3 top-3 text-[#94A3B8]" />
            <input
              type="text"
              placeholder="بحث بالعروس أو الفستان أو العقد..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-3 pr-9 py-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#582F8E]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs p-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl font-bold text-[#1E293B]"
          >
            <option value="all">كافة الحالات</option>
            <option value="refunded">تم استرداد التأمين</option>
            <option value="supplementary_invoice_issued">أضرار تتجاوز التأمين (فاتورة ملحقة)</option>
            <option value="forfeited">تأمين مصادر بالكامل</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                <th className="py-2.5 px-3">تاريخ التسوية</th>
                <th className="py-2.5 px-3">العروس</th>
                <th className="py-2.5 px-3">فستان الزفاف</th>
                <th className="py-2.5 px-3">التأمين الأصلي</th>
                <th className="py-2.5 px-3">الاستقطاعات</th>
                <th className="py-2.5 px-3">المسترد للعروس</th>
                <th className="py-2.5 px-3">حالة التسوية</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {filteredSettlements.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#94A3B8]">
                    لا توجد سجلات تسوية مطابقة
                  </td>
                </tr>
              ) : (
                filteredSettlements.map((s) => {
                  const cust = customers.find((c) => c.id === s.customerId);
                  const dress = dresses.find((d) => d.id === s.dressId);
                  return (
                    <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-3 font-mono text-[#64748B]">{s.inspectionDate}</td>
                      <td className="py-3 px-3 font-bold text-[#1E293B]">{cust?.name || s.customerId}</td>
                      <td className="py-3 px-3 text-[#582F8E] font-bold">{dress?.name || s.dressId}</td>
                      <td className="py-3 px-3 font-bold text-[#1E293B]">
                        {s.originalDepositAmount} {currency}
                      </td>
                      <td className="py-3 px-3 text-rose-600 font-black">
                        {s.totalDeductions > 0 ? `-${s.totalDeductions} ${currency}` : 'لا يوجد خصم'}
                      </td>
                      <td className="py-3 px-3 text-emerald-700 font-black">
                        {s.netRefundAmount} {currency}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            s.settlementStatus === 'refunded'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {s.settlementStatus === 'refunded'
                            ? 'مسترد بنجاح'
                            : s.settlementStatus === 'supplementary_invoice_issued'
                            ? 'فاتورة أضرار ملحقة'
                            : 'مصادَر'}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <DepositSettlementModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSettled={() => setRefreshKey((k) => k + 1)}
      />
    </div>
  );
};
