import React, { useState, useMemo } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { carStorage } from '../services/carStorage';
import { carV2Storage } from '../services/carV2Storage';
import { CarExpenseLog, CarExpenseCategory } from '../types';
import { CarExpenseModal } from '../components/CarExpenseModal';
import { Button } from '../../../components/common/Button';
import {
  Fuel,
  DollarSign,
  Plus,
  Search,
  Filter,
  Car,
  TrendingUp,
  Receipt,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Edit2,
  PieChart,
  BarChart2,
  Layers,
} from 'lucide-react';

export const CarsExpensesView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency, hasPermission } = useAuth();
  const businessId = currentBusiness?.id;
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const [expenses, setExpenses] = useState<CarExpenseLog[]>(() =>
    businessId ? carV2Storage.getExpenses(businessId, branchId) : []
  );
  const [activeTab, setActiveTab] = useState<'expenses_ledger' | 'unit_profitability'>('expenses_ledger');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<CarExpenseLog | null>(null);

  const reloadData = () => {
    if (businessId) {
      setExpenses(carV2Storage.getExpenses(businessId, branchId));
    }
  };

  const vehicles = useMemo(() => (businessId ? carStorage.getVehicles(businessId, branchId) : []), [businessId, branchId]);

  const profitability = useMemo(() => {
    return businessId ? carV2Storage.calculateVehicleProfitability(businessId, branchId) : [];
  }, [businessId, branchId, expenses]);

  const filteredExpenses = useMemo(() => {
    return expenses.filter((e) => {
      const matchCat = selectedCategory === 'all' || e.category === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        (e.notes && e.notes.toLowerCase().includes(q)) ||
        (e.receiptReference && e.receiptReference.toLowerCase().includes(q));

      return matchCat && matchSearch;
    });
  }, [expenses, selectedCategory, searchQuery]);

  // Aggregate OPEX KPIs
  const totalExpenses = useMemo(() => {
    return expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
  }, [expenses]);

  const totalFuel = useMemo(() => {
    return expenses.filter((e) => e.category === 'fuel').reduce((sum, e) => sum + (e.amount || 0), 0);
  }, [expenses]);

  const totalRevenue = useMemo(() => {
    return profitability.reduce((sum, p) => sum + p.totalRevenue, 0);
  }, [profitability]);

  const totalNetProfit = useMemo(() => {
    return profitability.reduce((sum, p) => sum + p.netOperationalProfit, 0);
  }, [profitability]);

  const overallMarginPercent = useMemo(() => {
    return totalRevenue > 0 ? Math.round((totalNetProfit / totalRevenue) * 1000) / 10 : 0;
  }, [totalRevenue, totalNetProfit]);

  const handleOpenAdd = () => {
    setEditingExpense(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (e: CarExpenseLog) => {
    setEditingExpense(e);
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('هل أنت متأكد من حذف هذا المصروف التشغيلي؟')) {
      carV2Storage.deleteExpense(id);
      reloadData();
    }
  };

  const getCategoryBadge = (cat: CarExpenseCategory) => {
    switch (cat) {
      case 'fuel':
        return <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">بنزين ووقود</span>;
      case 'toll_gates':
        return <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800">كارتة وبوابات</span>;
      case 'parking_valet':
        return <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-800">جراج وفاليه</span>;
      case 'car_wash':
        return <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-teal-100 text-teal-800">غسيل وتنظيف</span>;
      case 'decor_procurement':
        return <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-purple-800">شراء ورد وزينة</span>;
      case 'driver_per_diem':
        return <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800">بدل وجبات سائق</span>;
      case 'other_operational':
        return <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-gray-100 text-gray-800">نثريات تشغيل</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-[#582F8E] via-[#6B3BA7] to-[#7C43C7] rounded-2xl p-6 text-white shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/20 text-white backdrop-blur-xs">
              التكاليف المباشرة والربحية V2
            </span>
            <span className="text-xs text-purple-200">
              {currentBusiness?.name || 'رويال ليموزين مصر'}
            </span>
          </div>
          <h2 className="text-xl font-black">الوقود ومصروفات الأسطول وربحية السيارات</h2>
          <p className="text-xs text-purple-100 mt-1 max-w-xl">
            متابعة دقيقة لكل لتر بنزين، ورسوم الكارتة، ومكافآت السائقين، مع حساب الأرباح التشغيلية الحقيقية لكل سيارة زفاف (Unit Economics).
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="primary"
            onClick={handleOpenAdd}
            icon={<Plus className="w-4 h-4" />}
            className="bg-white text-[#582F8E] hover:bg-white/90 border-transparent font-bold"
          >
            تسجيل مصروف جديد (OPEX)
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <span className="text-xs font-bold text-[#64748B] block">إجمالي المصروفات المباشرة</span>
          <span className="text-2xl font-black text-[#1E293B] mt-1 block">
            {totalExpenses.toLocaleString()} {currency}
          </span>
          <span className="text-[11px] text-[#64748B] font-semibold block mt-1">وقود وكارتات ونثريات</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <span className="text-xs font-bold text-[#64748B] block">تكاليف الوقود فقط</span>
          <span className="text-2xl font-black text-amber-600 mt-1 block">
            {totalFuel.toLocaleString()} {currency}
          </span>
          <span className="text-[11px] text-amber-700 font-semibold block mt-1">بنزين 95 و 92 للمواكب</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <span className="text-xs font-bold text-[#64748B] block">صافي الأرباح التشغيلية</span>
          <span className="text-2xl font-black text-emerald-600 mt-1 block">
            {totalNetProfit.toLocaleString()} {currency}
          </span>
          <span className="text-[11px] text-emerald-700 font-semibold block mt-1">بعد استقطاع كافة المصروفات</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <span className="text-xs font-bold text-[#64748B] block">متوسط هامش الربح</span>
          <span className="text-2xl font-black text-[#582F8E] mt-1 block">{overallMarginPercent}%</span>
          <span className="text-[11px] text-purple-700 font-semibold block mt-1">عائد التشغيل المباشر</span>
        </div>
      </div>

      {/* View Switcher Tabs */}
      <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2">
        <button
          onClick={() => setActiveTab('expenses_ledger')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'expenses_ledger'
              ? 'bg-[#582F8E] text-white shadow-xs'
              : 'bg-white text-[#64748B] hover:bg-[#F1F5F9] border border-[#E2E8F0]'
          }`}
        >
          <Receipt className="w-4 h-4" />
          <span>سجل المصروفات المباشرة والوقود</span>
        </button>

        <button
          onClick={() => setActiveTab('unit_profitability')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'unit_profitability'
              ? 'bg-[#582F8E] text-white shadow-xs'
              : 'bg-white text-[#64748B] hover:bg-[#F1F5F9] border border-[#E2E8F0]'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>تحليل ربحية السيارات والأسطول (Unit Economics)</span>
        </button>
      </div>

      {activeTab === 'expenses_ledger' ? (
        <div className="space-y-4">
          {/* Filters */}
          <div className="bg-white p-4 rounded-2xl border border-[#E2E8F0] shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="relative flex-1 w-full md:max-w-xs">
              <Search className="w-4 h-4 text-[#64748B] absolute start-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="بحث في البيان أو رقم البون أو الملاحظات..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs ps-9 pe-3 py-2 border border-[#CBD5E1] rounded-xl text-[#1E293B] bg-white focus:outline-none focus:ring-2 focus:ring-[#582F8E]/20"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="text-xs p-2 border border-[#CBD5E1] rounded-xl text-[#1E293B] bg-white font-medium w-full md:w-auto"
            >
              <option value="all">كل بنود المصروفات</option>
              <option value="fuel">وقود وبنزين</option>
              <option value="toll_gates">كارتة وبوابات</option>
              <option value="parking_valet">جراجات وفاليه</option>
              <option value="car_wash">غسيل ونظافة</option>
              <option value="decor_procurement">شراء ورود وزينة</option>
              <option value="driver_per_diem">بدلات سائقين</option>
              <option value="other_operational">نثريات تشغيل</option>
            </select>
          </div>

          {/* Expenses Table */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
            {filteredExpenses.length === 0 ? (
              <div className="p-12 text-center text-[#64748B]">
                <Receipt className="w-12 h-12 text-[#94A3B8] mx-auto mb-3" />
                <h3 className="text-sm font-bold text-[#1E293B]">لا توجد مصروفات مسجلة</h3>
                <p className="text-xs text-[#64748B] mt-1">سجل مصروفات الوقود والكارتات لقياس التكاليف التشغيلية الفعلية.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-start text-xs">
                  <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B] font-bold">
                    <tr>
                      <th className="p-3.5 text-start">السيارة والتصنيف</th>
                      <th className="p-3.5 text-start">تفاصيل المصروف</th>
                      <th className="p-3.5 text-start">التاريخ وبون الصرف</th>
                      <th className="p-3.5 text-start">بيانات الوقود والعداد</th>
                      <th className="p-3.5 text-start">طريقة السداد</th>
                      <th className="p-3.5 text-start">المبلغ المدفوع</th>
                      <th className="p-3.5 text-end">الإجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] text-[#1E293B]">
                    {filteredExpenses.map((exp) => {
                      const veh = vehicles.find((v) => v.id === exp.vehicleId);

                      return (
                        <tr key={exp.id} className="hover:bg-[#F8FAFC]/80 transition-colors">
                          <td className="p-3.5">
                            <span className="font-bold text-[#1E293B] block">
                              {veh ? `${veh.make} ${veh.model}` : 'سيارة أسطول'}
                            </span>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="font-mono text-[#582F8E] font-bold text-[11px] bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200">
                                {veh?.plateNumber}
                              </span>
                              {getCategoryBadge(exp.category)}
                            </div>
                          </td>

                          <td className="p-3.5">
                            <span className="font-medium text-[#1E293B] block">{exp.notes || 'مصروف تشغيل سيارة زفاف'}</span>
                            {exp.tripId && (
                              <span className="text-[11px] text-[#64748B] font-mono block mt-0.5">
                                رحلة رقم: {exp.tripId}
                              </span>
                            )}
                          </td>

                          <td className="p-3.5">
                            <span className="font-semibold block">{exp.expenseDate}</span>
                            {exp.receiptReference && (
                              <span className="text-[11px] text-[#64748B] font-mono block mt-0.5">
                                بون: {exp.receiptReference}
                              </span>
                            )}
                          </td>

                          <td className="p-3.5">
                            {exp.fuelLiters ? (
                              <div>
                                <span className="font-bold text-[#1E293B] block">{exp.fuelLiters} لتر</span>
                                <span className="text-[11px] text-[#64748B] block">({exp.fuelPricePerLiter} ج.م / لتر)</span>
                              </div>
                            ) : (
                              <span className="text-[#94A3B8]">--</span>
                            )}
                            {exp.odometerKm && (
                              <span className="text-[11px] text-purple-700 font-mono block mt-0.5 font-semibold">
                                عداد: {exp.odometerKm} كم
                              </span>
                            )}
                          </td>

                          <td className="p-3.5">
                            <span className="text-xs font-semibold text-[#1E293B]">
                              {exp.paymentMethod === 'cash_petty'
                                ? 'عهدة نقدية كاش'
                                : exp.paymentMethod === 'company_card'
                                ? 'فيزا الشركة'
                                : 'مستحق للسائق'}
                            </span>
                          </td>

                          <td className="p-3.5">
                            <span className="font-black text-rose-600 text-sm">
                              -{exp.amount.toLocaleString()} {currency}
                            </span>
                          </td>

                          <td className="p-3.5 text-end">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleOpenEdit(exp)}
                                title="تعديل المصروف"
                                className="p-1.5 rounded-lg bg-slate-100 text-[#1E293B] hover:bg-slate-200 transition-colors cursor-pointer"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDelete(exp.id)}
                                title="حذف المصروف"
                                className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Unit Economics & Profitability View */
        <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
          <div className="p-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[#1E293B]">جدول تحليل أرباح كل سيارة (Vehicle P&L Ledger)</h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                حساب صافي الربح الفعلي = إيرادات العقود - (تكاليف الوقود + الصيانة + مكافآت السائقين + النثريات).
              </p>
            </div>
            <span className="text-xs font-bold text-[#582F8E] bg-purple-50 px-3 py-1 rounded-full border border-purple-200">
              {profitability.length} سيارة مسجلة
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B] font-bold">
                <tr>
                  <th className="p-3.5 text-start">السيارة واللوحة</th>
                  <th className="p-3.5 text-start">الرحلات والكيلومترات</th>
                  <th className="p-3.5 text-start">إجمالي الإيرادات</th>
                  <th className="p-3.5 text-start">تكاليف الوقود</th>
                  <th className="p-3.5 text-start">تكاليف الصيانة</th>
                  <th className="p-3.5 text-start">مكافآت السائقين</th>
                  <th className="p-3.5 text-start">إجمالي التكاليف</th>
                  <th className="p-3.5 text-start">صافي الربح الفعلي</th>
                  <th className="p-3.5 text-start">هامش الربح</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[#1E293B]">
                {profitability.map((p) => (
                  <tr key={p.vehicleId} className="hover:bg-[#F8FAFC]/80 transition-colors">
                    <td className="p-3.5">
                      <span className="font-bold text-[#1E293B] block">{p.vehicleName}</span>
                      <span className="font-mono text-[#582F8E] font-bold text-[11px] block mt-0.5">
                        {p.plateNumber}
                      </span>
                    </td>

                    <td className="p-3.5">
                      <span className="font-semibold block">{p.completedTripsCount} رحلة مكتملة</span>
                      <span className="text-[11px] text-[#64748B] font-mono block mt-0.5">
                        {p.totalKmLogged.toLocaleString()} كم مسافة مقطوعة
                      </span>
                    </td>

                    <td className="p-3.5">
                      <span className="font-bold text-emerald-700 text-sm">
                        +{p.totalRevenue.toLocaleString()} {currency}
                      </span>
                    </td>

                    <td className="p-3.5">
                      <span className="font-semibold text-rose-600">
                        -{p.directFuelCosts.toLocaleString()} {currency}
                      </span>
                    </td>

                    <td className="p-3.5">
                      <span className="font-semibold text-rose-600">
                        -{p.directMaintenanceCosts.toLocaleString()} {currency}
                      </span>
                    </td>

                    <td className="p-3.5">
                      <span className="font-semibold text-rose-600">
                        -{p.directDriverCompensation.toLocaleString()} {currency}
                      </span>
                    </td>

                    <td className="p-3.5">
                      <span className="font-bold text-rose-700">
                        -{p.totalOperatingCosts.toLocaleString()} {currency}
                      </span>
                    </td>

                    <td className="p-3.5">
                      <span
                        className={`text-sm font-black ${
                          p.netOperationalProfit >= 0 ? 'text-[#582F8E]' : 'text-red-600'
                        }`}
                      >
                        {p.netOperationalProfit.toLocaleString()} {currency}
                      </span>
                    </td>

                    <td className="p-3.5">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          p.profitMarginPercent >= 50
                            ? 'bg-emerald-100 text-emerald-800'
                            : p.profitMarginPercent >= 20
                            ? 'bg-purple-100 text-[#582F8E]'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {p.profitMarginPercent}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <CarExpenseModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        expenseToEdit={editingExpense}
        onSaved={reloadData}
      />
    </div>
  );
};
