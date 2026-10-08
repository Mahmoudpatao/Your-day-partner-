import React, { useState } from 'react';
import { Calendar, Building2, Plus, Lock } from 'lucide-react';
import { Hall } from '../types';
import { hallStorage } from '../services/hallStorage';
import { useAuth } from '../../../context/AuthContext';
import { Button } from '../../../components/common/Button';
import { HallAvailabilityCalendar } from '../components/HallAvailabilityCalendar';
import { HallBookingModal } from '../components/HallBookingModal';

interface HallAvailabilityViewProps {
  initialHallId?: string;
}

export const HallAvailabilityView: React.FC<HallAvailabilityViewProps> = ({
  initialHallId,
}) => {
  const { currentBusiness, currentBranchId, hasPermission } = useAuth();
  const halls = hallStorage.getHalls(currentBusiness?.id, currentBranchId);

  const [selectedHall, setSelectedHall] = useState<Hall | null>(() => {
    if (initialHallId) {
      return halls.find((h) => h.id === initialHallId) || halls[0] || null;
    }
    return halls[0] || null;
  });

  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [bookingHall, setBookingHall] = useState<Hall | null>(null);

  const handleBookDate = (hall: Hall, dateStr: string) => {
    setBookingHall(hall);
    setIsBookingModalOpen(true);
  };

  const canBook = hasPermission('hall.manage_bookings') || hasPermission('manage_bookings');

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#1E293B] flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#582F8E]" />
            جدول التوفر وحجوزات القاعات (Hall Availability & Calendar)
          </h2>
          <p className="text-xs text-[#64748B]">
            استعراض المواعيد المتاحة، الحجوزات المؤكدة، منع التعارض التلقائي، وتجميد التواريخ
          </p>
        </div>

        {canBook && selectedHall && (
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => {
              setBookingHall(selectedHall);
              setIsBookingModalOpen(true);
            }}
          >
            حجز موعد بالقاعة
          </Button>
        )}
      </div>

      {halls.length > 0 ? (
        <HallAvailabilityCalendar
          halls={halls}
          selectedHallId={selectedHall?.id}
          onSelectHall={(id) => {
            const h = halls.find((item) => item.id === id) || null;
            setSelectedHall(h);
          }}
          onBookDate={handleBookDate}
        />
      ) : (
        <div className="bg-white rounded-[16px] border border-[#E2E8F0] p-12 text-center space-y-2">
          <Building2 className="w-8 h-8 text-[#582F8E] mx-auto" />
          <h3 className="text-sm font-bold text-[#1E293B]">لا توجد قاعات مسجلة في هذا الفرع</h3>
          <p className="text-xs text-[#64748B]">
            يرجى إضافة قاعات أولاً ليتم عرض جدول توفرها وتقويم مناسباتها.
          </p>
        </div>
      )}

      <HallBookingModal
        isOpen={isBookingModalOpen}
        onClose={() => setIsBookingModalOpen(false)}
        preselectedHall={bookingHall}
      />
    </div>
  );
};
