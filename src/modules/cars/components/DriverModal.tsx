import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { Driver, DriverStatus, LicenseCategory, DriverPayoutBasis } from '../types';
import { carStorage } from '../services/carStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { AlertTriangle, UserCheck, Shield } from 'lucide-react';

interface DriverModalProps {
  isOpen: boolean;
  onClose: () => void;
  driver?: Driver | null;
  onSuccess: () => void;
}

export const DriverModal: React.FC<DriverModalProps> = ({
  isOpen,
  onClose,
  driver,
  onSuccess,
}) => {
  const { currentBusiness, currentBranchId, currentProvider, currency } = useAuth();
  const branches = currentBusiness?.id ? storage.getBranches(currentBusiness.id) : [];
  const employees = currentBusiness?.id ? storage.getEmployees(currentBusiness.id) : [];

  const [driverTopology, setDriverTopology] = useState<'employee' | 'external'>('employee');
  const [employeeId, setEmployeeId] = useState('');
  const [branchId, setBranchId] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [licenseInfo, setLicenseInfo] = useState('');
  const [licenseCategory, setLicenseCategory] = useState<LicenseCategory>('first_class');
  const [licenseExpiryDate, setLicenseExpiryDate] = useState('2028-06-30');
  const [experienceYears, setExperienceYears] = useState('10');
  const [status, setStatus] = useState<DriverStatus>('available');
  const [payoutBasis, setPayoutBasis] = useState<DriverPayoutBasis>('per_trip');
  const [defaultTripCompensationRate, setDefaultTripCompensationRate] = useState('750');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (driver) {
      setBranchId(driver.branchId || (currentBranchId !== 'all' ? currentBranchId : (branches[0]?.id || '')));
      if (driver.employeeId) {
        setDriverTopology('employee');
        setEmployeeId(driver.employeeId);
      } else {
        setDriverTopology('external');
        setEmployeeId('');
      }
      setName(driver.name);
      setPhone(driver.phone);
      setLicenseInfo(driver.licenseInfo);
      setLicenseCategory(driver.licenseCategory || 'first_class');
      setLicenseExpiryDate(driver.licenseExpiryDate || '2028-06-30');
      setExperienceYears(String(driver.experienceYears));
      setStatus(driver.status);
      setPayoutBasis(driver.payoutBasis || 'per_trip');
      setDefaultTripCompensationRate(String(driver.defaultTripCompensationRate || 750));
      setNotes(driver.notes || '');
    } else {
      setBranchId(currentBranchId !== 'all' ? currentBranchId : (branches[0]?.id || ''));
      setDriverTopology('employee');
      setEmployeeId(employees[0]?.id || '');
      setName(employees[0]?.name || '');
      setPhone(employees[0]?.phone || '');
      setLicenseInfo('رخصة قيادة مهنية درجة أولى سارية');
      setLicenseCategory('first_class');
      setLicenseExpiryDate('2028-06-30');
      setExperienceYears('8');
      setStatus('available');
      setPayoutBasis('per_trip');
      setDefaultTripCompensationRate('750');
      setNotes('');
    }
    setError(null);
  }, [driver, isOpen]);

  // When Core Employee selection changes, sync name/phone/branch
  const handleEmployeeChange = (empId: string) => {
    setEmployeeId(empId);
    const emp = employees.find((e) => e.id === empId);
    if (emp) {
      setName(emp.name);
      setPhone(emp.phone);
      if (emp.branchId) setBranchId(emp.branchId);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!currentBusiness?.id) {
      setError('سياق المنشأة غير متوفر. لا يمكن إضافة أو تعديل السائق بدون اختيار النشاط التجاري.');
      return;
    }

    const effectiveBranchId = currentBranchId !== 'all' ? currentBranchId : (branchId || branches[0]?.id);
    if (!effectiveBranchId) {
      setError('يرجى تحديد الفرع التابع له السائق.');
      return;
    }

    try {
      if (driverTopology === 'employee' && !employeeId) {
        setError('يرجى اختيار موظف من شؤون العاملين لربطه بملف السائق.');
        return;
      }
      if (!name.trim() || !phone.trim()) {
        setError('يرجى إدخال اسم السائق ورقم الهاتف.');
        return;
      }

      const driverData: Driver = {
        id: driver ? driver.id : `drv_${Date.now()}`,
        providerId: currentProvider?.id || driver?.providerId || 'prov_egypt_1',
        businessId: currentBusiness.id,
        branchId: effectiveBranchId,
        name: name.trim(),
        phone: phone.trim(),
        licenseInfo: licenseInfo.trim() || `رخصة مهنية ${licenseCategory}`,
        experienceYears: Math.max(0, parseInt(experienceYears) || 0),
        active: status !== 'inactive',
        status,
        notes: notes.trim() || undefined,
        // V2 Extensions
        employeeId: driverTopology === 'employee' ? employeeId : undefined,
        isExternalChauffeur: driverTopology === 'external',
        licenseCategory,
        licenseExpiryDate,
        payoutBasis,
        defaultTripCompensationRate: Math.max(0, parseFloat(defaultTripCompensationRate) || 0),
        totalTripsCompleted: driver?.totalTripsCompleted || 0,
        createdAt: driver?.createdAt || new Date().toISOString(),
      };

      carStorage.saveDriver(driverData);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'حدث خطأ أثناء حفظ بيانات السائق');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={driver ? 'تعديل بيانات السائق والكابتن (V2)' : 'إضافة سائق زفاف جديد للطاقم (V2)'}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl font-medium flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {/* Driver Topology Selector */}
        <div className="p-3 bg-purple-50/60 rounded-xl border border-purple-200 space-y-2">
          <label className="text-xs font-bold text-[#582F8E] block">نوع التعاقد وهيكل السائق في المنظومة:</label>
          <div className="grid grid-cols-2 gap-2">
            <label
              className={`flex items-center gap-2 p-2 rounded-lg border text-xs font-bold cursor-pointer transition-all ${
                driverTopology === 'employee'
                  ? 'bg-[#582F8E] text-white border-[#582F8E]'
                  : 'bg-white text-[#1E293B] border-[#CBD5E1]'
              }`}
            >
              <input
                type="radio"
                name="topology"
                value="employee"
                checked={driverTopology === 'employee'}
                onChange={() => setDriverTopology('employee')}
                className="sr-only"
              />
              <UserCheck className="w-4 h-4 shrink-0" />
              <span>موظف مثبت (Core Employee)</span>
            </label>

            <label
              className={`flex items-center gap-2 p-2 rounded-lg border text-xs font-bold cursor-pointer transition-all ${
                driverTopology === 'external'
                  ? 'bg-[#582F8E] text-white border-[#582F8E]'
                  : 'bg-white text-[#1E293B] border-[#CBD5E1]'
              }`}
            >
              <input
                type="radio"
                name="topology"
                value="external"
                checked={driverTopology === 'external'}
                onChange={() => setDriverTopology('external')}
                className="sr-only"
              />
              <Shield className="w-4 h-4 shrink-0" />
              <span>كابتن فريلانسر / باليومية</span>
            </label>
          </div>
        </div>

        {driverTopology === 'employee' ? (
          <div>
            <Select
              label="اختر الموظف من سجل العاملين بالشركة *"
              value={employeeId}
              onChange={(e) => handleEmployeeChange(e.target.value)}
              options={employees.map((e) => ({
                value: e.id,
                label: `${e.name} (${e.phone}) - [${e.role}] - حالة: ${e.status === 'active' ? 'نشط' : e.status}`,
              }))}
              required
            />
            <p className="text-[11px] text-[#64748B] mt-1">
              يتم استيراد الاسم ورقم الهاتف والفرع تلقائياً من سجل الموظف الأساسي دون إنشاء تكرار في قاعدة البيانات.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Input
              label="اسم السائق الثلاثي *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: الكابتن محمد رجب"
              required
            />
            <Input
              label="رقم الهاتف والتواصل *"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+20 100 000 0000"
              required
            />
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Select
            label="درجة رخصة القيادة المرورية *"
            value={licenseCategory}
            onChange={(e) => setLicenseCategory(e.target.value as LicenseCategory)}
            options={[
              { value: 'first_class', label: 'رخصة مهنية درجة أولى (VIP)' },
              { value: 'second_class', label: 'رخصة مهنية درجة ثانية' },
              { value: 'third_class', label: 'رخصة مهنية درجة ثالثة' },
              { value: 'private', label: 'رخصة قيادة خاصة' },
            ]}
          />
          <Input
            label="تاريخ انتهاء سريان الرخصة *"
            type="date"
            value={licenseExpiryDate}
            onChange={(e) => setLicenseExpiryDate(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Input
            label="سنوات الخبرة *"
            type="number"
            value={experienceYears}
            onChange={(e) => setExperienceYears(e.target.value)}
            min="0"
            required
          />

          <Select
            label="طريقة احتساب المستحقات *"
            value={payoutBasis}
            onChange={(e) => setPayoutBasis(e.target.value as DriverPayoutBasis)}
            options={[
              { value: 'per_trip', label: 'عمولة / أجر لكل مشوار' },
              { value: 'monthly_salary', label: 'راتب شهري مثبت' },
              { value: 'hourly', label: 'أجر بالساعة الإضافية' },
            ]}
          />

          <Input
            label={`مكافأة المشوار الافتراضية (${currency})`}
            type="number"
            value={defaultTripCompensationRate}
            onChange={(e) => setDefaultTripCompensationRate(e.target.value)}
            min="0"
          />
        </div>

        <Select
          label="حالة السائق الحالية *"
          value={status}
          onChange={(e) => setStatus(e.target.value as DriverStatus)}
          options={[
            { value: 'available', label: 'جاهز ومتاح للرحلات' },
            { value: 'busy', label: 'في مشوار زفاف حالياً' },
            { value: 'off_duty', label: 'في إجازة رسمية' },
            { value: 'inactive', label: 'غير نشط' },
          ]}
        />

        <Textarea
          label="ملاحظات وتوجيهات خاصة بالسائق"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="خبرة قيادة السيارات الفينتاج، الطرق السريعة، الالتزام بالبدلة الكاملة..."
          rows={2}
        />

        <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
          <Button variant="secondary" type="button" onClick={onClose}>
            إلغاء
          </Button>
          <Button variant="primary" type="submit" className="bg-[#582F8E] hover:bg-[#6B3BA7] text-white font-bold">
            {driver ? 'حفظ التعديلات' : 'تسجيل السائق بالطاقم'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
