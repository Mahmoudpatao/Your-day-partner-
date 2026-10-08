import React, { useState } from 'react';
import { Building2, Plus, Filter, Search, Sparkles } from 'lucide-react';
import { Hall } from '../types';
import { hallStorage } from '../services/hallStorage';
import { useAuth } from '../../../context/AuthContext';
import { Button } from '../../../components/common/Button';
import { HallCard } from '../components/HallCard';
import { HallModal } from '../components/HallModal';
import { HallBookingModal } from '../components/HallBookingModal';

interface HallsListViewProps {
  onNavigateToAvailability?: (hallId: string) => void;
}

export const HallsListView: React.FC<HallsListViewProps> = ({
  onNavigateToAvailability,
}) => {
  const { currentBusiness, currentBranchId, hasPermission } = useAuth();

  const [halls, setHalls] = useState<Hall[]>(() =>
    hallStorage.getHalls(currentBusiness?.id, currentBranchId)
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [hallToEdit, setHallToEdit] = useState<Hall | null>(null);

  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [bookingHall, setBookingHall] = useState<Hall | null>(null);

  const reloadData = () => {
    setHalls(hallStorage.getHalls(currentBusiness?.id, currentBranchId));
  };

  React.useEffect(() => {
    reloadData();
  }, [currentBusiness?.id, currentBranchId]);

  const handleSaveHall = (hall: Hall) => {
    if (hallToEdit && !hasPermission('hall.edit')) return;
    if (!hallToEdit && !hasPermission('hall.create')) return;
    hallStorage.saveHall(hall);
    reloadData();
  };

  const handleEdit = (hall: Hall) => {
    if (!hasPermission('hall.edit')) return;
    setHallToEdit(hall);
    setIsModalOpen(true);
  };

  const handleBook = (hall: Hall) => {
    if (!hasPermission('hall.manage_bookings') && !hasPermission('manage_bookings')) return;
    setBookingHall(hall);
    setIsBookingModalOpen(true);
  };

  const filteredHalls = halls.filter((h) => {
    const matchesSearch =
      h.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      h.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
      h.code.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = typeFilter === 'all' || h.hallType === typeFilter;
    return matchesSearch && matchesType;
  });

  const canCreate = hasPermission('hall.create');

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#1E293B] flex items-center gap-2">
            <Building2 className="w-5 h-5 text-[#582F8E]" />
            إدارة قاعات الزفاف والمناسبات
          </h2>
          <p className="text-xs text-[#64748B]">
            سجل القاعات، السعة الاستيعابية، التجهيزات المسرحية، وحالات التوفر
          </p>
        </div>

        {canCreate && (
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => {
              setHallToEdit(null);
              setIsModalOpen(true);
            }}
          >
            إضافة قاعة جديدة
          </Button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3.5 rounded-[14px] border border-[#E2E8F0] shadow-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute start-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="البحث باسم القاعة، الكود، أو المنطقة..."
            className="w-full text-xs ps-9 pe-3 py-2 rounded-[8px] border border-[#E2E8F0] bg-slate-50 focus:bg-white text-[#1E293B]"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="text-xs border border-[#E2E8F0] rounded-[8px] px-3 py-2 bg-slate-50 text-[#1E293B] font-medium"
          >
            <option value="all">جميع أنواع القاعات</option>
            <option value="ballroom">قاعات ملكية (Ballroom)</option>
            <option value="wedding_hall">قاعات زفاف كلاسيك</option>
            <option value="garden">حدائق وقصور مفتوحة</option>
            <option value="open_air">أفراح بالهواء الطلق</option>
            <option value="hotel_hall">قاعات فندقية</option>
            <option value="rooftop">رووف بانورامي</option>
          </select>
        </div>
      </div>

      {/* Halls Grid */}
      {filteredHalls.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredHalls.map((hall) => (
            <HallCard
              key={hall.id}
              hall={hall}
              onEdit={handleEdit}
              onBook={handleBook}
              onViewAvailability={(h) => {
                if (onNavigateToAvailability) {
                  onNavigateToAvailability(h.id);
                }
              }}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-[16px] border border-[#E2E8F0] p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-purple-50 text-[#582F8E] flex items-center justify-center mx-auto">
            <Building2 className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-[#1E293B]">لم يتم العثور على قاعات مطابقة</h3>
          <p className="text-xs text-[#64748B] max-w-sm mx-auto">
            جرّب تغيير خيارات البحث أو الفلترة أو أضف قاعة جديدة للفرع الحالي
          </p>
        </div>
      )}

      {/* Hall Modal */}
      <HallModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        hallToEdit={hallToEdit}
        onSave={handleSaveHall}
      />

      {/* Hall Booking Modal */}
      <HallBookingModal
        isOpen={isBookingModalOpen}
        onClose={() => setIsBookingModalOpen(false)}
        preselectedHall={bookingHall}
      />
    </div>
  );
};
