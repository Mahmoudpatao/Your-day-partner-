import React, { useState, useMemo } from 'react';
import {
  Scissors,
  Plus,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  User,
  Printer,
  Search,
  Filter,
  Trash2,
  Edit,
  Shirt,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { AlterationWorkOrderModal } from '../components/AlterationWorkOrderModal';
import { dressV2Storage } from '../services/dressV2Storage';
import { dressStorage } from '../services/dressStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { DressAlterationWorkOrder } from '../types/v2';

export const DressAlterationsV2View: React.FC = () => {
  const { currentBusiness, currentProvider, currency, hasPermission } = useAuth();
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<DressAlterationWorkOrder | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const customers = storage.getCustomers(currentProvider?.id);
  const dresses = dressStorage.getDresses(currentBusiness?.id);
  const employees = storage.getEmployees(currentProvider?.id);

  const workOrders = useMemo(() => {
    return dressV2Storage.getAlterationWorkOrders(currentBusiness?.id);
  }, [currentBusiness?.id, refreshKey]);

  const filteredOrders = useMemo(() => {
    return workOrders.filter((w) => {
      if (priorityFilter !== 'all' && w.priority !== priorityFilter) return false;
      if (statusFilter !== 'all' && w.status !== statusFilter) return false;

      const cust = customers.find((c) => c.id === w.customerId);
      const dress = dresses.find((d) => d.id === w.dressId);
      const matchSearch =
        w.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (cust?.name && cust.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (dress?.name && dress.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (dress?.code && dress.code.toLowerCase().includes(searchQuery.toLowerCase()));

      return Boolean(matchSearch);
    });
  }, [workOrders, priorityFilter, statusFilter, searchQuery, customers, dresses]);

  const handleStatusChange = (order: DressAlterationWorkOrder, newStatus: DressAlterationWorkOrder['status']) => {
    dressV2Storage.saveWorkOrder({
      ...order,
      status: newStatus,
    });
    setRefreshKey((k) => k + 1);
  };

  const handleDelete = (orderId: string) => {
    if (window.confirm('هل أنت متأكد من حذف أمر التشغيل هذا؟')) {
      dressV2Storage.deleteWorkOrder(orderId);
      setRefreshKey((k) => k + 1);
    }
  };

  return (
    <div className="space-y-6 text-[#1E293B] font-['Cairo']">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#1E293B] tracking-tight">
            أوامر تشغيل الخياطة وتعديل الفساتين (Alteration Work Orders)
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            إدارة مهام الترزي والورشة، ضبط المقاسات، إضافة البطانات، زم الذيول، ومتابعة الجاهزية للبروفة
          </p>
        </div>

        {hasPermission('dress.manage_alterations') && (
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => {
              setEditingOrder(null);
              setIsModalOpen(true);
            }}
          >
            إصدار أمر تشغيل خياطة جديد
          </Button>
        )}
      </div>

      {/* KPI Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs">
          <span className="text-xs font-bold text-[#64748B]">إجمالي الأوامر</span>
          <div className="text-2xl font-black text-[#1E293B] mt-1">{workOrders.length}</div>
        </div>
        <div className="p-4 bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs">
          <span className="text-xs font-bold text-amber-600">قيد التنفيذ بالورشة</span>
          <div className="text-2xl font-black text-amber-600 mt-1">
            {workOrders.filter((w) => w.status === 'in_progress' || w.status === 'assigned').length}
          </div>
        </div>
        <div className="p-4 bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs">
          <span className="text-xs font-bold text-purple-600">جاهز للبروفة</span>
          <div className="text-2xl font-black text-purple-600 mt-1">
            {workOrders.filter((w) => w.status === 'ready_for_fitting').length}
          </div>
        </div>
        <div className="p-4 bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs">
          <span className="text-xs font-bold text-rose-600">أوامر عاجلة وحرجة</span>
          <div className="text-2xl font-black text-rose-600 mt-1">
            {workOrders.filter((w) => w.priority === 'urgent' || w.priority === 'critical').length}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 bg-white rounded-2xl border border-[#E2E8F0] shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute right-3 top-3 text-[#94A3B8]" />
          <input
            type="text"
            placeholder="بحث برقم الأمر، العروس، أو كود الفستان..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-3 pr-9 py-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#582F8E]"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="text-xs p-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl font-bold text-[#1E293B]"
          >
            <option value="all">كافة الأولويات</option>
            <option value="normal">عادي</option>
            <option value="urgent">عاجل</option>
            <option value="critical">حرج جداً</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs p-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl font-bold text-[#1E293B]"
          >
            <option value="all">كافة الحالات</option>
            <option value="assigned">تم التكليف</option>
            <option value="in_progress">قيد التنفيذ</option>
            <option value="ready_for_fitting">جاهز للبروفة</option>
            <option value="completed">مكتمل</option>
          </select>
        </div>
      </div>

      {/* Work Orders List */}
      <div className="space-y-4">
        {filteredOrders.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-2xl border border-[#E2E8F0] text-xs text-[#94A3B8]">
            لا توجد أوامر خياطة مطابقة للبحث أو الفلتر
          </div>
        ) : (
          filteredOrders.map((order) => {
            const cust = customers.find((c) => c.id === order.customerId);
            const dress = dresses.find((d) => d.id === order.dressId);
            return (
              <div
                key={order.id}
                className="p-5 bg-white rounded-2xl border border-[#E2E8F0] shadow-xs space-y-4 transition-all hover:border-purple-200"
              >
                {/* Header row */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-3 border-b border-[#F1F5F9]">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-black px-2.5 py-1 bg-purple-50 text-[#582F8E] border border-purple-200 rounded-lg">
                      {order.orderNumber}
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-[#1E293B]">
                        العروس: {cust?.name || 'عميلة غير مسجلة'} | الفستان: {dress?.name || 'فستان زفاف'} (
                        {dress?.code})
                      </h3>
                      <div className="text-[11px] text-[#64748B] flex items-center gap-2 mt-0.5">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-[#582F8E]" />
                          تاريخ الجاهزية للبروفة: {order.dueDate}
                        </span>
                        <span>•</span>
                        <span>
                          التكلفة التقديرية: {order.totalEstimatedCost} {currency}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                        order.priority === 'critical'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : order.priority === 'urgent'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      الأولوية: {order.priority === 'critical' ? 'حرجة' : order.priority === 'urgent' ? 'عاجلة' : 'عادية'}
                    </span>

                    <select
                      value={order.status}
                      onChange={(e) => handleStatusChange(order, e.target.value as DressAlterationWorkOrder['status'])}
                      className="text-xs p-1.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg font-bold text-[#582F8E] cursor-pointer"
                    >
                      <option value="assigned">تم التكليف (Assigned)</option>
                      <option value="in_progress">قيد التنفيذ (In Progress)</option>
                      <option value="ready_for_fitting">جاهز للبروفة (Ready)</option>
                      <option value="approved">تمت الموافقة (Approved)</option>
                      <option value="completed">مكتمل (Completed)</option>
                      <option value="cancelled">ملغي (Cancelled)</option>
                    </select>

                    <button
                      onClick={() => {
                        setEditingOrder(order);
                        setIsModalOpen(true);
                      }}
                      className="p-1.5 text-[#64748B] hover:text-[#582F8E] hover:bg-purple-50 rounded-lg transition-colors cursor-pointer"
                      title="تعديل أمر التشغيل"
                    >
                      <Edit className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => handleDelete(order.id)}
                      className="p-1.5 text-[#64748B] hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      title="حذف أمر التشغيل"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Tasks List */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {order.tasks.map((task) => {
                    const tailor = employees.find((e) => e.id === task.assignedTailorId);
                    return (
                      <div
                        key={task.id}
                        className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#1E293B] flex items-center gap-1.5">
                            <Scissors className="w-3.5 h-3.5 text-[#582F8E]" />
                            {task.description}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                              task.status === 'completed'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {task.status === 'completed' ? 'تم' : 'قيد العمل'}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#64748B]">
                          الترزي: {tailor?.name || 'فريق الأتيليه'} | التكلفة: {task.estimatedCost} {currency}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {order.tailorNotes && (
                  <div className="p-3 bg-purple-50/50 rounded-xl text-xs text-[#582F8E] border border-purple-100">
                    <span className="font-bold">ملاحظات الورشة: </span>
                    {order.tailorNotes}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      <AlterationWorkOrderModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        order={editingOrder}
        onSaved={() => setRefreshKey((k) => k + 1)}
      />
    </div>
  );
};
