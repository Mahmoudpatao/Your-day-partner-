import React from 'react';
import {
  Building2,
  MapPin,
  Users,
  CheckCircle2,
  Calendar,
  Sparkles,
  Edit2,
  Eye,
  Clock,
  AlertCircle,
  Wrench,
  XCircle,
} from 'lucide-react';
import { Hall, HallStatus } from '../types';
import { useAuth } from '../../../context/AuthContext';
import { Button } from '../../../components/common/Button';

interface HallCardProps {
  hall: Hall;
  onEdit: (hall: Hall) => void;
  onBook: (hall: Hall) => void;
  onViewAvailability: (hall: Hall) => void;
}

export const HallCard: React.FC<HallCardProps> = ({
  hall,
  onEdit,
  onBook,
  onViewAvailability,
}) => {
  const { currency, hasPermission } = useAuth();

  const getStatusBadge = (status: HallStatus) => {
    switch (status) {
      case 'available':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-xs">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            متاحة للحجز
          </span>
        );
      case 'temporarily_unavailable':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 shadow-xs">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            غير متاحة مؤقتاً
          </span>
        );
      case 'maintenance':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-orange-50 text-orange-700 border border-orange-200 shadow-xs">
            <Wrench className="w-3.5 h-3.5 text-orange-600" />
            أعمال صيانة
          </span>
        );
      case 'closed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200 shadow-xs">
            <XCircle className="w-3.5 h-3.5 text-rose-600" />
            مغلقة
          </span>
        );
    }
  };

  const getHallTypeLabel = (type: string) => {
    const map: Record<string, string> = {
      wedding_hall: 'قاعة زفاف كلاسيك',
      ballroom: 'قاعة احتفالات ملكية (Ballroom)',
      open_air: 'أفراح في الهواء الطلق (Open Air)',
      garden: 'حديقة زفاف وقصر مفتوح',
      rooftop: 'رووف بانورامي',
      hotel_hall: 'قاعة فندقية VIP',
      event_venue: 'مجمع قاعات ومناسبات',
    };
    return map[type] || 'قاعة أفراح';
  };

  const canEdit = hasPermission('hall.edit');
  const canBook = hasPermission('hall.manage_bookings') || hasPermission('manage_bookings');

  return (
    <div className="bg-white rounded-[16px] border border-[#E2E8F0] shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col group">
      {/* Cover Image & Badges */}
      <div className="relative h-52 w-full overflow-hidden bg-slate-100">
        <img
          src={hall.coverImage}
          alt={hall.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />

        {/* Top Badges */}
        <div className="absolute top-3 inset-x-3 flex items-center justify-between z-10">
          <span className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-white/95 text-[#1E293B] backdrop-blur-xs shadow-xs">
            {getHallTypeLabel(hall.hallType)}
          </span>
          {getStatusBadge(hall.status)}
        </div>

        {/* Bottom Image Overlay Info */}
        <div className="absolute bottom-3 inset-x-3 text-white z-10">
          <div className="flex items-center gap-1.5 text-[11px] text-white/90">
            <MapPin className="w-3.5 h-3.5 text-purple-200 shrink-0" />
            <span className="truncate">{hall.city} • {hall.location}</span>
          </div>
          <h3 className="text-base font-extrabold text-white truncate drop-shadow-xs mt-0.5">
            {hall.name}
          </h3>
        </div>
      </div>

      {/* Body Content */}
      <div className="p-4 flex-1 flex flex-col justify-between space-y-3.5">
        {/* Capacity & Code */}
        <div className="flex items-center justify-between text-xs pb-3 border-b border-[#F1F5F9]">
          <div className="flex items-center gap-1.5 font-bold text-[#1E293B]">
            <Users className="w-4 h-4 text-[#582F8E]" />
            <span>السعة: {hall.capacity.toLocaleString()} ضيف</span>
            <span className="text-[11px] text-[#64748B] font-normal">
              ({hall.minCapacity} - {hall.maxCapacity})
            </span>
          </div>
          <span className="text-[10px] font-mono font-bold text-[#64748B] bg-slate-100 px-2 py-0.5 rounded">
            {hall.code}
          </span>
        </div>

        {/* Description snippet */}
        <p className="text-xs text-[#64748B] line-clamp-2 leading-relaxed">
          {hall.description}
        </p>

        {/* Amenities Pills */}
        <div className="space-y-1.5">
          <span className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider block">
            أبرز التجهيزات
          </span>
          <div className="flex flex-wrap gap-1">
            {hall.amenities.slice(0, 3).map((amenity, idx) => (
              <span
                key={idx}
                className="text-[10px] bg-[#F8FAFC] text-[#475569] border border-[#E2E8F0] px-2 py-0.5 rounded-[6px] truncate max-w-[200px]"
              >
                {amenity}
              </span>
            ))}
            {hall.amenities.length > 3 && (
              <span className="text-[10px] bg-[#F3EAFA] text-[#582F8E] font-bold px-1.5 py-0.5 rounded-[6px]">
                +{hall.amenities.length - 3}
              </span>
            )}
          </div>
        </div>

        {/* Price & Actions */}
        <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between gap-2 mt-auto">
          <div>
            <span className="text-[10px] text-[#64748B] block leading-none">سعر حجز القاعة يبدأ من</span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-base font-black text-[#582F8E]">
                {hall.pricing.basePrice.toLocaleString()}
              </span>
              <span className="text-[11px] font-bold text-[#64748B]">{currency}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => onViewAvailability(hall)}
              title="عرض جدول التوفر والتقويم"
              className="p-2 rounded-[10px] text-[#64748B] hover:text-[#582F8E] hover:bg-[#F3EAFA] transition-colors cursor-pointer border border-[#E2E8F0]"
            >
              <Calendar className="w-4 h-4" />
            </button>

            {canEdit && (
              <button
                onClick={() => onEdit(hall)}
                title="تعديل بيانات القاعة"
                className="p-2 rounded-[10px] text-[#64748B] hover:text-[#582F8E] hover:bg-[#F3EAFA] transition-colors cursor-pointer border border-[#E2E8F0]"
              >
                <Edit2 className="w-4 h-4" />
              </button>
            )}

            {canBook && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => onBook(hall)}
                disabled={hall.status !== 'available'}
              >
                حجز القاعة
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
