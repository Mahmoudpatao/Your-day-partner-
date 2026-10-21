import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { DJLead, DJLeadStatus, DJLeadSource } from '../types/v2';
import { djV2Storage } from '../services/djV2Storage';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { UserPlus, Calendar, Phone, DollarSign, MapPin, Tag } from 'lucide-react';

interface DJLeadModalProps {
  isOpen: boolean;
  onClose: () => void;
  leadToEdit?: DJLead | null;
  onSaved: () => void;
  onConvertToBooking?: (lead: DJLead) => void;
}

export const DJLeadModal: React.FC<DJLeadModalProps> = ({
  isOpen,
  onClose,
  leadToEdit,
  onSaved,
  onConvertToBooking,
}) => {
  const { currentBusiness, currentBranchId, currentProvider, currency } = useAuth();
  const businessId = currentBusiness?.id;
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [eventType, setEventType] = useState<DJLead['eventType']>('wedding');
  const [eventDate, setEventDate] = useState('');
  const [venue, setVenue] = useState('');
  const [guestCount, setGuestCount] = useState('250');
  const [estimatedBudget, setEstimatedBudget] = useState('25000');
  const [source, setSource] = useState<DJLeadSource>('social_media');
  const [status, setStatus] = useState<DJLeadStatus>('lead');
  const [notes, setNotes] = useState('');
  const [nextFollowUpDate, setNextFollowUpDate] = useState('');
  const [assignedEmployeeId, setAssignedEmployeeId] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const employees = businessId ? storage.getEmployees(businessId, branchId) : [];

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      if (leadToEdit) {
        setClientName(leadToEdit.clientName);
        setClientPhone(leadToEdit.clientPhone);
        setClientEmail(leadToEdit.clientEmail || '');
        setEventType(leadToEdit.eventType);
        setEventDate(leadToEdit.eventDate || '');
        setVenue(leadToEdit.venue || '');
        setGuestCount(String(leadToEdit.guestCount || 250));
        setEstimatedBudget(String(leadToEdit.estimatedBudget || 25000));
        setSource(leadToEdit.source);
        setStatus(leadToEdit.status);
        setNotes(leadToEdit.notes || '');
        setNextFollowUpDate(leadToEdit.nextFollowUpDate || '');
        setAssignedEmployeeId(leadToEdit.assignedEmployeeId || '');
      } else {
        setClientName('');
        setClientPhone('');
        setClientEmail('');
        setEventType('wedding');
        setEventDate('');
        setVenue('');
        setGuestCount('250');
        setEstimatedBudget('25000');
        setSource('social_media');
        setStatus('lead');
        setNotes('');
        setNextFollowUpDate('');
        setAssignedEmployeeId(employees[0]?.id || '');
      }
    }
  }, [isOpen, leadToEdit]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!currentBusiness?.id || !currentProvider?.id) {
      setErrorMsg('سياق المنشأة والمزود غير متوفر.');
      return;
    }
    if (!clientName.trim()) {
      setErrorMsg('يرجى إدخال اسم العميل أو العريس.');
      return;
    }
    if (!clientPhone.trim()) {
      setErrorMsg('يرجى إدخال رقم الهاتف.');
      return;
    }

    try {
      const cleanLead: DJLead = {
        id: leadToEdit?.id || `lead_dj_${Date.now()}`,
        providerId: currentProvider.id,
        businessId: currentBusiness.id,
        branchId: branchId || currentBranchId,
        clientName: clientName.trim(),
        clientPhone: clientPhone.trim(),
        clientEmail: clientEmail.trim() || undefined,
        eventType,
        eventDate: eventDate || undefined,
        venue: venue.trim() || undefined,
        guestCount: Number(guestCount) || undefined,
        estimatedBudget: Number(estimatedBudget) || undefined,
        source,
        status,
        notes: notes.trim() || undefined,
        nextFollowUpDate: nextFollowUpDate || undefined,
        assignedEmployeeId: assignedEmployeeId || undefined,
        convertedCustomerId: leadToEdit?.convertedCustomerId,
        convertedBookingId: leadToEdit?.convertedBookingId,
        createdAt: leadToEdit?.createdAt || new Date().toISOString(),
      };

      djV2Storage.saveLead(cleanLead);
      onSaved();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'حدث خطأ أثناء حفظ طلب العميل.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={leadToEdit ? 'تعديل بيانات طلب العميل (DJ Lead)' : 'تسجيل طلب عريس / حفل جديد'}
      maxWidth="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs text-[#1E293B]">
        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 font-semibold">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="اسم العميل أو العريس *"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="مثال: أحمد عبد الله"
            required
          />
          <Input
            label="رقم الهاتف للتواصل *"
            value={clientPhone}
            onChange={(e) => setClientPhone(e.target.value)}
            placeholder="01012345678"
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="البريد الإلكتروني (اختياري)"
            type="email"
            value={clientEmail}
            onChange={(e) => setClientEmail(e.target.value)}
            placeholder="client@example.com"
          />
          <Select
            label="نوع الفعالية *"
            value={eventType}
            onChange={(e) => setEventType(e.target.value as DJLead['eventType'])}
            options={[
              { value: 'wedding', label: 'حفل زفاف (Wedding)' },
              { value: 'engagement', label: 'حفل خطوبة (Engagement)' },
              { value: 'private_party', label: 'حفل خاص / عيد ميلاد' },
              { value: 'corporate', label: 'فعالية شركات ومؤتمرات' },
              { value: 'festival', label: 'مهرجان أو حفل جماهيري' },
            ]}
          />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Input
            label="تاريخ المناسبة المقترح"
            type="date"
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
          />
          <Input
            label="موقع أو قاعة الفرح"
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            placeholder="فندق ماريوت الزمالك"
          />
          <Input
            label="عدد الضيوف المتوقع"
            type="number"
            value={guestCount}
            onChange={(e) => setGuestCount(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Input
            label={`الميزانية التقديرية (${currency || 'ج.م'})`}
            type="number"
            value={estimatedBudget}
            onChange={(e) => setEstimatedBudget(e.target.value)}
          />
          <Select
            label="مصدر الطلب *"
            value={source}
            onChange={(e) => setSource(e.target.value as DJLeadSource)}
            options={[
              { value: 'social_media', label: 'سوشيال ميديا (انستغرام/تيك توك)' },
              { value: 'referral', label: 'ترشيح من عميل سابق' },
              { value: 'walk_in', label: 'زيارة مباشرة للمقر' },
              { value: 'wedding_fair', label: 'معرض الزفاف السنوي' },
              { value: 'direct_call', label: 'اتصال هاتفي مباشر' },
              { value: 'website', label: 'الموقع الإلكتروني' },
              { value: 'other', label: 'مصدر آخر' },
            ]}
          />
          <Select
            label="مرحلة المبيعات (Pipeline) *"
            value={status}
            onChange={(e) => setStatus(e.target.value as DJLeadStatus)}
            options={[
              { value: 'lead', label: 'طلب جديد (Lead)' },
              { value: 'contacted', label: 'تم التواصل الأولي' },
              { value: 'consultation', label: 'جلسة استماع وتنسيق' },
              { value: 'quotation', label: 'تم إرسال عرض الأسعار' },
              { value: 'negotiation', label: 'قيد التفاوض والمراجعة' },
              { value: 'confirmed', label: 'تم التعاقد والتأكيد' },
              { value: 'completed', label: 'تم إحياء الحفل بنجاح' },
              { value: 'lost', label: 'ملغي / اعتذر العميل' },
            ]}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="تاريخ المتابعة القادمة"
            type="date"
            value={nextFollowUpDate}
            onChange={(e) => setNextFollowUpDate(e.target.value)}
          />
          <Select
            label="مسؤول المتابعة من الفريق"
            value={assignedEmployeeId}
            onChange={(e) => setAssignedEmployeeId(e.target.value)}
            options={[
              { value: '', label: 'بدون تعيين حالياً' },
              ...employees.map((emp) => ({ value: emp.id, label: emp.name })),
            ]}
          />
        </div>

        <Textarea
          label="ملاحظات العميل والتفضيلات الخاصة"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          placeholder="تفاصيل عن نوع الموسيقى، فقرات خاصة، شاشات عرض، إلخ..."
        />

        <div className="flex items-center justify-between pt-4 border-t border-[#E2E8F0]">
          {leadToEdit && status !== 'confirmed' && onConvertToBooking ? (
            <Button
              type="button"
              variant="outline"
              className="text-[#582F8E] border-[#582F8E] hover:bg-[#F3EAFA]"
              onClick={() => {
                onClose();
                onConvertToBooking(leadToEdit);
              }}
            >
              تحويل الطلب لحجز رسمي Core Booking
            </Button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              إلغاء
            </Button>
            <Button type="submit" variant="primary">
              {leadToEdit ? 'حفظ التعديلات' : 'تسجيل الطلب'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
