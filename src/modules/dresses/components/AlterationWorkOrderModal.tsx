import React, { useState, useEffect } from 'react';
import { Scissors, Plus, Trash2, CheckCircle2, Clock, AlertTriangle, UserCheck } from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { DressAlterationWorkOrder, AlterationTask, AlterationTaskType } from '../types/v2';
import { dressV2Storage } from '../services/dressV2Storage';
import { dressStorage } from '../services/dressStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';

interface AlterationWorkOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  order?: DressAlterationWorkOrder | null;
  onSaved?: () => void;
}

const TASK_TYPE_LABELS: Record<AlterationTaskType, string> = {
  waist_adjustment: 'تضييق / توسيع الخصر',
  bust_adjustment: 'ضبط الصدر والكبات',
  hem_adjustment: 'تقصير / ضبط حافة الفستان',
  sleeve_adjustment: 'تعديل أو تقصير الأكمام',
  shoulder_adjustment: 'رفع أو تعديل الأكتاف',
  zipper_repair: 'إصلاح / تغيير السحاب',
  buttons_loops: 'تثبيت أزرار وعراوي لؤلؤ',
  train_bustle: 'نظام زم ورفع الذيل (Bustle)',
  lining_addition: 'إضافة بطانة محتشمة حرير/تول',
  corset_tightening: 'تقوية وشد كورسيه النحت',
  beadwork_restoration: 'تثبيت وترميم الخرز والتطريز',
  custom_tailoring: 'تعديل كوتور مخصص',
};

