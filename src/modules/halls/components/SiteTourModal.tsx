import React, { useState } from 'react';
import { Calendar, Clock, UserCheck, MessageSquare } from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { Input, Textarea, Select } from '../../../components/common/FormInputs';
import { HallLead, HallTour, TourStatus } from '../types/v2';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';

interface SiteTourModalProps {
  isOpen: boolean;
  onClose: () => void;
  lead: HallLead;
  onSaveTour: (tour: HallTour) => void;
}

export const SiteTourModal: React.FC<SiteTourModalProps> = ({
  isOpen,
  onClose,
  lead,
  onSaveTour,
}) => {
  const { currentBusiness } = useAuth();
  const employees = storage.getEmployees(currentBusiness?.id);

  const [tourDate, setTourDate] = useState(new Date().toISOString().slice(0, 10));
  const [tourTime, setTourTime] = useState('18:00');
  const [hostEmployeeId, setHostEmployeeId] = useState(employees[0]?.id || 'emp_halls_1');
  const [status, setStatus] = useState<TourStatus>('scheduled');
  const [customerFeedback, setCustomerFeedback] = useState('');
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newTour: HallTour = {
      id: 'tour_' + Date.now(),
      leadId: lead.id,
      tourDate,
      tourTime,
      hostEmployeeId,
      status,
      customerFeedback: customerFeedback || undefined,
      notes: notes || undefined,
      createdAt: new Date().toISOString(),
    };

    onSaveTour(newTour);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`جدولة معاينة ميدانية للقاعة • ${lead.customerName}`}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="bg-purple-50/60 p-3 rounded-[12px] border border-purple-100 text-xs text-[#582F8E] space-y-1">
          <p className="font-bold">معلومات العميل المحتمل:</p>
          <p>الهاتف: {lead.phone} • الحضور المتوقع: {lead.estimatedGuests} فرد • التاريخ المفضل: {lead.preferredDate || 'غير محدد'}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label="تاريخ الزيارة المعاينة *"
            type="date"
            value={tourDate}
            onChange={(e) => setTourDate(e.target.value)}
            required
          />
          <Input
            label="وقت المعاينة *"
            type="time"
            value={tourTime}
            onChange={(e) => setTourTime(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Select
            label="الموظف المسؤول عن الجولة"
            value={hostEmployeeId}
            onChange={(e) => setHostEmployeeId(e.target.value)}
            options={employees.map((emp) => ({
              value: emp.id,
              label: `${emp.name} (${emp.role})`,
            }))}
          />
          <Select
            label="حالة الجولة"
            value={status}
            onChange={(e) => setStatus(e.target.value as TourStatus)}
            options={[
              { value: 'scheduled', label: 'مجدولة ومؤكدة (Scheduled)' },
              { value: 'completed', label: 'تمت الزيارة بنجاح (Completed)' },
              { value: 'cancelled', label: 'ملغاة من العميل (Cancelled)' },
              { value: 'no_show', label: 'لم يحضر في الموعد (No Show)' },
            ]}
          />
        </div>

        <Textarea
          label="انطباع وملاحظات العميل بعد المعاينة"
          value={customerFeedback}
          onChange={(e) => setCustomerFeedback(e.target.value)}
          rows={2}
          placeholder="رأي العميل في ديكور القاعة، المسرح، المطبخ، استفسارات عن السعر..."
        />

        <Textarea
          label="ملاحظات المنسق الداخلي"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          placeholder="تجهيز ضيافة خاصة، إعداد عرض سعر لاحق..."
        />

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <Button variant="outline" type="button" onClick={onClose}>
            إلغاء
          </Button>
          <Button variant="primary" type="submit">
            حفظ موعد المعاينة
          </Button>
        </div>
      </form>
    </Modal>
  );
};
