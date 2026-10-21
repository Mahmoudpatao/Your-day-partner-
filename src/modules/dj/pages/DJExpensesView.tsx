import React, { useState, useMemo } from 'react';
import {
  Receipt,
  Plus,
  Calendar,
  DollarSign,
  TrendingDown,
  Trash2,
  Filter,
  Truck,
  Fuel,
  Users,
  Wrench,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { djV2Storage } from '../services/djV2Storage';
import { DJExpenseLog, DJExpenseCategory } from '../types/v2';
import { useAuth } from '../../../context/AuthContext';
import { DJExpenseModal } from '../components/DJExpenseModal';

export const DJExpensesView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency } = useAuth();
  const businessId = currentBusiness?.id;
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [expenseToEdit, setExpenseToEdit] = useState<DJExpenseLog | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const reload = () => setRefreshKey((k) => k + 1);

  const allExpenses = useMemo(() => {
    if (!businessId) return [];
    return djV2Storage.getExpenses(businessId, branchId);
  }, [businessId, branchId, refreshKey]);

  const filteredExpenses = useMemo(() => {
    return allExpenses.filter((e) => {
      if (selectedCategory !== 'all' && e.category !== selectedCategory) return false;
      return true;
    });
  }, [allExpenses, selectedCategory]);

  const totalAmount = useMemo(() => {
    return filteredExpenses.reduce((sum, e) => sum + e.amount, 0);
  }, [filteredExpenses]);

  const getCategoryLabel = (cat: DJExpenseCategory) => {
    switch (cat) {
      case 'transportation':
        return 'سيارات النقل والشحن';
      case 'fuel':
        return 'وقود وبنزين المولدات';
      case 'crew_compensation':
        return 'أجور وبدلات طاقم العمل';
      case 'equipment_maintenance':
        return 'صيانة الأجهزة وقطع الغيار';
      case 'equipment_procurement':
        return 'شراء وتجديد معدات';
      case 'consumables':
        return 'سوائل دخان وبطاريات';
      case 'parking':
        return 'رسوم انتظار وكارتات طرق';
      case 'venue_fee':
        return 'رسوم دخول كهرباء بالقاعة';
      case 'repairs':
        return 'إصلاحات طارئة بالموقع';
      case 'other_operational':
        return 'مصروفات تشغيلية أخرى';
      default:
        return cat;
    }
  };

  const handleDelete = (id: string) => {
    if (confirm('هل أنت متأكد من حذف هذا السجل المصروفي؟')) {
      try {
        djV2Storage.deleteExpense(id);
        reload();
      } catch (err: any) {
        alert(err.message || 'حدث خطأ أثناء الحذف');
      }
    }
  };

  return (
    <div className="space-y-6 text-slate-800 font-sans" dir="rtl">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <Receipt className="w-7 h-7 text-purple-700" />
            <span>المصروفات التشغيلية لحفلات الدي جي V2 (OPEX Logs)</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            تسجيل تكاليف النقل، الوقود، بدلات الطاقم، والصيانة الدورية لحساب صافي الربح الحقيقي لكل حفل
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-red-50 px-4 py-2 rounded-xl border border-red-200 text-left">
            <span className="block text-[11px] text-red-700 font-medium">إجمالي المصروفات التشغيلية</span>
            <span className="font-mono font-bold text-red-950 text-base">
              {totalAmount.toLocaleString()} {currency || 'ج.م'}
            </span>
          </div>

          <Button
            onClick={() => {
              setExpenseToEdit(null);
              setIsModalOpen(true);
            }}
            className="bg-purple-800 hover:bg-purple-900 text-white font-bold flex items-center gap-2 px-5 py-2.5 rounded-xl self-start sm:self-auto"
          >
            <Plus className="w-5 h-5" />
            <span>تسجيل مصروف تشغيلي</span>
          </Button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {[
          { key: 'all', label: 'كافة البنود' },
          { key: 'transportation', label: 'نقل وشحن' },
          { key: 'fuel', label: 'وقود وبنزين' },
          { key: 'crew_compensation', label: 'أجور طاقم' },
          { key: 'equipment_maintenance', label: 'صيانة معدات' },
          { key: 'consumables', label: 'مستهلكات وبطاريات' },
          { key: 'venue_fee', label: 'رسوم قاعات' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setSelectedCategory(tab.key)}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all whitespace-nowrap ${
              selectedCategory === tab.key
                ? 'bg-purple-900 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Expenses Table */}
      {filteredExpenses.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-3">
          <Receipt className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-700">لا توجد سجلات مصروفات مسجلة في هذا البند</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            يتم تسجيل كافة المصروفات التشغيلية الحقيقية واحتسابها لحساب هامش ربحية الحفلات
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                <tr>
                  <th className="py-3.5 px-4">تاريخ الصرف</th>
                  <th className="py-3.5 px-4">بند المصروف التشغيلي</th>
                  <th className="py-3.5 px-4">طريقة الدفع</th>
                  <th className="py-3.5 px-4">رقم الإيصال / البيان</th>
                  <th className="py-3.5 px-4">المبلغ</th>
                  <th className="py-3.5 px-4 text-center">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredExpenses.map((expense) => (
                  <tr key={expense.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-medium text-slate-800">
                      {expense.expenseDate}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-purple-950">
                      {getCategoryLabel(expense.category)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {expense.paymentMethod === 'cash_petty'
                        ? 'عهدة نقدية'
                        : expense.paymentMethod === 'company_card'
                        ? 'بطاقة الشركة'
                        : 'تحويل بنكي'}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 font-mono">
                      {expense.receiptReference || '—'}
                      {expense.notes && (
                        <span className="block text-[11px] text-slate-400 font-sans truncate max-w-xs">
                          {expense.notes}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-bold font-mono text-sm text-red-600">
                      {expense.amount.toLocaleString()} {currency || 'ج.م'}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setExpenseToEdit(expense);
                            setIsModalOpen(true);
                          }}
                          className="text-xs text-purple-700 hover:text-purple-900 font-semibold"
                        >
                          تعديل
                        </button>
                        <span className="text-slate-300">|</span>
                        <button
                          type="button"
                          onClick={() => handleDelete(expense.id)}
                          className="text-xs text-red-500 hover:text-red-700"
                        >
                          حذف
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Expense Modal */}
      {isModalOpen && (
        <DJExpenseModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          expenseToEdit={expenseToEdit}
          onSaved={reload}
        />
      )}
    </div>
  );
};
