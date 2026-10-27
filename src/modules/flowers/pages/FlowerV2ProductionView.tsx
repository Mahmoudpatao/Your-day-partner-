import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { flowerV2Storage } from '../services/flowerV2Storage';
import { FloralProductionTaskV2, FloralQCChecklist, QCStatus } from '../types/v2';
import {
  Wrench,
  CheckCircle2,
  AlertOctagon,
  Clock,
  User,
  ShieldCheck,
  RotateCcw,
  Plus,
  Layers,
  FileSpreadsheet,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Modal } from '../../../components/common/Modal';

export const FlowerV2ProductionView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency, hasPermission, currentUser } = useAuth();
  const businessId = currentBusiness?.id || 'biz_flowers_1';

  const [activeTab, setActiveTab] = useState<'tasks' | 'recipes'>('tasks');
  const [selectedTask, setSelectedTask] = useState<FloralProductionTaskV2 | null>(null);
  const [qcModalOpen, setQCModalOpen] = useState(false);
  const [qcTask, setQcTask] = useState<FloralProductionTaskV2 | null>(null);

  // QC Checklist state
  const [checklist, setChecklist] = useState<FloralQCChecklist>({
    matchesDesign: true,
    flowerColorCorrect: true,
    quantityCorrect: true,
    wrappingCorrect: true,
    structuralStability: true,
    accessoriesIncluded: true,
    noVisibleDamage: true,
    freshnessAcceptable: true,
    labelingCorrect: true,
  });
  const [qcNotes, setQcNotes] = useState('');
  const [qcDecision, setQcDecision] = useState<QCStatus>('passed');

  const tasks = flowerV2Storage.getProductionTasks(businessId, currentBranchId);
  const recipes = flowerV2Storage.getRecipes(businessId, currentBranchId);

  const handleOpenQC = (t: FloralProductionTaskV2) => {
    setQcTask(t);
    setChecklist(t.qcChecklist);
    setQcDecision(t.qcStatus || 'passed');
    setQcNotes(t.qcNotes || '');
    setQCModalOpen(true);
  };

  const handleSaveQC = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qcTask) return;

    try {
      flowerV2Storage.completeQCInspection({
        taskId: qcTask.id,
        checklist,
        qcStatus: qcDecision,
        notes: qcNotes,
        businessId,
        actingUserId: currentUser?.id,
      });
      setQCModalOpen(false);
      setQcTask(null);
    } catch (err: any) {
      alert(err.message || 'فشل تسجيل فحص الجودة');
    }
  };

  return (
    <div className="space-y-6 text-right" dir="rtl">
      {/* Header */}
      <div className="bg-white rounded-[16px] p-6 border border-[#E2E8F0] shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#F3EAFA] text-[#582F8E]">
              تشغيل الورشة وفحص الجودة QC V2
            </span>
            <span className="text-xs text-[#64748B]">·</span>
            <span className="text-xs text-[#64748B]">وصفات BOM، جداول الإنتاج ومراقبة الهدر</span>
          </div>
          <h2 className="text-xl font-extrabold text-[#1E293B]">عمليات الورشة المركزية ومطابقة الجودة</h2>
          <p className="text-xs text-[#64748B]">
            متابعة مراحل تنسيق المسكات والسنتربيس، حجز الخامات، فحص الجودة (QC) ومنع الشحن في حالة وجود عيوب.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2">
        <button
          onClick={() => setActiveTab('tasks')}
          className={`px-4 py-2 rounded-[10px] text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'tasks'
              ? 'bg-[#582F8E] text-white shadow-xs'
              : 'text-[#64748B] hover:bg-[#F8FAFC]'
          }`}
        >
          مهام الإنتاج والورشة ({tasks.length})
        </button>
        <button
          onClick={() => setActiveTab('recipes')}
          className={`px-4 py-2 rounded-[10px] text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'recipes'
              ? 'bg-[#582F8E] text-white shadow-xs'
              : 'text-[#64748B] hover:bg-[#F8FAFC]'
          }`}
        >
          وصفات المواد الأولية BOM ({recipes.length})
        </button>
      </div>

      {/* Tab: Tasks */}
      {activeTab === 'tasks' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {tasks.map((task) => {
            const isReady = task.status === 'ready_for_dispatch';
            const isInProd = task.status === 'in_production';
            const isRework = task.status === 'rework';

            return (
              <div
                key={task.id}
                className="bg-white rounded-[16px] border border-[#E2E8F0] p-5 shadow-xs flex flex-col justify-between space-y-4 hover:border-[#582F8E]/40 transition-all"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#1E293B]">
                      حجز #{task.bookingId}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                        isReady
                          ? 'bg-emerald-50 text-emerald-700'
                          : isRework
                          ? 'bg-rose-50 text-rose-700'
                          : isInProd
                          ? 'bg-indigo-50 text-indigo-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {task.status === 'ready_for_dispatch'
                        ? 'جاهز للشحن والتسليم'
                        : task.status === 'in_production'
                        ? 'قيد التنسيق بالورشة'
                        : task.status === 'rework'
                        ? 'إعادة تنسيق / تصحيح'
                        : task.status}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-extrabold text-[#1E293B]">{task.arrangementName}</h3>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      الكمية المطلوبة: <strong className="text-[#1E293B]">{task.quantity} قطعة</strong>
                    </p>
                  </div>

                  <div className="p-3 bg-[#F8FAFC] rounded-[10px] border border-[#E2E8F0] text-xs space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">الموظف المسؤول:</span>
                      <span className="font-bold text-[#1E293B]">{task.assignedEmployeeName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">موعد الإنتاج:</span>
                      <span className="font-bold text-[#1E293B]">{task.scheduledStartTime}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">فحص الجودة (QC):</span>
                      <span
                        className={`font-bold ${
                          task.qcStatus === 'passed'
                            ? 'text-emerald-600'
                            : task.qcStatus === 'rework_required'
                            ? 'text-rose-600'
                            : 'text-amber-600'
                        }`}
                      >
                        {task.qcStatus === 'passed' ? 'تم اجتياز الفحص بنجاح' : task.qcStatus}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between">
                  <span className="text-xs text-[#64748B]">
                    {task.materialsConsumed ? '✓ تم خصم الخامات' : 'قيد الاستهلاك'}
                  </span>

                  <div className="flex items-center gap-2">
                    {hasPermission('flower.manage_production') && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-xs flex items-center gap-1 border-[#582F8E] text-[#582F8E] hover:bg-[#F3EAFA]"
                        onClick={() => handleOpenQC(task)}
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        فحص الجودة QC
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tab: Recipes BOM */}
      {activeTab === 'recipes' && (
        <div className="space-y-4">
          {recipes.map((rec) => (
            <div key={rec.id} className="bg-white rounded-[16px] border border-[#E2E8F0] p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-extrabold text-[#1E293B]">{rec.recipeName}</h3>
                  <span className="text-xs text-[#64748B]">
                    الإصدار {rec.version} | تاريخ السريان: {rec.effectiveDate}
                  </span>
                </div>

                <div className="text-left">
                  <span className="text-[10px] text-[#64748B] block">إجمالي تكلفة الإنتاج BOM:</span>
                  <span className="text-sm font-extrabold text-[#582F8E]">
                    {rec.totalProductionCost.toLocaleString()} {currency}
                  </span>
                </div>
              </div>

              {/* Table of BOM items */}
              <div className="overflow-x-auto border border-[#E2E8F0] rounded-[10px]">
                <table className="w-full text-xs text-right">
                  <thead className="bg-[#F8FAFC] text-[#64748B] border-b border-[#E2E8F0]">
                    <tr>
                      <th className="p-2.5">المادة الأولية / الصنف</th>
                      <th className="p-2.5">الكمية الصافية</th>
                      <th className="p-2.5">نسبة الهدر المسموح</th>
                      <th className="p-2.5">الاستهلاك المتوقع</th>
                      <th className="p-2.5">سعر الوحدة</th>
                      <th className="p-2.5">التكلفة التقديرية</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {rec.bomLines.map((line) => (
                      <tr key={line.id} className="hover:bg-[#F8FAFC]">
                        <td className="p-2.5 font-bold text-[#1E293B]">{line.inventoryItemName}</td>
                        <td className="p-2.5">{line.requiredQuantity} {line.unit}</td>
                        <td className="p-2.5 text-amber-700">{line.wasteAllowancePercentage}%</td>
                        <td className="p-2.5 font-bold text-indigo-700">{line.expectedConsumption} {line.unit}</td>
                        <td className="p-2.5">{line.unitCost} {currency}</td>
                        <td className="p-2.5 font-extrabold text-[#1E293B]">{line.estimatedMaterialCost} {currency}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* QC Modal */}
      {qcModalOpen && qcTask && (
        <Modal
          isOpen={qcModalOpen}
          onClose={() => setQCModalOpen(false)}
          title={`فحص الجودة والمطابقة: ${qcTask.arrangementName}`}
          maxWidth="lg"
        >
          <form onSubmit={handleSaveQC} className="space-y-4 text-right" dir="rtl">
            <p className="text-xs text-[#64748B]">
              يرجى التحقق من كافة بنود القائمة قبل اعتماد جاهزية التنسيق للشحن الميداني:
            </p>

            <div className="space-y-2 bg-[#F8FAFC] p-3 rounded-[10px] border border-[#E2E8F0] text-xs">
              {[
                { key: 'matchesDesign', label: 'التصميم مطابق تماماً لنموذج البريف المعتمد' },
                { key: 'flowerColorCorrect', label: 'ألوان الزهور متطابقة مع اللوحة اللونية' },
                { key: 'quantityCorrect', label: 'عدد السيقان والزهور مكتمل وفق وصفة الـ BOM' },
                { key: 'wrappingCorrect', label: 'طريقة التغليف والشريط الحريري سليمة ونظيفة' },
                { key: 'structuralStability', label: 'الثبات الهيكلي وقواعد الفوم متماسكة ومثبتة' },
                { key: 'accessoriesIncluded', label: 'الملحقات (الدبابيس، كروت الإهداء، المغناطيس) موجودة' },
                { key: 'noVisibleDamage', label: 'خلو البتلات والأوراق من أي خدوش أو تلف مرئي' },
                { key: 'freshnessAcceptable', label: 'نضارة الزهور ممتازة ولا توجد علامات جفاف' },
                { key: 'labelingCorrect', label: 'كود الحجز وبطاقة الوجهة مثبتة بدقة' },
              ].map(({ key, label }) => (
                <label key={key} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={(checklist as any)[key]}
                    onChange={(e) =>
                      setChecklist({ ...checklist, [key]: e.target.checked })
                    }
                    className="w-4 h-4 text-[#582F8E] rounded focus:ring-0"
                  />
                  <span className="text-[#1E293B] font-medium">{label}</span>
                </label>
              ))}
            </div>

            <div>
              <label className="text-xs font-bold text-[#1E293B] block mb-1">قرار الفحص</label>
              <select
                value={qcDecision}
                onChange={(e) => setQcDecision(e.target.value as QCStatus)}
                className="w-full text-xs p-2.5 rounded-[10px] border border-[#E2E8F0] focus:border-[#582F8E] focus:outline-hidden"
              >
                <option value="passed">مطابق وجاهز للشحن (Passed)</option>
                <option value="rework_required">يتطلب إعادة تنسيق وتعديل (Rework Required)</option>
                <option value="failed">مرفوض (Failed)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-[#1E293B] block mb-1">ملاحظات الفاحص</label>
              <textarea
                value={qcNotes}
                onChange={(e) => setQcNotes(e.target.value)}
                rows={2}
                className="w-full text-xs p-2.5 rounded-[10px] border border-[#E2E8F0] focus:border-[#582F8E] focus:outline-hidden"
                placeholder="اكتب أي ملاحظات إضافية بخصوص النضارة أو التثبيت..."
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
              <Button type="button" variant="outline" onClick={() => setQCModalOpen(false)}>
                إلغاء
              </Button>
              <Button type="submit" className="bg-[#582F8E] text-white">
                حفظ نتيجة الفحص
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
