import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { Barber, BarberRole, BarberStatus } from '../types';
import { barberStorage } from '../services/barberStorage';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';

interface BarberModalProps {
  isOpen: boolean;
  onClose: () => void;
  barber?: Barber | null;
  onSuccess: () => void;
}

export const BarberModal: React.FC<BarberModalProps> = ({
  isOpen,
  onClose,
  barber,
  onSuccess,
}) => {
  const { currentBusiness, currentBranchId, currentUser } = useAuth();
  const branches = storage.getBranches(currentBusiness?.id);

  const [name, setName] = useState('');
  const [roleTitle, setRoleTitle] = useState<BarberRole>('senior_barber');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [branchId, setBranchId] = useState('');
  const [chairNumber, setChairNumber] = useState('1');
  const [experienceYears, setExperienceYears] = useState('5');
  const [rating, setRating] = useState('4.9');
  const [status, setStatus] = useState<BarberStatus>('available');
  const [commissionRate, setCommissionRate] = useState('25');
  const [specialtiesText, setSpecialtiesText] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('22:00');
  const [breakStart, setBreakStart] = useState('15:00');
  const [breakEnd, setBreakEnd] = useState('16:00');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (barber) {
      setName(barber.name);
      setRoleTitle(barber.roleTitle);
      setPhone(barber.phone);
      setEmail(barber.email);
      setBranchId(barber.branchId || (branches[0]?.id || ''));
      setChairNumber(String(barber.chairNumber || 1));
      setExperienceYears(String(barber.experienceYears));
      setRating(String(barber.rating));
      setStatus(barber.status);
      setCommissionRate(String(barber.commissionRate || 25));
      setSpecialtiesText((barber.specialties || []).join('، '));
      setBio(barber.bio || '');
      setAvatarUrl(barber.avatarUrl || '');
      setStartTime(barber.workingHours?.startTime || '10:00');
      setEndTime(barber.workingHours?.endTime || '22:00');
      setBreakStart(barber.workingHours?.breakStart || '15:00');
      setBreakEnd(barber.workingHours?.breakEnd || '16:00');
    } else {
      setName('');
      setRoleTitle('senior_barber');
      setPhone('+20 1');
      setEmail('');
      setBranchId(currentBranchId !== 'all' ? currentBranchId : (branches[0]?.id || 'br_barber_tagamoa'));
      setChairNumber('1');
      setExperienceYears('5');
      setRating('4.9');
      setStatus('available');
      setCommissionRate('25');
      setSpecialtiesText('باقات تجهيز العريس، قص وتصفيف كلاسيكي، تهذيب اللحية بالبخار');
      setBio('');
      setAvatarUrl('https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80');
      setStartTime('10:00');
      setEndTime('22:00');
      setBreakStart('15:00');
      setBreakEnd('16:00');
    }
    setError(null);
  }, [barber, isOpen, branches, currentBranchId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      if (!name.trim() || !phone.trim()) {
        setError('يرجى إدخال اسم الحلاق ورقم الهاتف.');
        return;
      }

      const specialties = specialtiesText
        .split(/[،,]/)
        .map((s) => s.trim())
        .filter(Boolean);

      const payload: Barber = {
        id: barber ? barber.id : `barb_${Date.now()}`,
        providerId: currentBusiness?.providerId || 'prov_egypt_1',
        businessId: currentBusiness?.id || 'biz_barber_1',
        branchId: branchId || branches[0]?.id || 'br_barber_tagamoa',
        name: name.trim(),
        roleTitle,
        phone: phone.trim(),
        email: email.trim() || `${name.trim().toLowerCase().replace(/\s+/g, '')}@laylatelomr.eg`,
        bio: bio.trim(),
        specialties,
        experienceYears: Number(experienceYears) || 0,
        rating: Number(rating) || 5.0,
        reviewCount: barber ? barber.reviewCount : 0,
        avatarUrl: avatarUrl || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
        chairNumber: Number(chairNumber) || 1,
        workingHours: {
          startTime,
          endTime,
          breakStart,
          breakEnd,
        },
        commissionRate: Number(commissionRate) || 0,
        active: true,
        status,
        createdAt: barber ? barber.createdAt : new Date().toISOString(),
      };

      barberStorage.saveBarber(payload, currentUser?.id);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'حدث خطأ أثناء حفظ بيانات الحلاق.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={barber ? 'تعديل بيانات الحلاق / مصفف الشعر' : 'إضافة حلاق أو مصفف شعر جديد'}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-right" dir="rtl">
        {error && (
          <div className="p-3 text-sm bg-rose-50 text-rose-700 border border-rose-200 rounded-lg">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="اسم الحلاق / المصفف *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثال: طارق رضوان"
            required
          />

          <Select
            label="المستوى الوظيفي / الدور *"
            value={roleTitle}
            onChange={(e) => setRoleTitle(e.target.value as BarberRole)}
            options={[
              { value: 'master_barber', label: 'كبير مصممي إطلالات العرسان (Master Barber)' },
              { value: 'senior_barber', label: 'حلاق أول (Senior Barber)' },
              { value: 'barber', label: 'حلاق محترف (Barber)' },
              { value: 'assistant', label: 'مساعد تجهيز وغسيل (Apprentice / Assistant)' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="رقم الهاتف والتواصل *"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+20 100 ..."
            required
          />

          <Input
            label="البريد الإلكتروني"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="barber@laylatelomr.eg"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Select
            label="الفرع المخصص *"
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            options={branches.map((b) => ({
              value: b.id,
              label: `${b.name} (${b.city})`,
            }))}
          />

          <Input
            label="رقم الكرسي / المحطة"
            type="number"
            min="1"
            value={chairNumber}
            onChange={(e) => setChairNumber(e.target.value)}
          />

          <Select
            label="الحالة الحالية *"
            value={status}
            onChange={(e) => setStatus(e.target.value as BarberStatus)}
            options={[
              { value: 'available', label: 'متاح لاستقبال المواعيد (Available)' },
              { value: 'busy', label: 'مشغول بجلسة حلاقة (Busy)' },
              { value: 'break', label: 'في استراحة رسمية (Break)' },
              { value: 'off_duty', label: 'خارج أوقات العمل (Off Duty)' },
              { value: 'leave', label: 'في إجازة رسمية (On Leave)' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            label="سنوات الخبرة"
            type="number"
            min="0"
            value={experienceYears}
            onChange={(e) => setExperienceYears(e.target.value)}
          />

          <Input
            label="التقييم (من 5.0)"
            type="number"
            step="0.1"
            min="1"
            max="5"
            value={rating}
            onChange={(e) => setRating(e.target.value)}
          />

          <Input
            label="نسبة العمولة (%)"
            type="number"
            min="0"
            max="100"
            value={commissionRate}
            onChange={(e) => setCommissionRate(e.target.value)}
            placeholder="25"
          />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
          <Input
            label="بدء العمل"
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
          />
          <Input
            label="نهاية العمل"
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
          />
          <Input
            label="بدء الاستراحة"
            type="time"
            value={breakStart}
            onChange={(e) => setBreakStart(e.target.value)}
          />
          <Input
            label="نهاية الاستراحة"
            type="time"
            value={breakEnd}
            onChange={(e) => setBreakEnd(e.target.value)}
          />
        </div>

        <Input
          label="التخصصات والمهارات (مفصولة بفواصل)"
          value={specialtiesText}
          onChange={(e) => setSpecialtiesText(e.target.value)}
          placeholder="باقات عرسان، تدريج فيد، حلاقة بالمناشف الساخنة، هايدرافيشل"
        />

        <Input
          label="رابط صورة الملف الشخصي"
          value={avatarUrl}
          onChange={(e) => setAvatarUrl(e.target.value)}
          placeholder="https://images.unsplash.com/..."
        />

        <Textarea
          label="نبذة تعريفية مختصرة"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          rows={2}
          placeholder="اكتب نبذة عن مهارات الحلاق وإنجازاته في تجهيز العرسان..."
        />

        <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary">
            {barber ? 'حفظ التعديلات' : 'إضافة الحلاق'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
