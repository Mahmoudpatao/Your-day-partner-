import React, { useState } from 'react';
import { Users, Phone, Mail, Calendar, DollarSign, Sparkles } from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { Input, Textarea, Select } from '../../../components/common/FormInputs';
import { HallLead, LeadSource, LeadStatus } from '../types/v2';
import { hallStorage } from '../services/hallStorage';
import { useAuth } from '../../../context/AuthContext';

interface LeadModalProps {
  isOpen: boolean;
  onClose: () => void;
  lead?: HallLead | null;
  onSave: (lead: HallLead) => void;
}

export const LeadModal: React.FC<LeadModalProps> = ({
  isOpen,
  onClose,
  lead,
  onSave,
}) => {
  const { currentBusiness, currentBranchId } = useAuth();
  const halls = hallStorage.getHalls(currentBusiness?.id, currentBranchId);

  const [customerName, setCustomerName] = useState(lead?.customerName || '');
  const [phone, setPhone] = useState(lead?.phone || '');
  const [email, setEmail] = useState(lead?.email || '');
  const [preferredDate, setPreferredDate] = useState(lead?.preferredDate || '');
  const [preferredHallId, setPreferredHallId] = useState(lead?.preferredHallId || halls[0]?.id || '');
  const [estimatedGuests, setEstimatedGuests] = useState(lead?.estimatedGuests?.toString() || '300');
  const [budget, setBudget] = useState(lead?.budget?.toString() || '120000');
  const [source, setSource] = useState<LeadSource>(lead?.source || 'walk_in');
  const [status, setStatus] = useState<LeadStatus>(lead?.status || 'new');
  const [notes, setNotes] = useState(lead?.notes || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName || !phone) return;

    const updatedLead: HallLead = {
      id: lead?.id || 'lead_' + Date.now(),
      businessId: currentBusiness?.id || 'biz_halls_baron',
      branchId: currentBranchId || 'branch_halls_cairo',
      customerId: lead?.customerId,
      customerName,
      phone,
      email: email || undefined,
      preferredDate: preferredDate || undefined,
      preferredHallId: preferredHallId || undefined,
      estimatedGuests: parseInt(estimatedGuests) || 250,
      budget: budget ? parseFloat(budget) : undefined,
      source,
      status,
      tours: lead?.tours || [],
      notes: notes || undefined,
      convertedBookingId: lead?.convertedBookingId,
      createdAt: lead?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    onSave(updatedLead);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={lead ? 'تعديل بيانات العميل المحتمل' : 'تسجيل استفسار / عميل محتمل جديد'}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label="اسم العميل / العريس *"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            required
            placeholder="مثال: أحمد محمود النجار"
          />
          <Input
            label="رقم الهاتف للتواصل *"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
            placeholder="010XXXXXXXX"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label="البريد الإلكتروني (اختياري)"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="example@mail.com"
          />
          <Input
            label="تاريخ المناسبة المقترح"
            type="date"
            value={preferredDate}
            onChange={(e) => setPreferredDate(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Select
            label="القاعة المفضلة"
            value={preferredHallId}
            onChange={(e) => setPreferredHallId(e.target.value)}
            options={[
              { value: '', label: 'أي قاعة متاحة' },
              ...halls.map((h) => ({ value: h.id, label: h.name })),
            ]}
          />
          <Input
            label="العدد المتوقع للمدعوين"
            type="number"
            value={estimatedGuests}
            onChange={(e) => setEstimatedGuests(e.target.value)}
            min="50"
            max="1500"
          />
          <Input
            label="الميزانية التقديرية (ج.م)"
            type="number"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            step="5000"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Select
            label="مصدر الاستفسار"
            value={source}
            onChange={(e) => setSource(e.target.value as LeadSource)}
            options={[
              { value: 'walk_in', label: 'زيارة مباشرة للقاعة (Walk-in)' },
              { value: 'phone', label: 'اتصال هاتفي' },
              { value: 'instagram', label: 'إنستجرام (Instagram)' },
              { value: 'facebook', label: 'فيسبوك (Facebook)' },
              { value: 'referral', label: 'توصية وترشيح عائلي (Referral)' },
              { value: 'other', label: 'مصدر آخر' },
            ]}
          />
          <Select
            label="حالة الاستفسار الحالية"
            value={status}
            onChange={(e) => setStatus(e.target.value as LeadStatus)}
            options={[
              { value: 'new', label: 'استفسار جديد (New)' },
              { value: 'contacted', label: 'تم التواصل والمتابعة (Contacted)' },
              { value: 'tour_scheduled', label: 'موعد معاينة مجدول (Tour Scheduled)' },
              { value: 'proposal_sent', label: 'تم إرسال عرض سعر (Proposal Sent)' },
              { value: 'converted', label: 'تم التحويل لحجز مؤكد (Converted)' },
              { value: 'lost', label: 'ملغي / غير مهتم (Lost)' },
            ]}
          />
        </div>

        <Textarea
          label="ملاحظات ومتطلبات خاصة للعميل"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          placeholder="تفاصيل إضافية مثل طلب قائمة طعام خاصة، فقرات زفة محددة، أو مرونة في التواريخ..."
        />

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <Button variant="outline" type="button" onClick={onClose}>
            إلغاء
          </Button>
          <Button variant="primary" type="submit">
            {lead ? 'حفظ التعديلات' : 'تسجيل الاستفسار'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
