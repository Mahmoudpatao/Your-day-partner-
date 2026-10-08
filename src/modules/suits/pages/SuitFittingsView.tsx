import React, { useState, useMemo } from 'react';
import { Plus, Clock, User, Calendar, MapPin, CheckCircle, AlertTriangle, Ruler, Briefcase } from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Select } from '../../../components/common/FormInputs';
import { FittingModal } from '../components/FittingModal';
import { SuitFitting, SuitFittingStatus } from '../types';
import { suitStorage } from '../services/suitStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';

const STATUS_CONFIG: Record<
  SuitFittingStatus,
  { label: string; bg: string; text: string }
> = {
  scheduled: { label: 'مجدول', bg: 'bg-blue-50', text: 'text-blue-700' },
  confirmed: { label: 'مؤكد', bg: 'bg-emerald-50', text: 'text-emerald-700' },
  completed: { label: 'مكتمل بنجاح', bg: 'bg-purple-50', text: 'text-purple-700' },
  cancelled: { label: 'ملغي', bg: 'bg-rose-50', text: 'text-rose-700' },
  no_show: { label: 'لم يحضر', bg: 'bg-slate-100', text: 'text-slate-600' },
};

const STAGE_LABELS: Record<string, string> = {
  first_trial: 'البروفة الأولى',
  measurements_taking: 'أخذ القياسات والتعديل',
  final_fitting: 'البروفة النهائية',
  pickup_trial: 'التسليم النهائي',
};

export const SuitFittingsView: React.FC = () => {
  const { currentBusiness, currentProvider, hasPermission } = useAuth();
  const [selectedBranch, setSelectedBranch] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingFitting, setEditingFitting] = useState<SuitFitting | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const branches = storage.getBranches(currentBusiness?.id);
  const fittings = useMemo(() => {
    return suitStorage.getFittings(currentBusiness?.id, selectedBranch);
  }, [currentBusiness?.id, selectedBranch, refreshKey]);

  const suits = suitStorage.getSuits(currentBusiness?.id);
  const customers = storage.getCustomers(currentProvider?.id);
  const employees = storage.getEmployees(currentProvider?.id);

  const filteredFittings = useMemo(() => {
    return fittings.filter((f) => {
      if (selectedStatus !== 'all' && f.status !== selectedStatus) return false;
      return true;
    });
  }, [fittings, selectedStatus]);

  return (
    <div className="space-y-6 text-[#1E293B]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#1E293B] tracking-tight">
            جدول مواعيد بروفات وتجربة بدلات العريس (Groom Fittings)
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            إدارة مواعيد قياس وتجربة البدلات، تسجيل مقاسات العريس، ومتابعة جاهزية التعديلات
          </p>
        </div>

        {hasPermission('suit.manage_fittings') && (
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setIsAddModalOpen(true)}
          >
            حجز موعد بروفة جديد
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
          label="حالة الموعد"
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          options={[
            { value: 'all', label: 'كافة الحالات' },
            { value: 'scheduled', label: 'مجدول' },
            { value: 'confirmed', label: 'مؤكد' },
            { value: 'completed', label: 'مكتمل' },
            { value: 'cancelled', label: 'ملغي' },
            { value: 'no_show', label: 'لم يحضر' },
          ]}
        />
      </div>

      {/* Fittings List Cards */}
      <div className="space-y-3">
        {filteredFittings.length > 0 ? (
          filteredFittings.map((fit) => {
            const customer = customers.find((c) => c.id === fit.customerId);
            const suit = suits.find((s) => s.id === fit.suitId);
            const employee = employees.find((e) => e.id === fit.assignedEmployeeId);
            const branch = branches.find((b) => b.id === fit.branchId);
            const statusInfo = STATUS_CONFIG[fit.status] || STATUS_CONFIG.scheduled;

            return (
              <div
                key={fit.id}
                className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] hover:shadow-xs transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-12 h-12 rounded-[12px] bg-purple-50 text-[#582F8E] flex flex-col items-center justify-center shrink-0 border border-purple-100 font-bold">
                    <span className="text-xs">{fit.fittingTime || '17:00'}</span>
                    <span className="text-[10px] text-[#64748B]">ساعة</span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-extrabold text-sm text-[#1E293B]">
                        {customer?.name || 'عميل غير مسجل'}
                      </span>
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${statusInfo.bg} ${statusInfo.text}`}>
                        {statusInfo.label}
                      </span>
                      <span className="text-[11px] bg-slate-100 text-[#64748B] px-2 py-0.5 rounded font-medium">
                        {STAGE_LABELS[fit.fittingStage] || fit.fittingStage}
                      </span>
                    </div>

                    <div className="flex items-center gap-4 text-xs text-[#64748B] flex-wrap">
                      <span className="flex items-center gap-1 font-semibold text-[#582F8E]">
                        <Briefcase className="w-3.5 h-3.5" />
                        {suit ? `${suit.name} [${suit.code}]` : 'بدلة محددة'}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {fit.fittingDate}
                      </span>
                      {branch && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {branch.name}
                        </span>
                      )}
                      {employee && (
                        <span className="flex items-center gap-1">
                          <User className="w-3.5 h-3.5" />
                          المسؤول: {employee.name}
                        </span>
                      )}
                    </div>

                    {fit.fittingNotes && (
                      <p className="text-xs text-[#64748B] pt-1">
                        <strong className="text-[#1E293B]">ملاحظات: </strong>
                        {fit.fittingNotes}
                      </p>
                    )}
                  </div>
                </div>

                {/* Measurements Quick Preview & Action */}
                <div className="flex items-center gap-3 self-end md:self-center shrink-0">
                  {fit.measurements && (
                    <div className="hidden lg:flex items-center gap-2 text-[11px] text-[#64748B] bg-[#F8FAFC] p-2 rounded-lg border border-[#E2E8F0]">
                      <Ruler className="w-3.5 h-3.5 text-[#582F8E]" />
                      <span>الصدر: {fit.measurements.chest || '-'}</span>
                      <span>·</span>
                      <span>الخصر: {fit.measurements.waist || '-'}</span>
                      <span>·</span>
                      <span>البنطلون: {fit.measurements.trouserLength || '-'}</span>
                    </div>
                  )}

                  {hasPermission('suit.manage_fittings') && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setEditingFitting(fit)}
                    >
                      تعديل الموعد
                    </Button>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <div className="p-10 text-center bg-white rounded-[16px] border border-[#E2E8F0] space-y-2">
            <Clock className="w-10 h-10 text-purple-300 mx-auto" />
            <h4 className="font-bold text-[#1E293B]">لا توجد مواعيد بروفات مسجلة</h4>
            <p className="text-xs text-[#64748B]">
              استخدم زر "حجز موعد بروفة جديد" لتنسيق جلسة قياس للعريس.
            </p>
          </div>
        )}
      </div>

      <FittingModal
        isOpen={isAddModalOpen || !!editingFitting}
        fittingToEdit={editingFitting}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingFitting(null);
        }}
        onSaved={() => setRefreshKey((k) => k + 1)}
      />
    </div>
  );
};