export const AlterationWorkOrderModal: React.FC<AlterationWorkOrderModalProps> = ({
  isOpen,
  onClose,
  order,
  onSaved,
}) => {
  const { currentBusiness, currentBranch, currentProvider, currency, hasPermission } = useAuth();
  const branches = storage.getBranches(currentBusiness?.id);
  const customers = storage.getCustomers(currentProvider?.id);
  const bookings = storage.getBookings(currentBusiness?.id);
  const dresses = dressStorage.getDresses(currentBusiness?.id);
  const employees = storage.getEmployees(currentProvider?.id);

  const [customerId, setCustomerId] = useState('');
  const [dressId, setDressId] = useState('');
  const [branchId, setBranchId] = useState('');
  const [bookingId, setBookingId] = useState('');
  const [priority, setPriority] = useState<'normal' | 'urgent' | 'critical'>('normal');
  const [dueDate, setDueDate] = useState('');
  const [status, setStatus] = useState<DressAlterationWorkOrder['status']>('assigned');
  const [tailorNotes, setTailorNotes] = useState('');
  const [tasks, setTasks] = useState<AlterationTask[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Task form state for adding task
  const [newTaskType, setNewTaskType] = useState<AlterationTaskType>('waist_adjustment');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [newTaskTailorId, setNewTaskTailorId] = useState('');
  const [newTaskCost, setNewTaskCost] = useState('500');

  useEffect(() => {
    if (isOpen) {
      setErrorMsg('');
      setSuccessMsg('');
      if (order) {
        setCustomerId(order.customerId);
        setDressId(order.dressId);
        setBranchId(order.branchId || '');
        setBookingId(order.bookingId);
        setPriority(order.priority);
        setDueDate(order.dueDate);
        setStatus(order.status);
        setTailorNotes(order.tailorNotes);
        setTasks(order.tasks);
      } else {
        const firstCust = customers[0]?.id || '';
        setCustomerId(firstCust);
        setDressId(dresses[0]?.id || '');
        setBranchId(currentBranch?.id !== 'all' ? currentBranch?.id || '' : branches[0]?.id || '');
        setBookingId(bookings[0]?.id || '');
        setPriority('normal');
        setDueDate(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
        setStatus('assigned');
        setTailorNotes('');
        setTasks([
          {
            id: 'task_' + Date.now(),
            taskType: 'waist_adjustment',
            description: 'تضييق الخصر 2 سم بالتناسق مع الكورسيه',
            assignedTailorId: employees[0]?.id || '',
            estimatedMinutes: 60,
            estimatedCost: 500,
            actualCost: 500,
            status: 'in_progress',
          },
        ]);
      }
    }
  }, [isOpen, order, currentBranch, branches]);

  const handleAddTask = () => {
    if (!newTaskDesc) {
      setErrorMsg('يرجى كتابة وصف المهمة الخياطية.');
      return;
    }
    const t: AlterationTask = {
      id: 'task_' + Date.now(),
      taskType: newTaskType,
      description: newTaskDesc,
      assignedTailorId: newTaskTailorId || employees[0]?.id,
      estimatedMinutes: 60,
      estimatedCost: Number(newTaskCost) || 0,
      actualCost: 0,
      status: 'pending',
    };
    setTasks([...tasks, t]);
    setNewTaskDesc('');
    setErrorMsg('');
  };

  const handleRemoveTask = (tId: string) => {
    setTasks(tasks.filter((t) => t.id !== tId));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasPermission('dress.manage_alterations') && !hasPermission('dress.edit')) {
      setErrorMsg('غير مصرح لك بإصدار أوامر تعديل وخياطة فساتين الزفاف.');
      return;
    }
    if (!currentBusiness?.id) {
      setErrorMsg('سياق المنشأة غير متوفر. لا يمكن حفظ أمر التشغيل.');
      return;
    }
    const resolvedBranchId =
      branchId ||
      (currentBranch?.id !== 'all' ? currentBranch?.id : undefined) ||
      bookings.find((b) => b.id === bookingId)?.branchId ||
      branches[0]?.id;

    if (!resolvedBranchId) {
      setErrorMsg('يرجى تحديد فرع الأتيليه التابع له أمر التشغيل.');
      return;
    }
    if (!customerId || !dressId || tasks.length === 0) {
      setErrorMsg('يرجى اختيار العروس، الفستان، وإضافة مهمة خياطية واحدة على الأقل.');
      return;
    }

    const totalEst = tasks.reduce((sum, t) => sum + (t.estimatedCost || 0), 0);
    const totalAct = tasks.reduce((sum, t) => sum + (t.actualCost || 0), 0);

    const workOrder: DressAlterationWorkOrder = {
      id: order?.id || 'wo_' + Date.now(),
      orderNumber: order?.orderNumber || 'WO-ALT-' + Math.floor(100 + Math.random() * 900),
      businessId: currentBusiness.id,
      branchId: resolvedBranchId,
      bookingId: bookingId || 'bk_manual',
      customerId,
      dressId,
      priority,
      tasks,
      totalEstimatedCost: totalEst,
      totalActualCost: totalAct,
      dueDate,
      status,
      beforePhotos: order?.beforePhotos || [],
      afterPhotos: order?.afterPhotos || [],
      tailorNotes,
      approvedByCustomerId: true,
      approvalDate: order?.approvalDate || new Date().toISOString(),
      createdAt: order?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    dressV2Storage.saveWorkOrder(workOrder);
    setSuccessMsg('تم حفظ أمر تشغيل الخياطة والتعديل بنجاح!');
    setTimeout(() => {
      onSaved?.();
      onClose();
    }, 800);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={order ? 'تعديل أمر تشغيل الخياطة' : 'إصدار أمر تشغيل خياطة وتعديل فستان زفاف (Work Order)'}
      maxWidth="3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5 text-right font-['Cairo']">
        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Basic Info */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-3 bg-[#F8FAFC] rounded-2xl border border-[#E2E8F0]">
          <div>
            <Select
              label="العروس *"
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              options={customers.map((c) => ({ value: c.id, label: c.name }))}
            />
          </div>
          <div>
            <Select
              label="فستان الزفاف *"
              value={dressId}
              onChange={(e) => setDressId(e.target.value)}
              options={dresses.map((d) => ({ value: d.id, label: `${d.name} (${d.code})` }))}
            />
          </div>
          <div>
            <Select
              label="فرع الأتيليه *"
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              options={branches.map((b) => ({ value: b.id, label: b.name }))}
            />
          </div>
          <div>
            <Select
              label="درجة الأولوية"
              value={priority}
              onChange={(e) => setPriority(e.target.value as DressAlterationWorkOrder['priority'])}
              options={[
                { value: 'normal', label: 'عادية (Normal)' },
                { value: 'urgent', label: 'عاجلة (Urgent)' },
                { value: 'critical', label: 'حرجة للغاية (Critical)' },
              ]}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="تاريخ الاستحقاق والجاهزية للبروفة *"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            required
          />
          <Select
            label="حالة أمر التشغيل"
            value={status}
            onChange={(e) => setStatus(e.target.value as DressAlterationWorkOrder['status'])}
            options={[
              { value: 'pending', label: 'قيد الانتظار (Pending)' },
              { value: 'assigned', label: 'تم التكليف للترزي (Assigned)' },
              { value: 'in_progress', label: 'جاري العمل بالورشة (In Progress)' },
              { value: 'ready_for_fitting', label: 'جاهز للبروفة (Ready for Fitting)' },
              { value: 'approved', label: 'تمت البروفة والموافقة (Approved)' },
              { value: 'completed', label: 'مكتمل بالكامل (Completed)' },
              { value: 'cancelled', label: 'ملغي (Cancelled)' },
            ]}
          />
        </div>

        {/* Tasks Section */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-[#1E293B] flex items-center gap-1.5">
              <Scissors className="w-4 h-4 text-[#582F8E]" />
              المهام الخياطية المطلوبة ({tasks.length})
            </h4>
            <span className="text-xs font-bold text-[#582F8E]">
              إجمالي التكلفة المقدرة:{' '}
              {tasks.reduce((sum, t) => sum + (t.estimatedCost || 0), 0)} {currency}
            </span>
          </div>

          {/* List of Tasks */}
          <div className="space-y-2">
            {tasks.map((task, idx) => {
              const tailor = employees.find((e) => e.id === task.assignedTailorId);
              return (
                <div
                  key={task.id}
                  className="p-3 bg-white rounded-xl border border-[#E2E8F0] shadow-2xs flex items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#1E293B]">
                        {idx + 1}. {TASK_TYPE_LABELS[task.taskType]}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          task.status === 'completed'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {task.status === 'completed' ? 'مكتمل' : 'قيد التنفيذ'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#64748B]">{task.description}</p>
                    <div className="text-[10px] text-[#94A3B8]">
                      الترزي المسؤول: {tailor?.name || 'فريق الورشة'} | التكلفة: {task.estimatedCost} {currency}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveTask(task.id)}
                    className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Add New Task Form Row */}
          <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] space-y-2">
            <span className="text-xs font-bold text-[#582F8E] block">إضافة مهمة خياطة جديدة:</span>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <Select
                label="نوع المهمة"
                value={newTaskType}
                onChange={(e) => setNewTaskType(e.target.value as AlterationTaskType)}
                options={Object.entries(TASK_TYPE_LABELS).map(([k, v]) => ({ value: k, label: v }))}
              />
              <Input
                label="وصف التعديل الدقيق"
                value={newTaskDesc}
                onChange={(e) => setNewTaskDesc(e.target.value)}
                placeholder="e.g. تضييق 1.5 سم عند الخصر"
              />
              <Select
                label="الترزي المسؤول"
                value={newTaskTailorId}
                onChange={(e) => setNewTaskTailorId(e.target.value)}
                options={employees.map((emp) => ({ value: emp.id, label: emp.name }))}
              />
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <Input
                    label="التكلفة (ج.م)"
                    type="number"
                    value={newTaskCost}
                    onChange={(e) => setNewTaskCost(e.target.value)}
                  />
                </div>
                <Button type="button" variant="outline" onClick={handleAddTask}>
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Tailor Notes */}
        <Textarea
          label="ملاحظات وتوجيهات ورشة الخياطة"
          value={tailorNotes}
          onChange={(e) => setTailorNotes(e.target.value)}
          rows={2}
          placeholder="تعليمات خاصة بنوع الخيط، كوي الفستان بالبخار، أو نوع الإبر المستخدمة..."
        />

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary" icon={<Scissors className="w-4 h-4" />}>
            حفظ أمر التشغيل
          </Button>
        </div>
      </form>
    </Modal>
  );
};
