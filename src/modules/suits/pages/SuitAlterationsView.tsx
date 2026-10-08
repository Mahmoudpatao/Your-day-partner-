import React, { useState, useMemo } from 'react';
import { Plus, Scissors, Calendar, User, CheckCircle, Clock, AlertTriangle, Briefcase } from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Select } from '../../../components/common/FormInputs';
import { AlterationModal } from '../components/AlterationModal';
import { SuitAlteration, SuitAlterationStatus } from '../types';
import { suitStorage } from '../services/suitStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';

const STATUS_CONFIG: Record<
  SuitAlterationStatus,
  { label: string; bg: string; text: string }
> = {
  requested: { label: 'مطلوب جديد', bg: 'bg-amber-50', text: 'text-amber-700' },
  in_progress: { label: 'قيد الخياطة والتعديل', bg: 'bg-blue-50', text: 'text-blue-700' },
  completed: { label: 'مكتمل وجاهز للتجربة', bg: 'bg-emerald-50', text: 'text-emerald-700' },
  cancelled: { label: 'ملغي', bg: 'bg-rose-50', text: 'text-rose-700' },
};

const ALTERATION_LABELS: Record<string, string> = {
  shortening: 'تقصير البنطلون / الجاكيت',
  waist_adjustment: 'تضييق / توسيع الخصر',
  sleeve_adjustment: 'تعديل أكمام الجاكيت',
  jacket_adjustment: 'تجسيم الجاكيت والأكتاف',
  trouser_adjustment: 'تعديل وسع البنطلون',
  vest_adjustment: 'تعديل مقاس الصدرية الفيست',
  buttons_zipper: 'أزرار وسحاب',
  other: 'تعديل خاص',
};

