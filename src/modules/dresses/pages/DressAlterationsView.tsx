import React, { useState, useMemo } from 'react';
import {
  Scissors,
  Plus,
  Clock,
  CheckCircle,
  AlertTriangle,
  User,
  Filter,
  Edit,
  Trash2,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Input, Select } from '../../../components/common/FormInputs';
import { AlterationModal } from '../components/AlterationModal';
import { DressAlteration, AlterationStatus } from '../types';
import { dressStorage } from '../services/dressStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';

export const DressAlterationsView: React.FC = () => {
  const { currentBusiness, currentProvider, currency, hasPermission } = useAuth();

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingAlteration, setEditingAlteration] = useState<DressAlteration | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const branches = storage.getBranches(currentBusiness?.id);
  const customers = storage.getCustomers(currentProvider?.id);
  const employees = storage.getEmployees(currentProvider?.id);
  const dresses = dressStorage.getDresses(currentBusiness?.id);

  const alterations = useMemo(() => {
    return dressStorage.getAlterations(currentBusiness?.id, branchFilter);
  }, [currentBusiness?.id, branchFilter, refreshKey]);

  const filteredAlterations = useMemo(() => {
    return alterations.filter((a) => {
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;

      const cust = customers.find((c) => c.id === a.customerId);
      const dress = dresses.find((d) => d.id === a.dressId);

      const matchesSearch =
        (cust?.name && cust.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (dress?.name && dress.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (dress?.code && dress.code.toLowerCase().includes(searchQuery.toLowerCase())) ||
        a.description.toLowerCase().includes(searchQuery.toLowerCase());

      return Boolean(matchesSearch);
    });
  }, [alterations, statusFilter, searchQuery, customers, dresses]);

  const handleStatusChange = (alt: DressAlteration, newStatus: AlterationStatus) => {
    dressStorage.saveAlteration({
      ...alt,
      status: newStatus,
      completedDate: newStatus === 'completed' ? new Date().toISOString().split('T')[0] : alt.completedDate,
    });
    setRefreshKey((k) => k + 1);
  };

  const handleDelete = (alt: DressAlteration) => {
    if (window.confirm('هل أنت متأكد من حذف أمر التعديل هذا؟')) {
      dressStorage.deleteAlteration(alt.id);
      setRefreshKey((k) => k + 1);
    }
  };

  return (
    <div className="space-y-6 text-[#1E293B]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#1E293B] tracking-tight">
            إدارة تعديلات وخياطة الفساتين (Dress Alterations)
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            متابعة أوامر التعديل، الخياطة والتطريز، ومواعيد التسليم للعرائس
          </p>
        </div>

        {hasPermission('dress.manage_alterations') && (
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setIsAddModalOpen(true)}
          >
            إضافة أمر تعديل جديد
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Input
          placeholder="بحث بالفستان، العروس، أو تفاصيل التعديل..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <Select
          label=""
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          options={[
            { value: 'all', label: 'كافة حالات التعديل' },
            { value: 'pending', label: 'قيد الانتظار (Pending)' },
            { value: 'in_progress', label: 'جاري العمل بالورشة' },
            { value: 'completed', label: 'مكتمل وجاهز للتسليم' },
            { value: 'cancelled', label: 'ملغي' },
          ]}
        />
        <Select
          label=""
          value={branchFilter}
          onChange={(e) => setBranchFilter(e.target.value)}
          options={[
            { value: 'all', label: 'كافة الفروع' },
            ...branches.map((b) => ({ value: b.id, label: b.name })),
          ]}
        />
      </div>

      {/* Alterations Cards */}
      {filteredAlterations.length === 0 ? (
        <div className="bg-white rounded-[16px] border border-[#E2E8F0] p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-purple-50 text-[#582F8E] flex items-center justify-center mx-auto">
            <Scissors className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-base text-[#1E293B]">لا توجد طلبات تعديل جارية</h3>
          <p className="text-xs text-[#64748B]">جميع الفساتين بحالة ممتازة ومطابقة للمقاسات</p>
          {hasPermission('dress.manage_alterations') && (
            <Button
              variant="outline"
              icon={<Plus className="w-4 h-4 text-[#582F8E]" />}
              onClick={() => setIsAddModalOpen(true)}
            >
              تسجيل أمر تعديل
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredAlterations.map((alt) => {
            const cust = customers.find((c) => c.id === alt.customerId);
            const dress = dresses.find((d) => d.id === alt.dressId);
            const tailor = employees.find((e) => e.id === alt.assignedEmployeeId);

            const isDueSoon = new Date(alt.dueDate).getTime() - Date.now() < 3 * 24 * 60 * 60 * 1000;

            return (
              <div
                key={alt.id}
                className="bg-white rounded-[16px] border border-[#E2E8F0] p-4 flex flex-col justify-between space-y-3 hover:shadow-sm transition-shadow"
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold text-[#582F8E] block">
                      {dress ? `${dress.name} [${dress.code}]` : 'فستان'}
                    </span>
                    <h4 className="font-bold text-sm text-[#1E293B]">
                      {cust?.name || 'العروس'}
                    </h4>
                  </div>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-[6px] ${
                      alt.status === 'completed'
                        ? 'bg-emerald-50 text-emerald-700'
                        : alt.status === 'in_progress'
                        ? 'bg-blue-50 text-blue-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {alt.status === 'completed'
                      ? 'مكتمل'
                      : alt.status === 'in_progress'
                      ? 'قيد التنفيذ'
                      : 'قيد الانتظار'}
                  </span>
                </div>

                {/* Description */}
                <div className="p-2.5 bg-[#F8FAFC] rounded-[10px] border border-[#E2E8F0] space-y-1">
                  <p className="text-xs text-[#334155] font-medium leading-relaxed">
                    {alt.description}
                  </p>
                  <div className="flex flex-wrap gap-1 pt-1 text-[10px] text-[#64748B]">
                    {alt.types.map((t, idx) => (
                      <span key={idx} className="bg-white border border-[#CBD5E1] px-1.5 py-0.5 rounded">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Details Footer */}
                <div className="pt-2 border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="text-[#64748B] block text-[10px]">الترزي / الخياط المسؤول:</span>
                    <span className="font-bold text-[#1E293B]">{tailor?.name || 'طاقم الورشة'}</span>
                  </div>

                  <div>
                    <span className="text-[#64748B] block text-[10px]">موعد التسليم النهائي:</span>
                    <span
                      className={`font-bold ${
                        isDueSoon && alt.status !== 'completed' ? 'text-rose-700' : 'text-[#1E293B]'
                      }`}
                    >
                      {alt.dueDate}
                    </span>
                  </div>

                  <div>
                    <span className="text-[#64748B] block text-[10px]">التكلفة:</span>
                    <span className="font-extrabold text-[#582F8E]">
                      {alt.estimatedCost.toLocaleString()} {currency}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-between">
                  <select
                    value={alt.status}
                    onChange={(e) => handleStatusChange(alt, e.target.value as AlterationStatus)}
                    className="bg-[#F8FAFC] border border-[#CBD5E1] rounded-[8px] px-2 py-1 text-xs font-bold focus:outline-none"
                  >
                    <option value="pending">قيد الانتظار</option>
                    <option value="in_progress">قيد التنفيذ</option>
                    <option value="completed">مكتمل</option>
                    <option value="cancelled">ملغي</option>
                  </select>

                  <div className="flex items-center gap-1">
                    {hasPermission('dress.manage_alterations') && (
                      <Button
                        size="sm"
                        variant="outline"
                        icon={<Edit className="w-3.5 h-3.5 text-[#582F8E]" />}
                        onClick={() => setEditingAlteration(alt)}
                      >
                        تعديل
                      </Button>
                    )}
                    {hasPermission('dress.delete') && (
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={<Trash2 className="w-3.5 h-3.5 text-rose-500" />}
                        onClick={() => handleDelete(alt)}
                      />
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {(isAddModalOpen || editingAlteration) && (
        <AlterationModal
          isOpen={isAddModalOpen || !!editingAlteration}
          onClose={() => {
            setIsAddModalOpen(false);
            setEditingAlteration(null);
          }}
          alterationToEdit={editingAlteration}
          onSaved={() => setRefreshKey((k) => k + 1)}
        />
      )}
    </div>
  );
};
