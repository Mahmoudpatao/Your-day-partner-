import React, { useState } from 'react';
import {
  Clock,
  Plus,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  Play,
  RotateCcw,
  Sparkles,
  ArrowDown,
  User,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { barberV2Storage } from '../services/barberV2Storage';
import { BarberDayWorkflowV2, WorkflowStepStatus } from '../types/v2';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { Input } from '../../../components/common/FormInputs';

export const BarberV2WorkflowView: React.FC = () => {
  const { currentBusiness, currentBranch } = useAuth();
  const businessId = currentBusiness?.id || 'biz_barber_1';
  const branchId = currentBranch?.id;

  const [workflows, setWorkflows] = useState<BarberDayWorkflowV2[]>(() =>
    barberV2Storage.getWorkflows(businessId, branchId)
  );

  const [activeWorkflow, setActiveWorkflow] = useState<BarberDayWorkflowV2 | null>(() =>
    workflows.length > 0 ? workflows[0] : null
  );

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formState, setFormState] = useState({
    groomName: '',
    weddingDate: new Date().toISOString().split('T')[0],
    readyByTime: '17:00',
    venueDistanceMinutes: 30,
    photoBufferMinutes: 45,
    dressingBufferMinutes: 45,
  });

  const refreshWorkflows = () => {
    const list = barberV2Storage.getWorkflows(businessId, branchId);
    setWorkflows(list);
    if (activeWorkflow) {
      const updated = list.find((w) => w.id === activeWorkflow.id);
      setActiveWorkflow(updated || (list.length > 0 ? list[0] : null));
    } else if (list.length > 0) {
      setActiveWorkflow(list[0]);
    }
  };

  const handleCreateWorkflow = (e: React.FormEvent) => {
    e.preventDefault();

    // Default sample member steps
    const sampleSteps = [
      {
        title: 'استقبال وتجهيز آباء العروسين بالصالون',
        recipientName: 'أحمد الألفي ومحمود عبد العزيز',
        recipientRole: 'father_of_groom' as const,
        assigneeName: 'عصام الحلاق (سينيور)',
        durationMinutes: 60,
      },
      {
        title: 'جلسة تدريج وتصفيف الإشبين ورفقاء العريس',
        recipientName: 'عمر شريف ويوسف الألفي',
        recipientRole: 'best_man' as const,
        assigneeName: 'سامح منير',
        durationMinutes: 60,
      },
      {
        title: 'جلسة العريس الملكية (تنظيف بشرة، بخار، حلاقة، سشوار)',
        recipientName: formState.groomName,
        recipientRole: 'groom' as const,
        assigneeName: 'طارق الدسوقي (ماستر)',
        durationMinutes: 90,
      },
    ];

    const computed = barberV2Storage.computeReverseTimeline(
      formState.readyByTime,
      formState.venueDistanceMinutes,
      formState.photoBufferMinutes,
      formState.dressingBufferMinutes,
      sampleSteps
    );

    const newWf: BarberDayWorkflowV2 = {
      id: `wf_v2_${Date.now()}`,
      businessId,
      branchId: branchId || 'branch_barber_1',
      weddingDate: formState.weddingDate,
      groomName: formState.groomName,
      readyByTime: formState.readyByTime,
      venueDistanceMinutes: formState.venueDistanceMinutes,
      photoBufferMinutes: formState.photoBufferMinutes,
      dressingBufferMinutes: formState.dressingBufferMinutes,
      calculatedStartTime: computed.calculatedStartTime,
      steps: computed.steps,
      status: 'scheduled',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    barberV2Storage.saveWorkflow(newWf);
    refreshWorkflows();
    setActiveWorkflow(newWf);
    setIsModalOpen(false);
  };

  const handleStepStatusChange = (stepId: string, nextStatus: WorkflowStepStatus) => {
    if (!activeWorkflow) return;
    const updatedSteps = activeWorkflow.steps.map((st) => {
      if (st.id === stepId) {
        return {
          ...st,
          status: nextStatus,
          actualStartTime: nextStatus === 'in_progress' ? new Date().toTimeString().slice(0, 5) : st.actualStartTime,
          actualEndTime: nextStatus === 'completed' ? new Date().toTimeString().slice(0, 5) : st.actualEndTime,
        };
      }
      return st;
    });

    const isAllCompleted = updatedSteps.every((st) => st.status === 'completed' || st.status === 'skipped');
    const isAnyActive = updatedSteps.some((st) => st.status === 'in_progress');

    const updatedWorkflow: BarberDayWorkflowV2 = {
      ...activeWorkflow,
      steps: updatedSteps,
      status: isAllCompleted ? 'completed' : isAnyActive ? 'active' : activeWorkflow.status,
    };

    barberV2Storage.saveWorkflow(updatedWorkflow);
    refreshWorkflows();
  };

  return (
    <div className="space-y-6 font-['Cairo'] text-[#1E293B]">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#582F8E]/10 text-[#582F8E] flex items-center justify-center font-bold">
            <Clock className="w-5 h-5 text-[#582F8E]" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#1E293B]">الجدول الزمني والمسار العكسي (Reverse Timeline V2)</h1>
            <p className="text-sm text-slate-500">
              حساب وقت بدء تجهيز العريس ورفقائه تنازلياً من ميعاد انطلاق الزفة لتجنب أي تأخير
            </p>
          </div>
        </div>

        <Button
          onClick={() => {
            setFormState({
              groomName: '',
              weddingDate: new Date().toISOString().split('T')[0],
              readyByTime: '17:00',
              venueDistanceMinutes: 30,
              photoBufferMinutes: 45,
              dressingBufferMinutes: 45,
            });
            setIsModalOpen(true);
          }}
          className="bg-[#582F8E] hover:bg-[#482575] text-white flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>توليد جدول زمني عكسي لعريس</span>
        </Button>
      </div>

      {/* Select active workflow pill selector */}
      {workflows.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {workflows.map((wf) => {
            const isSelected = activeWorkflow?.id === wf.id;
            return (
              <button
                key={wf.id}
                onClick={() => setActiveWorkflow(wf)}
                className={`px-4 py-2 rounded-xl text-sm font-bold transition-all border ${
                  isSelected
                    ? 'bg-[#582F8E] text-white border-[#582F8E] shadow-xs'
                    : 'bg-white text-slate-700 border-[#E2E8F0] hover:border-[#582F8E]/40'
                }`}
              >
                {wf.groomName} ({wf.weddingDate})
              </button>
            );
          })}
        </div>
      )}

      {activeWorkflow ? (
        <div className="space-y-6">
          {/* Reverse Calculation Overview Card */}
          <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
              <div>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#582F8E]/10 text-[#582F8E]">
                  يوم الزفاف: {activeWorkflow.weddingDate}
                </span>
                <h2 className="text-xl font-bold text-[#1E293B] mt-1">
                  مسار التجهيز المتسلسل: {activeWorkflow.groomName}
                </h2>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-left">
                  <span className="text-xs text-slate-500 block">وقت الانتهاء المستهدف (الزفة)</span>
                  <span className="text-lg font-bold text-[#582F8E]">{activeWorkflow.readyByTime}</span>
                </div>
                <div className="text-left border-s border-[#E2E8F0] ps-4">
                  <span className="text-xs text-slate-500 block">وقت البدء المحسوب تلقائياً</span>
                  <span className="text-lg font-bold text-emerald-700">{activeWorkflow.calculatedStartTime}</span>
                </div>
              </div>
            </div>

            {/* Buffer summary */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-4">
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <span className="text-xs text-slate-500">مسافة الطريق للقاعة</span>
                <p className="font-bold text-sm text-[#1E293B] mt-0.5">{activeWorkflow.venueDistanceMinutes} دقيقة</p>
              </div>
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <span className="text-xs text-slate-500">جلسة تصوير العريس</span>
                <p className="font-bold text-sm text-[#1E293B] mt-0.5">{activeWorkflow.photoBufferMinutes} دقيقة</p>
              </div>
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <span className="text-xs text-slate-500">ارتداء البدلة واللمسات</span>
                <p className="font-bold text-sm text-[#1E293B] mt-0.5">{activeWorkflow.dressingBufferMinutes} دقيقة</p>
              </div>
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <span className="text-xs text-slate-500">حالة المسار العام</span>
                <p className="font-bold text-sm text-[#582F8E] mt-0.5">
                  {activeWorkflow.status === 'completed'
                    ? 'مكتمل بالكامل'
                    : activeWorkflow.status === 'active'
                    ? 'جارٍ التنفيذ حالياً'
                    : 'مجدول'}
                </p>
              </div>
            </div>
          </div>

          {/* Sequential Timeline Steps */}
          <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm space-y-4">
            <h3 className="font-bold text-lg text-[#1E293B]">المراحل التشغيلية المتسلسلة (خطوة بخطوة)</h3>

            <div className="space-y-4">
              {activeWorkflow.steps.map((step, idx) => (
                <div
                  key={step.id}
                  className={`p-4 rounded-xl border transition-all ${
                    step.status === 'completed'
                      ? 'border-emerald-200 bg-emerald-50/30'
                      : step.status === 'in_progress'
                      ? 'border-[#582F8E] bg-[#582F8E]/5'
                      : 'border-[#E2E8F0] bg-white'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm shrink-0 ${
                          step.status === 'completed'
                            ? 'bg-emerald-600 text-white'
                            : step.status === 'in_progress'
                            ? 'bg-[#582F8E] text-white animate-pulse'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {idx + 1}
                      </div>

                      <div>
                        <h4 className="font-bold text-[#1E293B] text-base">{step.title}</h4>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            <span>
                              {step.plannedStartTime} - {step.plannedEndTime} ({step.estimatedDurationMinutes} دقيقة)
                            </span>
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <User className="w-3.5 h-3.5 text-slate-400" />
                            <span>المسؤول: {step.assigneeName}</span>
                          </span>
                          <span>•</span>
                          <span>المستفيد: {step.recipientName}</span>
                        </div>
                      </div>
                    </div>

                    {/* Step Action Buttons */}
                    <div className="flex items-center gap-2 self-end sm:self-center">
                      {step.status !== 'completed' && step.status !== 'in_progress' && (
                        <button
                          onClick={() => handleStepStatusChange(step.id, 'in_progress')}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#582F8E] hover:bg-[#482575] text-white flex items-center gap-1"
                        >
                          <Play className="w-3 h-3" />
                          <span>بدء المرحلة</span>
                        </button>
                      )}

                      {step.status === 'in_progress' && (
                        <button
                          onClick={() => handleStepStatusChange(step.id, 'completed')}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>إتمام المرحلة ✓</span>
                        </button>
                      )}

                      {step.status === 'completed' && (
                        <button
                          onClick={() => handleStepStatusChange(step.id, 'pending')}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:bg-slate-100 flex items-center gap-1"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>إعادة التعيين</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl p-12 text-center border border-[#E2E8F0]">
          <p className="text-slate-500">لا توجد مسارات تشغيلية مسجلة حالياً. قم بإنشاء مسار عكسي جديد.</p>
        </div>
      )}

      {/* Modal: Create Workflow */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="توليد مسار زمني عكسي لعريس">
        <form onSubmit={handleCreateWorkflow} className="space-y-4">
          <Input
            label="اسم العريس"
            required
            placeholder="مثال: يحيى الغزاوي"
            value={formState.groomName}
            onChange={(e) => setFormState({ ...formState, groomName: e.target.value })}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              type="date"
              label="تاريخ الزفاف"
              required
              value={formState.weddingDate}
              onChange={(e) => setFormState({ ...formState, weddingDate: e.target.value })}
            />
            <Input
              type="time"
              label="ميعاد اكتمال التجهيز (الزفة)"
              required
              value={formState.readyByTime}
              onChange={(e) => setFormState({ ...formState, readyByTime: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <Input
              type="number"
              label="مسافة القاعة (د)"
              required
              value={formState.venueDistanceMinutes}
              onChange={(e) => setFormState({ ...formState, venueDistanceMinutes: Number(e.target.value) })}
            />
            <Input
              type="number"
              label="جلسة التصوير (د)"
              required
              value={formState.photoBufferMinutes}
              onChange={(e) => setFormState({ ...formState, photoBufferMinutes: Number(e.target.value) })}
            />
            <Input
              type="number"
              label="ارتداء البدلة (د)"
              required
              value={formState.dressingBufferMinutes}
              onChange={(e) => setFormState({ ...formState, dressingBufferMinutes: Number(e.target.value) })}
            />
          </div>

          <div className="pt-4 flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" className="bg-[#582F8E] hover:bg-[#482575] text-white">
              حساب المسار العكسي وحفظه
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
