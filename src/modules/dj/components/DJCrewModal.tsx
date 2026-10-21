import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { DJCrewMember, DJCrewRole, DJCrewStatus, DJCrewCompensationBasis } from '../types/v2';
import { djV2Storage } from '../services/djV2Storage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { Users, AlertTriangle, ShieldCheck, DollarSign } from 'lucide-react';

interface DJCrewModalProps {
  isOpen: boolean;
  onClose: () => void;
  crewToEdit?: DJCrewMember | null;
  onSaved: () => void;
}

export const DJCrewModal: React.FC<DJCrewModalProps> = ({
  isOpen,
  onClose,
  crewToEdit,
  onSaved,
}) => {
  const { currentBusiness, currentBranchId, currentProvider, currency, hasPermission } = useAuth();
  const businessId = currentBusiness?.id;
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<DJCrewRole>('main_dj');
  const [status, setStatus] = useState<DJCrewStatus>('available');
  const [isExternalFreelance, setIsExternalFreelance] = useState(false);
  const [employeeId, setEmployeeId] = useState('');
  const [compensationBasis, setCompensationBasis] = useState<DJCrewCompensationBasis>('per_event');
  const [defaultCompensationRate, setDefaultCompensationRate] = useState('1800');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Core Employees for internal linkage
  const employees = businessId ? storage.getEmployees(businessId, branchId) : [];

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      if (crewToEdit) {
        setName(crewToEdit.name);
        setPhone(crewToEdit.phone);
        setEmail(crewToEdit.email || '');
        setRole(crewToEdit.role);
        setStatus(crewToEdit.status);
        setIsExternalFreelance(crewToEdit.isExternalFreelance);
        setEmployeeId(crewToEdit.employeeId || '');
        setCompensationBasis(crewToEdit.compensationBasis);
        setDefaultCompensationRate(String(crewToEdit.defaultCompensationRate || 1800));
        setNotes(crewToEdit.notes || '');
      } else {
        setName('');
        setPhone('');
        setEmail('');
        setRole('main_dj');
        setStatus('available');
        setIsExternalFreelance(false);
        setEmployeeId(employees[0]?.id || '');
        if (employees[0]) {
          setName(employees[0].name);
          setPhone(employees[0].phone);
        }
        setCompensationBasis('per_event');
        setDefaultCompensationRate('1800');
        setNotes('');
      }
    }
  }, [isOpen, crewToEdit]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!currentBusiness?.id || !currentProvider?.id) {
      setErrorMsg('سياق المنشأة والمزود غير متوفر.');
      return;
    }
    if (!name.trim()) {
      setErrorMsg('اسم عضو الطاقم مطلوب.');
      return;
    }
    if (!phone.trim()) {
      setErrorMsg('رقم الهاتف مطلوب.');
      return;
    }

    try {
      const cleanMember: DJCrewMember = {
        id: crewToEdit?.id || `crew_dj_${Date.now()}`,
        businessId: currentBusiness.id,
        branchId: branchId || currentBranchId || 'all',
        providerId: currentProvider.id,
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        role,
        status,
        isExternalFreelance,
        employeeId: !isExternalFreelance && employeeId ? employeeId : undefined,
        compensationBasis,
        defaultCompensationRate: Number(defaultCompensationRate) || 0,
        active: status !== 'inactive',
        notes: notes.trim() || undefined,
        createdAt: crewToEdit?.createdAt || new Date().toISOString(),
      };

      djV2Storage.saveCrewMember(cleanMember);
      onSaved();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'حدث خطأ أثناء حفظ عضو الطاقم.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={crewToEdit ? 'تعديل بيانات عضو طاقم الدي جي' : 'إضافة عضو جديد لطاقم التشغيل (DJ Crew)'}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-slate-800 font-sans" dir="rtl">
        {errorMsg && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Chauffeur / Crew Type Toggle */}
        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between">
          <div>
            <span className="text-sm font-bold text-slate-800">طبيعة التعاقد مع الفني / العضو</span>
            <p className="text-xs text-slate-500">اختر ما إذا كان موظفاً رسمياً مثبتاً أو فني دي جي حر (Freelance)</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsExternalFreelance(false)}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                !isExternalFreelance ? 'bg-purple-800 text-white' : 'bg-slate-200 text-slate-700'
              }`}
            >
              موظف مثبت (Core)
            </button>
            <button
              type="button"
              onClick={() => setIsExternalFreelance(true)}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                isExternalFreelance ? 'bg-purple-800 text-white' : 'bg-slate-200 text-slate-700'
              }`}
            >
              فني خارجي (Freelance)
            </button>
          </div>
        </div>

        {!isExternalFreelance && (
          <div className="bg-purple-50/60 p-3 rounded-xl border border-purple-200">
            <label className="block text-xs font-bold text-purple-900 mb-1">
              ربط بسجل الموظف الرسمي (Core Employee) *
            </label>
            <select
              value={employeeId}
              onChange={(e) => {
                setEmployeeId(e.target.value);
                const emp = employees.find((x) => x.id === e.target.value);
                if (emp) {
                  setName(emp.name);
                  setPhone(emp.phone);
                }
              }}
              className="w-full text-sm bg-white border border-purple-300 rounded-xl px-3 py-2 text-slate-800"
            >
              <option value="">-- اختر الموظف --</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} ({emp.role}) - الحالة: {emp.status === 'active' ? 'نشط' : emp.status === 'on_leave' ? 'إجازة' : 'غير نشط'}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-purple-700 mt-1">
              * يتم سحب الاسم ورقم الهاتف تلقائياً من ملف شؤون العاملين الرسمي.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">اسم العضو / الفني *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-purple-700"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">رقم الهاتف والتواصل *</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-purple-700 font-mono text-left"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">التخصص والدور التشغيلي *</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as DJCrewRole)}
              className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3 py-2 font-semibold"
            >
              <option value="main_dj">دي جي رئيسي (Main DJ)</option>
              <option value="warmup_dj">دي جي تحمية وافتتاحية (Warm-up)</option>
              <option value="sound_engineer">مهندس صوت ومكسرات (Sound Engineer)</option>
              <option value="lighting_operator">فني إضاءة ومؤثرات (Lighting Operator)</option>
              <option value="mc">مقدم فقرات وهايب مان (MC / Host)</option>
              <option value="technician">فني مسرح وتوصيلات كابلات (Technician)</option>
              <option value="assistant">مساعد فني لوجستي (Assistant)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">حالة الجاهزية والتوفر *</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as DJCrewStatus)}
              className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3 py-2 font-semibold"
            >
              <option value="available">متاح للتعيين في الحفلات (Available)</option>
              <option value="assigned">معين بحفلة قائمة (Assigned)</option>
              <option value="off_duty">راحة أسبوعية / غير متاح (Off-duty)</option>
              <option value="inactive">غير نشط / موقوف (Inactive)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">طريقة احتساب أجر الفني</label>
            <select
              value={compensationBasis}
              onChange={(e) => setCompensationBasis(e.target.value as DJCrewCompensationBasis)}
              className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3 py-2"
            >
              <option value="per_event">أجر مقطوع عن كل حفل (Per Event)</option>
              <option value="hourly">أجر بالساعة (Hourly)</option>
              <option value="monthly_salary">راتب شهري ثابت (Monthly)</option>
              <option value="per_shift">بدل شيفت وتجهيز (Per Shift)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              قيمة البدل أو الأجر الافتراضي ({currency || 'ج.م'}) *
            </label>
            <input
              type="number"
              min="0"
              value={defaultCompensationRate}
              onChange={(e) => setDefaultCompensationRate(e.target.value)}
              className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3 py-2 font-bold text-purple-900"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">ملاحظات وخبرات إضافية</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="ملاحظات حول ستايل الموسيقى، سنوات الخبرة، المهارات التقنية..."
            className="w-full text-xs bg-white border border-slate-300 rounded-xl p-2.5"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" className="bg-purple-800 hover:bg-purple-900 text-white font-bold px-6">
            {crewToEdit ? 'حفظ التعديلات' : 'إضافة العضو للطاقم'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