export const SuitAlterationsView: React.FC = () => {
  const { currentBusiness, currentProvider, hasPermission, currency } = useAuth();
  const [selectedBranch, setSelectedBranch] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingAlteration, setEditingAlteration] = useState<SuitAlteration | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const branches = storage.getBranches(currentBusiness?.id);
  const alterations = useMemo(() => {
    return suitStorage.getAlterations(currentBusiness?.id, selectedBranch);
  }, [currentBusiness?.id, selectedBranch, refreshKey]);

  const suits = suitStorage.getSuits(currentBusiness?.id);
  const customers = storage.getCustomers(currentProvider?.id);
  const employees = storage.getEmployees(currentProvider?.id);

  const filteredAlterations = useMemo(() => {
    return alterations.filter((a) => {
      if (selectedStatus !== 'all' && a.status !== selectedStatus) return false;
      return true;
    });
  }, [alterations, selectedStatus]);

  const handleUpdateStatus = (alt: SuitAlteration, newStatus: SuitAlterationStatus) => {
    if (!hasPermission('suit.manage_alterations')) {
      return;
    }
    suitStorage.saveAlteration({
      ...alt,
      status: newStatus,
      completedDate: newStatus === 'completed' ? new Date().toISOString().split('T')[0] : alt.completedDate,
    });
    setRefreshKey((k) => k + 1);
  };

  return (
    <div className="space-y-6 text-[#1E293B]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#1E293B] tracking-tight">
            أوامر الخياطة والتعديل للبدلات (Suit Alterations & Tailoring)
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            متابعة أوامر تقصير البنطلون، تجسيم الجاكيت، تعديل الأكمام، والتسليم مع الترزية
          </p>
        </div>

        {hasPermission('suit.manage_alterations') && (
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setIsAddModalOpen(true)}
          >
            إضافة أمر خياطة جديد
          </Button>
        )}
      </div>

      {/* Filter Bar */}
      <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        <Select
          label="الفرع"
          value={selectedBranch}
          onChange={(e) => setSelectedBranch(e.target.value)}
          options={[
            { value: 'all', label: 'كافة الفروع' },
            ...branches.map((b) => ({ value: b.id, label: b.name })),
          ]}
        />

        <Select
          label="حالة التعديل"
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          options={[
            { value: 'all', label: 'كافة الحالات' },
            { value: 'requested', label: 'مطلوب جديد' },
            { value: 'in_progress', label: 'قيد الخياطة' },
            { value: 'completed', label: 'مكتمل وجاهز' },
            { value: 'cancelled', label: 'ملغي' },
          ]}
        />
      </div>

      {/* Alterations Grid / List */}
      <div className="space-y-3">
        {filteredAlterations.length > 0 ? (
          filteredAlterations.map((alt) => {
            const customer = customers.find((c) => c.id === alt.customerId);
            const suit = suits.find((s) => s.id === alt.suitId);
            const employee = employees.find((e) => e.id === alt.assignedEmployeeId);
            const statusInfo = STATUS_CONFIG[alt.status] || STATUS_CONFIG.requested;

            return (
              <div
                key={alt.id}
                className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] hover:shadow-xs transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-[12px] bg-purple-50 text-[#582F8E] flex items-center justify-center shrink-0 border border-purple-100">
                    <Scissors className="w-5 h-5" />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-extrabold text-sm text-[#1E293B]">
                        {suit ? `${suit.name} [${suit.code}]` : 'بدلة زفاف'}
                      </span>
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${statusInfo.bg} ${statusInfo.text}`}>
                        {statusInfo.label}
                      </span>
                      <span className="text-[11px] text-[#582F8E] font-bold bg-purple-50 px-2 py-0.5 rounded">
                        العريس: {customer?.name || 'عميل'}
                      </span>
                    </div>

                    <p className="text-xs text-[#1E293B] font-medium leading-relaxed">
                      {alt.description}
                    </p>

                    <div className="flex items-center gap-2 flex-wrap pt-1">
                      {alt.types.map((t) => (
                        <span
                          key={t}
                          className="text-[10px] bg-slate-100 border border-[#E2E8F0] px-2 py-0.5 rounded font-medium text-[#64748B]"
                        >
                          {ALTERATION_LABELS[t] || t}
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center gap-4 text-xs text-[#64748B] pt-1 flex-wrap">
                      <span className="flex items-center gap-1 font-semibold text-rose-600">
                        <Clock className="w-3.5 h-3.5" />
                        موعد التسليم: {alt.dueDate}
                      </span>
                      {employee && (
                        <span className="flex items-center gap-1">
                          <User className="w-3.5 h-3.5" />
                          الترزي: {employee.name}
                        </span>
                      )}
                      <span>
                        التكلفة: <strong className="text-[#1E293B]">{alt.estimatedCost} {currency}</strong>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Status Action Buttons */}
                <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                  {alt.status === 'requested' && hasPermission('suit.manage_alterations') && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleUpdateStatus(alt, 'in_progress')}
                    >
                      بدء الخياطة
                    </Button>
                  )}

                  {alt.status === 'in_progress' && hasPermission('suit.manage_alterations') && (
                    <Button
                      size="sm"
                      variant="primary"
                      icon={<CheckCircle className="w-3.5 h-3.5" />}
                      onClick={() => handleUpdateStatus(alt, 'completed')}
                    >
                      إتمام التعديل
                    </Button>
                  )}

                  {hasPermission('suit.manage_alterations') && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setEditingAlteration(alt)}
                    >
                      تعديل
                    </Button>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <div className="p-10 text-center bg-white rounded-[16px] border border-[#E2E8F0] space-y-2">
            <Scissors className="w-10 h-10 text-purple-300 mx-auto" />
            <h4 className="font-bold text-[#1E293B]">لا توجد أوامر خياطة مسجلة</h4>
            <p className="text-xs text-[#64748B]">
              استخدم زر "إضافة أمر خياطة جديد" لإسناد مهام التعديل للترزي.
            </p>
          </div>
        )}
      </div>

      <AlterationModal
        isOpen={isAddModalOpen || !!editingAlteration}
        alterationToEdit={editingAlteration}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingAlteration(null);
        }}
        onSaved={() => setRefreshKey((k) => k + 1)}
      />
    </div>
  );
};
