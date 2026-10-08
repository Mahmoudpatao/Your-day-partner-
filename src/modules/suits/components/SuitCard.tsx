import React from 'react';
import { Eye, Edit, Trash2, Tag, Sparkles, MapPin, Ruler, Briefcase } from 'lucide-react';
import { Suit, SuitCategory, SuitStatus } from '../types';
import { Button } from '../../../components/common/Button';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';

interface SuitCardProps {
  suit: Suit;
  onView: (suit: Suit) => void;
  onEdit?: (suit: Suit) => void;
  onDelete?: (suit: Suit) => void;
}

const CATEGORY_NAMES_AR: Record<SuitCategory, string> = {
  classic: 'كلاسيك راقي (Classic)',
  tuxedo: 'تاكسيدو سهرة ملكي (Tuxedo)',
  slim_fit: 'سليم فيت عصري (Slim Fit)',
  modern_fit: 'مودرن فيت (Modern Fit)',
  three_piece: 'ثلاث قطع مع صدرية (Three Piece)',
  double_breasted: 'دبل بريستيد كلاسيك (Double Breasted)',
  wedding: 'بدلة زفاف كوتور (Wedding Groom)',
  formal: 'رسمي فاخر (Formal Luxury)',
  evening: 'سهرة بلاك تاي (Evening Black Tie)',
};

const STATUS_CONFIG: Record<
  SuitStatus,
  { label: string; bg: string; text: string; dot: string }
> = {
  available: {
    label: 'متاح للحجز',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    dot: 'bg-emerald-500',
  },
  reserved: {
    label: 'محجوز لمناسبة',
    bg: 'bg-purple-50',
    text: 'text-purple-700',
    dot: 'bg-purple-500',
  },
  rented: {
    label: 'مؤجر حالياً',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    dot: 'bg-amber-500',
  },
  fitting: {
    label: 'في البروفة',
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    dot: 'bg-blue-500',
  },
  alteration: {
    label: 'قيد التعديل والخياطة',
    bg: 'bg-orange-50',
    text: 'text-orange-700',
    dot: 'bg-orange-500',
  },
  cleaning: {
    label: 'تنظيف جاف وتعقيم',
    bg: 'bg-cyan-50',
    text: 'text-cyan-700',
    dot: 'bg-cyan-500',
  },
  maintenance: {
    label: 'صيانة وترميم',
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    dot: 'bg-rose-500',
  },
  damaged: {
    label: 'تالف بانتظار الفحص',
    bg: 'bg-rose-100',
    text: 'text-rose-800',
    dot: 'bg-rose-600',
  },
  inactive: {
    label: 'مؤرشف',
    bg: 'bg-slate-100',
    text: 'text-slate-500',
    dot: 'bg-slate-400',
  },
};

export const SuitCard: React.FC<SuitCardProps> = ({
  suit,
  onView,
  onEdit,
  onDelete,
}) => {
  const { hasPermission, currency } = useAuth();
  const branches = storage.getBranches(suit.businessId);
  const branch = branches.find((b) => b.id === suit.branchId);

  const statusInfo = STATUS_CONFIG[suit.status] || STATUS_CONFIG.available;

  return (
    <div
      onClick={() => onView(suit)}
      className="bg-white rounded-[16px] border border-[#E2E8F0] overflow-hidden hover:shadow-md transition-all duration-200 cursor-pointer flex flex-col group"
    >
      {/* Cover Image & Badges */}
      <div className="relative h-64 bg-slate-100 overflow-hidden">
        <img
          src={suit.coverImage || 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=600&q=80'}
          alt={suit.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />

        {/* Top Badges */}
        <div className="absolute top-3 inset-x-3 flex items-center justify-between pointer-events-none">
          <span className="font-mono text-[11px] font-bold bg-black/60 text-white backdrop-blur-xs px-2.5 py-1 rounded-md">
            {suit.code}
          </span>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold backdrop-blur-xs bg-white/90 shadow-xs">
            <span className={`w-2 h-2 rounded-full ${statusInfo.dot}`} />
            <span className={statusInfo.text}>{statusInfo.label}</span>
          </div>
        </div>

        {/* Bottom Image Overlay Info */}
        <div className="absolute bottom-3 inset-x-3 pointer-events-none text-white">
          <span className="text-[11px] font-semibold text-purple-200 block">
            {CATEGORY_NAMES_AR[suit.category] || suit.category}
          </span>
          <h3 className="text-base font-bold truncate drop-shadow-xs">{suit.name}</h3>
        </div>
      </div>

      {/* Details Body */}
      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
        {/* Designer & Branch */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span className="flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-[#582F8E]" />
              <span className="font-medium text-[#1E293B]">{suit.designer}</span>
            </span>
            {branch && (
              <span className="flex items-center gap-1 text-[11px]">
                <MapPin className="w-3 h-3 text-[#64748B]" />
                <span>{branch.name}</span>
              </span>
            )}
          </div>
          <p className="text-xs text-[#64748B] line-clamp-2 leading-relaxed">
            {suit.fabric || suit.description}
          </p>
        </div>

        {/* Sizes & Colors */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[10px] text-[#64748B] flex items-center gap-1">
            <Ruler className="w-3 h-3" /> المقاسات:
          </span>
          {suit.standardSizes.map((s) => (
            <span
              key={s}
              className="text-[10px] font-mono font-bold bg-[#F8FAFC] border border-[#E2E8F0] px-1.5 py-0.5 rounded text-[#1E293B]"
            >
              {s}
            </span>
          ))}
          <span className="text-[10px] text-[#582F8E] font-medium bg-purple-50 px-2 py-0.5 rounded">
            {suit.color}
          </span>
        </div>

        {/* Price & Action Footer */}
        <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between">
          <div>
            <span className="text-[10px] text-[#64748B] block">سعر الإيجار</span>
            <div className="flex items-baseline gap-1">
              <span className="text-base font-extrabold text-[#582F8E]">
                {suit.pricing.rentalPrice.toLocaleString()}
              </span>
              <span className="text-[11px] text-[#64748B] font-medium">{currency}</span>
            </div>
          </div>

          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            <Button
              size="sm"
              variant="outline"
              icon={<Eye className="w-3.5 h-3.5" />}
              onClick={() => onView(suit)}
            >
              عرض
            </Button>
            {hasPermission('suit.edit') && onEdit && (
              <Button
                size="sm"
                variant="ghost"
                icon={<Edit className="w-3.5 h-3.5 text-[#582F8E]" />}
                onClick={() => onEdit(suit)}
              />
            )}
            {hasPermission('suit.delete') && onDelete && (
              <Button
                size="sm"
                variant="ghost"
                icon={<Trash2 className="w-3.5 h-3.5 text-rose-500" />}
                onClick={() => onDelete(suit)}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
