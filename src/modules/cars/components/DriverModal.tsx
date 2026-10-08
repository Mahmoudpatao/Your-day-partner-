import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { Driver, DriverStatus } from '../types';
import { carStorage } from '../services/carStorage';
import { useAuth } from '../../../context/AuthContext';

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
  const { currentBusiness, currentBranchId } = useAuth();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [licenseInfo, setLicenseInfo] = useState('');
  const [experienceYears, setExperienceYears] = useState('10');
  const [status, setStatus] = useState<DriverStatus>('available');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (driver) {
      setName(driver.name);
      setPhone(driver.phone);
      setLicenseInfo(driver.licenseInfo);
      setExperienceYears(String(driver.experienceYears));
      setStatus(driver.status);
      setNotes(driver.notes || '');
    } else {
      setName('');
      setPhone('');
      setLicenseInfo('رخصة قيادة مهنية درجة أولى سارية');
      setExperienceYears('8');
      setStatus('available');
      setNotes('');
    }
    setError(null);
  }, [driver, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      if (!name.trim() || !phone.trim()) {
        setError('يرجى إدخال اسم السائق ورقم الهاتف.');
        return;
      }

      const driverData: Driver = {
        id: driver ? driver.id : `drv_${Date.now()}`,
        providerId: driver?.providerId || 'prov_egypt_1',
        businessId: currentBusiness?.id || 'biz_cars_1',
        branchId: currentBranchId !== 'all' ? currentBranchId : (driver?.branchId || 'br_cars_cairo'),
        name: name.trim(),
        phone: phone.trim(),
        licenseInfo: licenseInfo.trim(),
        experienceYears: Math.max(0, parseInt(experienceYears) || 0),
        active: status !== 'inactive',
        status,
        notes: notes.trim() || undefined,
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
      title={driver ? 'تعديل بيانات السائق' : 'إضافة سائق زفاف جديد للطاقم'}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl font-medium">
            {error}
          </div>
        )}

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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label="بيانات الرخصة المرورية *"
            value={licenseInfo}
            onChange={(e) => setLicenseInfo(e.target.value)}
            placeholder="مثال: رخصة مهنية درجة أولى"
            required
          />
          <Input
            label="سنوات الخبرة *"
            type="number"
            value={experienceYears}
            onChange={(e) => setExperienceYears(e.target.value)}
            min="0"
            required
          />
        </div>

        <Select
          label="حالة السائق الحالية *"
          value={status}
          onChange={(e) => setStatus(e.target.value as DriverStatus)}
          options={[
            { value: 'available', label: 'متاح للرحلات والمشاوير' },
            { value: 'busy', label: 'في مشوار زفاف حالياً' },
            { value: 'off_duty', label: 'في إجازة رسمية' },
            { value: 'inactive', label: 'غير نشط' },
          ]}
        />

        <Textarea
          label="ملاحظات وخبرات السائق"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="خبرة القيادة الكلاسيكية، مناطق ومعرفة الطرق، الزي الرسمي..."
          rows={3}
        />

        <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
          <Button variant="secondary" type="button" onClick={onClose}>
            إلغاء
          </Button>
          <Button variant="primary" type="submit">
            {driver ? 'حفظ التعديلات' : 'إضافة السائق'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
