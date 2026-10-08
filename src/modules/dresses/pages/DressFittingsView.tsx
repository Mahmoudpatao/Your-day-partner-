import React, { useState, useMemo } from 'react';
import {
  Clock,
  Plus,
  Calendar,
  CheckCircle,
  AlertTriangle,
  User,
  Sparkles,
  Scissors,
  Filter,
  Edit,
  Trash2,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Input, Select } from '../../../components/common/FormInputs';
import { FittingModal } from '../components/FittingModal';
import { DressFitting, FittingStatus } from '../types';
import { dressStorage } from '../services/dressStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';

export const DressFittingsView: React.FC = () => {
  const { currentBusiness, currentProvider, hasPermission } = useAuth();

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingFitting, setEditingFitting] = useState<DressFitting | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const branches = storage.getBranches(currentBusiness?.id);
  const customers = storage.getCustomers(currentProvider?.id);
  const employees = storage.getEmployees(currentProvider?.id);
  const dresses = dressStorage.getDresses(currentBusiness?.id);

  const fittings = useMemo(() => {
    return dressStorage.getFittings(currentBusiness?.id, branchFilter);
  }, [currentBusiness?.id, branchFilter, refreshKey]);

  const filteredFittings = useMemo(() => {
    return fittings.filter((f) => {
      if (statusFilter !== 'all' && f.status !== statusFilter) return false;

      const cust = customers.find((c) => c.id === f.customerId);
      const dress = dresses.find((d) => d.id === f.dressId);

      const matchesSearch =
        (cust?.name && cust.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (cust?.phone && cust.phone.includes(searchQuery)) ||
        (dress?.name && dress.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (dress?.code && dress.code.toLowerCase().includes(searchQuery.toLowerCase()));

      return Boolean(matchesSearch);
    });
  }, [fittings, statusFilter, searchQuery, customers, dresses]);

  const handleStatusChange = (fitting: DressFitting, newStatus: FittingStatus) => {
    dressStorage.saveFitting({
      ...fitting,
      status: newStatus,
    });
    setRefreshKey((k) => k + 1);
  };

  const handleDelete = (fitting: DressFitting) => {
    if (window.confirm('هل أنت متأكد من حذف هذا الموعد؟')) {
      dressStorage.deleteFitting(fitting.id);
      setRefreshKey((k) => k + 1);
    }
  };

  return (
    <div className="space-y-6 text-[#1E293B]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#1E293B] tracking-tight">
            جدول بروفات فساتين الزفاف (Fittings Schedule)
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            إدارة مواعيد قياس وتجربة الفساتين للعرائس، تدوين التعديلات، وتعيين طاقم العمل
          </p>
        </div>

        {hasPermission('dress.manage_fittings') && (
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setIsAddModalOpen(true)}
          >
            حجز موعد بروفة جديد
          </Button>
        )}
      </div>

      {/* Filter Row */}
      <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Input
          placeholder="البحث باسم العروس، الهاتف، أو كود الفستان..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <Select
          label=""
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          options={[
            { value: 'all', label: 'كافة الحالات' },
            { value: 'scheduled', label: 'مجدول (Scheduled)' },
            { value: 'completed', label: 'مكتمل بنجاح (Completed)' },
            { value: 'requires_alteration', label: 'يحتاج تعديل خياطة' },
            { value: 'rescheduled', label: 'معاد جدولته' },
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

      {/* Fittings List */}
      {filteredFittings.length === 0 ? (
        <div className="bg-white rounded-[16px] border border-[#E2E8F0] p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-purple-50 text-[#582F8E] flex items-center justify-center mx-auto">
            <Clock className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-base text-[#1E293B]">لا توجد مواعيد بروفات مسجلة</h3>
          <p className="text-xs text-[#64748B]">قم بإنشاء موعد جديد لتجربة الفستان مع العروس</p>
          {hasPermission('dress.manage_fittings') && (
            <Button
              variant="outline"
              icon={<Plus className="w-4 h-4 text-[#582F8E]" />}
              onClick={() => setIsAddModalOpen(true)}
            >
              حجز بروفة الآن
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredFittings.map((fit) => {
            const cust = customers.find((c) => c.id === fit.customerId);
            const dress = dresses.find((d) => d.id === fit.dressId);
            const branch = branches.find((b) => b.id === fit.branchId);
            const employee = employees.find((e) => e.id === fit.assignedEmployeeId);

            return (
              <div
                key={fit.id}
                className="bg-white rounded-[14px] border border-[#E2E8F0] p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 hover:shadow-xs transition-shadow"
              >
                {/* Date & Time Badge */}
                <div className="flex items-center gap-3 shrink-0">
                  <div className="w-14 h-14 rounded-[12px] bg-purple-50 border border-purple-100 flex flex-col items-center justify-center text-[#582F8E]">
                    <span className="text-[10px] font-bold uppercase">
                      {new Date(fit.fittingDate).toLocaleDateString('ar-EG', { weekday: 'short' })}
                    </span>
                    <span className="text-base font-extrabold leading-none">
                      {fit.fittingDate.split('-')[2]}
                    </span>
                    <span className="text-[9px] font-semibold">{fit.fittingTime || '16:00'}</span>
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-sm text-[#1E293B]">
                        {cust?.name || 'العروس'}
                      </h4>
                      <span className="text-[11px] text-[#64748B] font-mono">
                        ({cust?.phone})
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-[#582F8E] block mt-0.5">
                      {dress ? `${dress.name} [${dress.code}]` : 'فستان غير محدد'}
                    </span>
                    <span className="text-[11px] text-[#64748B]">
                      {branch?.name.replace('فرع ', '')} · المسؤولة: {employee?.name || 'طاقم الأتيليه'}
                    </span>
                  </div>
                </div>

                {/* Measurements & Notes */}
                <div className="flex-1 px-2 space-y-1">
                  {fit.fittingNotes && (
                    <p className="text-xs text-[#475569] bg-[#F8FAFC] p-2 rounded-[8px] border border-[#E2E8F0]">
                      {fit.fittingNotes}
                    </p>
                  )}
                  {fit.measurements && (fit.measurements.bust || fit.measurements.waist) && (
                    <div className="flex flex-wrap gap-2 text-[10px] text-[#64748B]">
                      {fit.measurements.bust && <span>صدر: <b>{fit.measurements.bust}</b></span>}
                      {fit.measurements.waist && <span>خصر: <b>{fit.measurements.waist}</b></span>}
                      {fit.measurements.hips && <span>أرداف: <b>{fit.measurements.hips}</b></span>}
                      {fit.measurements.length && <span>طول: <b>{fit.measurements.length}</b></span>}
                    </div>
                  )}
                </div>

                {/* Status & Actions */}
                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={fit.status}
                    onChange={(e) => handleStatusChange(fit, e.target.value as FittingStatus)}
                    className="bg-[#F8FAFC] border border-[#CBD5E1] rounded-[8px] px-2 py-1.5 text-xs font-bold text-[#1E293B] focus:outline-none focus:ring-1 focus:ring-[#582F8E]"
                  >
                    <option value="scheduled">مجدول</option>
                    <option value="completed">مكتمل</option>
                    <option value="requires_alteration">يحتاج تعديل</option>
                    <option value="rescheduled">معاد جدولته</option>
                    <option value="cancelled">ملغي</option>
                  </select>

                  {hasPermission('dress.manage_fittings') && (
                    <Button
                      size="sm"
                      variant="outline"
                      icon={<Edit className="w-3.5 h-3.5 text-[#582F8E]" />}
                      onClick={() => setEditingFitting(fit)}
                    />
                  )}
                  {hasPermission('dress.delete') && (
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Trash2 className="w-3.5 h-3.5 text-rose-500" />}
                      onClick={() => handleDelete(fit)}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {(isAddModalOpen || editingFitting) && (
        <FittingModal
          isOpen={isAddModalOpen || !!editingFitting}
          onClose={() => {
            setIsAddModalOpen(false);
            setEditingFitting(null);
          }}
          fittingToEdit={editingFitting}
          onSaved={() => setRefreshKey((k) => k + 1)}
        />
      )}
    </div>
  );
};
