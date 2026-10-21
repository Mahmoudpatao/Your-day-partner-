import React, { useState, useEffect } from 'react';
import { Ruler, Sparkles, User, CheckCircle2, History, AlertCircle } from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { BridalMeasurementRecord, BridalMeasurementProfile } from '../types/v2';
import { dressV2Storage } from '../services/dressV2Storage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';

interface MeasurementProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  customerId?: string;
  onSaved?: () => void;
}

export const MeasurementProfileModal: React.FC<MeasurementProfileModalProps> = ({
  isOpen,
  onClose,
  customerId: initialCustomerId,
  onSaved,
}) => {
  const { currentBusiness, currentProvider, currentUser, hasPermission } = useAuth();
  const customers = storage.getCustomers(currentProvider?.id);
  const employees = storage.getEmployees(currentProvider?.id);

  const [selectedCustomerId, setSelectedCustomerId] = useState(initialCustomerId || '');
  const [activeTab, setActiveTab] = useState<'upper' | 'waist_hips' | 'height_hem' | 'arms'>('upper');

  // Upper Body
  const [bust, setBust] = useState('90');
  const [underBust, setUnderBust] = useState('76');
  const [shoulderWidth, setShoulderWidth] = useState('38');
  const [neckCircumference, setNeckCircumference] = useState('33');

  // Waist & Hips
  const [waist, setWaist] = useState('68');
  const [hips, setHips] = useState('98');
  const [highHips, setHighHips] = useState('88');

  // Height & Hem
  const [heightWithShoes, setHeightWithShoes] = useState('172');
  const [heelHeight, setHeelHeight] = useState('8');
  const [hollowToHem, setHollowToHem] = useState('144');
  const [trainPreference, setTrainPreference] = useState('طرحة كاتدرائي مع ذيل كابيل مريح للحركة');

  // Arms
  const [armLength, setArmLength] = useState('58');
  const [armHole, setArmHole] = useState('40');
  const [bicepCircumference, setBicepCircumference] = useState('27');

  const [fittingStage, setFittingStage] = useState('first_fitting');
  const [recordedByEmployeeId, setRecordedByEmployeeId] = useState(currentUser?.id || '');
  const [notes, setNotes] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Existing profile
  const [existingProfile, setExistingProfile] = useState<BridalMeasurementProfile | null>(null);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg('');
      setSuccessMsg('');
      const targetCustId = initialCustomerId || (customers[0]?.id ?? '');
      setSelectedCustomerId(targetCustId);
      loadCustomerMeasurements(targetCustId);
    }
  }, [isOpen, initialCustomerId]);

  const loadCustomerMeasurements = (cId: string) => {
    if (!cId) return;
    const prof = dressV2Storage.getMeasurementProfileByCustomerId(cId, currentBusiness?.id);
    if (prof) {
      setExistingProfile(prof);
      const m = prof.currentMeasurements;
      setBust(String(m.bust || 90));
      setUnderBust(String(m.underBust || 76));
      setShoulderWidth(String(m.shoulderWidth || 38));
      setNeckCircumference(String(m.neckCircumference || 33));
      setWaist(String(m.waist || 68));
      setHips(String(m.hips || 98));
      setHighHips(String(m.highHips || 88));
      setHeightWithShoes(String(m.heightWithShoes || 172));
      setHeelHeight(String(m.heelHeight || 8));
      setHollowToHem(String(m.hollowToHem || 144));
      setTrainPreference(m.trainPreference || '');
      setArmLength(String(m.armLength || 58));
      setArmHole(String(m.armHole || 40));
      setBicepCircumference(String(m.bicepCircumference || 27));
      setNotes(m.notes || '');
    } else {
      setExistingProfile(null);
    }
  };

  const handleCustomerChange = (cId: string) => {
    setSelectedCustomerId(cId);
    loadCustomerMeasurements(cId);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasPermission('dress.edit') && !hasPermission('dress.create')) {
      setErrorMsg('غير مصرح لك بتسجيل أو تعديل قياسات العرائس (صلاحية dress.edit مطلوبة).');
      return;
    }
    if (!selectedCustomerId) {
      setErrorMsg('يرجى اختيار العروس أولاً.');
      return;
    }
    if (!currentBusiness?.id) {
      setErrorMsg('سياق المنشأة غير متوفر. لا يمكن حفظ ملف القياسات.');
      return;
    }

    const record: BridalMeasurementRecord = {
      id: 'meas_rec_' + Date.now(),
      profileId: existingProfile?.id || 'prof_' + Date.now(),
      customerId: selectedCustomerId,
      businessId: currentBusiness.id,
      bust: Number(bust) || 0,
      underBust: Number(underBust) || undefined,
      waist: Number(waist) || 0,
      hips: Number(hips) || 0,
      highHips: Number(highHips) || undefined,
      shoulderWidth: Number(shoulderWidth) || 0,
      armLength: Number(armLength) || 0,
      armHole: Number(armHole) || undefined,
      bicepCircumference: Number(bicepCircumference) || undefined,
      heightWithShoes: Number(heightWithShoes) || 0,
      heelHeight: Number(heelHeight) || 0,
      hollowToHem: Number(hollowToHem) || 0,
      neckCircumference: Number(neckCircumference) || undefined,
      trainPreference,
      recordedByEmployeeId: recordedByEmployeeId || employees[0]?.id || 'usr_employee_1',
      fittingStage,
      notes,
      createdAt: new Date().toISOString(),
    };

    dressV2Storage.saveMeasurementRecord(record);
    setSuccessMsg('تم حفظ وتحديث ملف القياسات الرقمي للعروس مع أرشفة القياسات السابقة بنجاح!');
    setTimeout(() => {
      onSaved?.();
      onClose();
    }, 900);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="ملف القياسات الرقمي للعروس (Bridal Measurement Profile)"
      maxWidth="3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5 text-right font-['Cairo']">
        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Header row: Customer & Stage */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-[#F8FAFC] rounded-2xl border border-[#E2E8F0]">
          <div>
            <Select
              label="العروس / العميلة *"
              value={selectedCustomerId}
              onChange={(e) => handleCustomerChange(e.target.value)}
              options={customers.map((c) => ({
                value: c.id,
                label: `${c.name} (${c.phone})`,
              }))}
            />
          </div>
          <div>
            <Select
              label="مرحلة البروفة"
              value={fittingStage}
              onChange={(e) => setFittingStage(e.target.value)}
              options={[
                { value: 'initial_consultation', label: 'الاستشارة والقياس الأولي' },
                { value: 'first_fitting', label: 'البروفة الأولى (First Fitting)' },
                { value: 'second_fitting', label: 'البروفة الثانية (تعديلات)' },
                { value: 'final_trial', label: 'البروفة النهائية (Final Look)' },
              ]}
            />
          </div>
          <div>
            <Select
              label="المسؤولة عن أخذ القياس"
              value={recordedByEmployeeId}
              onChange={(e) => setRecordedByEmployeeId(e.target.value)}
              options={employees.map((emp) => ({
                value: emp.id,
                label: emp.name,
              }))}
            />
          </div>
        </div>

        {/* Existing History Badge */}
        {existingProfile && existingProfile.history.length > 0 && (
          <div className="flex items-center justify-between px-3 py-2 bg-purple-50 border border-purple-200 rounded-xl text-xs text-[#582F8E]">
            <span className="flex items-center gap-1.5 font-bold">
              <History className="w-4 h-4" />
              سجل القياسات المؤرشف: يوجد {existingProfile.history.length} نسخة سابقة محفوظة لن تتأثر بهذا التعديل
            </span>
            <span className="text-[11px] text-[#64748B]">آخر تحديث: {new Date(existingProfile.updatedAt).toLocaleDateString('ar-EG')}</span>
          </div>
        )}

        {/* Tabs */}
        <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-xl text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('upper')}
            className={`flex-1 py-2 rounded-lg transition-all cursor-pointer ${
              activeTab === 'upper' ? 'bg-white text-[#582F8E] shadow-xs' : 'text-[#64748B]'
            }`}
          >
            الصدر والكتف (Upper Body)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('waist_hips')}
            className={`flex-1 py-2 rounded-lg transition-all cursor-pointer ${
              activeTab === 'waist_hips' ? 'bg-white text-[#582F8E] shadow-xs' : 'text-[#64748B]'
            }`}
          >
            الخصر والأرداف (Waist & Hips)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('height_hem')}
            className={`flex-1 py-2 rounded-lg transition-all cursor-pointer ${
              activeTab === 'height_hem' ? 'bg-white text-[#582F8E] shadow-xs' : 'text-[#64748B]'
            }`}
          >
            الارتفاع والحافة والذيل (Height & Hem)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('arms')}
            className={`flex-1 py-2 rounded-lg transition-all cursor-pointer ${
              activeTab === 'arms' ? 'bg-white text-[#582F8E] shadow-xs' : 'text-[#64748B]'
            }`}
          >
            الأكمام والذراع (Arms & Sleeves)
          </button>
        </div>

        {/* Tab 1: Upper Body */}
        {activeTab === 'upper' && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-white rounded-2xl border border-[#E2E8F0]">
            <Input
              label="محيط الصدر (سم) *"
              type="number"
              value={bust}
              onChange={(e) => setBust(e.target.value)}
              placeholder="e.g. 90"
              required
            />
            <Input
              label="محيط أسفل الصدر (سم)"
              type="number"
              value={underBust}
              onChange={(e) => setUnderBust(e.target.value)}
              placeholder="e.g. 76"
            />
            <Input
              label="عرض الكتفين (سم) *"
              type="number"
              value={shoulderWidth}
              onChange={(e) => setShoulderWidth(e.target.value)}
              placeholder="e.g. 38"
              required
            />
            <Input
              label="محيط الرقبة (سم)"
              type="number"
              value={neckCircumference}
              onChange={(e) => setNeckCircumference(e.target.value)}
              placeholder="e.g. 33"
            />
          </div>
        )}

        {/* Tab 2: Waist & Hips */}
        {activeTab === 'waist_hips' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-white rounded-2xl border border-[#E2E8F0]">
            <Input
              label="محيط الخصر الحقيقي (سم) *"
              type="number"
              value={waist}
              onChange={(e) => setWaist(e.target.value)}
              placeholder="e.g. 68"
              required
            />
            <Input
              label="محيط الأرداف الأكبر (سم) *"
              type="number"
              value={hips}
              onChange={(e) => setHips(e.target.value)}
              placeholder="e.g. 98"
              required
            />
            <Input
              label="محيط الأرداف العالي (High Hip)"
              type="number"
              value={highHips}
              onChange={(e) => setHighHips(e.target.value)}
              placeholder="e.g. 88"
            />
          </div>
        )}

        {/* Tab 3: Height & Hem */}
        {activeTab === 'height_hem' && (
          <div className="space-y-3 p-4 bg-white rounded-2xl border border-[#E2E8F0]">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label="الارتفاع الإجمالي بالحذاء (سم) *"
                type="number"
                value={heightWithShoes}
                onChange={(e) => setHeightWithShoes(e.target.value)}
                placeholder="e.g. 172"
                required
              />
              <Input
                label="ارتفاع كعب الحذاء (سم) *"
                type="number"
                value={heelHeight}
                onChange={(e) => setHeelHeight(e.target.value)}
                placeholder="e.g. 8"
                required
              />
              <Input
                label="من عظمة الرقبة للأرض Hollow-to-Hem (سم) *"
                type="number"
                value={hollowToHem}
                onChange={(e) => setHollowToHem(e.target.value)}
                placeholder="e.g. 144"
                required
              />
            </div>
            <Input
              label="تفضيل طول ونمط الذيل والطرحة"
              value={trainPreference}
              onChange={(e) => setTrainPreference(e.target.value)}
              placeholder="e.g. طرحة كاتدرائي مع ذيل كابيل مريح للحركة"
            />
          </div>
        )}

        {/* Tab 4: Arms */}
        {activeTab === 'arms' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-white rounded-2xl border border-[#E2E8F0]">
            <Input
              label="طول الكم من الكتف للمعصم (سم) *"
              type="number"
              value={armLength}
              onChange={(e) => setArmLength(e.target.value)}
              placeholder="e.g. 58"
              required
            />
            <Input
              label="محيط الإبط Arm Hole (سم)"
              type="number"
              value={armHole}
              onChange={(e) => setArmHole(e.target.value)}
              placeholder="e.g. 40"
            />
            <Input
              label="محيط عضلة الذراع Bicep (سم)"
              type="number"
              value={bicepCircumference}
              onChange={(e) => setBicepCircumference(e.target.value)}
              placeholder="e.g. 27"
            />
          </div>
        )}

        {/* Tailoring & Fitting Notes */}
        <Textarea
          label="ملاحظات تفصيلية لترزي وفريق الكوتور"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          placeholder="تدوين أي توصيات خاصة بنحت الكورسيه، تضييق الخصر، أو نوع حمالة الصدر المدمجة..."
        />

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary" icon={<Ruler className="w-4 h-4" />}>
            حفظ وتحديث القياسات الرقمية
          </Button>
        </div>
      </form>
    </Modal>
  );
};
