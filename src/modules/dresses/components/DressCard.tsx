import React from 'react';
import { Eye, Edit, Trash2, Tag, Sparkles, MapPin, Ruler } from 'lucide-react';
import { Dress, DressCategory, DressStatus } from '../types';
import { Button } from '../../../components/common/Button';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';

interface DressCardProps {
  dress: Dress;
  onView: (dress: Dress) => void;
  onEdit?: (dress: Dress) => void;
  onDelete?: (dress: Dress) => void;
}

const CATEGORY_NAMES_AR: Record<DressCategory, string> = {
  princess: 'برنسيس / أميري',
  a_line: 'إيه لاين (A-Line)',
  mermaid: 'حورية البحر (Mermaid)',
  ball_gown: 'كرة ملكية (Ball Gown)',
  sheath: 'عمودي مستقيم (Sheath)',
  empire: 'إمبراطوري (Empire)',
  minimal: 'بسيط كلاسيكي (Minimal)',
  classic: 'كلاسيكي فاخر',
  modern: 'عصري حديث',
  modest: 'محتشم فاخر',
  hijab_friendly: 'محجبات راقي',
  custom: 'كوتور خاص (Custom)',
};

const STATUS_CONFIG: Record<
  DressStatus,
  { label: string; bg: string; text: string; dot: string }
> = {
  available: {
    label: 'متاح للحجز',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    dot: 'bg-emerald-500',
  },
  reserved: {
    label: 'محجوز',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    dot: 'bg-amber-500',
  },
  rented: {
    label: 'مؤجر حالياً',
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    dot: 'bg-blue-500',
  },
  fitting: {
    label: 'في البروفة',
    bg: 'bg-purple-50',
    text: 'text-purple-700',
    dot: 'bg-purple-500',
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
  sold: {
    label: 'تم البيع',
    bg: 'bg-slate-100',
    text: 'text-slate-600',
    dot: 'bg-slate-400',
  },
  archived: {
    label: 'مؤرشف',
    bg: 'bg-slate-100',
    text: 'text-slate-500',
    dot: 'bg-slate-400',
  },
  returned: {
    label: 'تم الاسترجاع',
    bg: 'bg-teal-50',
    text: 'text-teal-700',
    dot: 'bg-teal-500',
  },
  inspection: {
    label: 'قيد الفحص الفني',
    bg: 'bg-indigo-50',
    text: 'text-indigo-700',
    dot: 'bg-indigo-500',
  },
  repair: {
    label: 'قيد الصيانة والترميم',
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    dot: 'bg-rose-500',
  },
  unavailable: {
    label: 'خارج الخدمة',
    bg: 'bg-slate-200',
    text: 'text-slate-700',
    dot: 'bg-slate-500',
  },
};

export const DressCard: React.FC<DressCardProps> = ({
  dress,
  onView,
  onEdit,
  onDelete,
}) => {
  const { hasPermission, currency } = useAuth();
  const branches = storage.getBranches(dress.businessId);
  const branch = branches.find((b) => b.id === dress.branchId);

  const statusInfo = STATUS_CONFIG[dress.status] || STATUS_CONFIG.available;

  return (
    <div
      onClick={() => onView(dress)}
      className="bg-white rounded-[16px] border border-[#E2E8F0] overflow-hidden hover:shadow-md transition-all duration-200 cursor-pointer flex flex-col group"
    >
      {/* Cover Image & Badges */}
      <div className="relative h-64 bg-slate-100 overflow-hidden">
        <img
          src={dress.coverImage || 'https://images.unsplash.com/photo-1594552072238-b8a33785b261?auto=format&fit=crop&w=600&q=80'}
          alt={dress.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />

        {/* Top Badges */}
        <div className="absolute top-3 inset-x-3 flex items-center justify-between pointer-events-none">
          <span className="font-mono text-[11px] font-bold bg-black/60 text-white backdrop-blur-xs px-2.5 py-1 rounded-md">
            {dress.code}
          </span>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold backdrop-blur-xs bg-white/90 shadow-xs">
            <span className={`w-2 h-2 rounded-full ${statusInfo.dot}`} />
            <span className={statusInfo.text}>{statusInfo.label}</span>
          </div>
        </div>

        {/* Bottom Image Overlay Info */}
        <div className="absolute bottom-3 inset-x-3 pointer-events-none text-white">
          <span className="text-[11px] font-semibold text-purple-200 block">
            {CATEGORY_NAMES_AR[dress.category] || dress.category}
          </span>
          <h3 className="text-base font-bold truncate drop-shadow-xs">{dress.name}</h3>
        </div>
      </div>

      {/* Details Body */}
      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
        {/* Designer & Branch */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span className="font-medium truncate flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-[#582F8E]" />
              {dress.designer}
            </span>
            {branch && (
              <span className="text-[11px] flex items-center gap-1 truncate text-[#64748B]">
                <MapPin className="w-3 h-3 text-[#94A3B8]" />
                {branch.name.replace('فرع ', '')}
              </span>
            )}
          </div>

          <p className="text-xs text-[#475569] line-clamp-2 leading-relaxed">
            {dress.description}
          </p>
        </div>

        {/* Sizes and Fabric */}
        <div className="pt-2 border-t border-[#F1F5F9] flex items-center justify-between text-xs text-[#64748B]">
          <div className="flex items-center gap-1.5">
            <Ruler className="w-3.5 h-3.5 text-[#582F8E]" />
            <span className="font-medium text-[#1E293B]">المقاسات:</span>
            <span className="text-[11px] font-semibold text-[#582F8E]">
              {dress.standardSizes.join(' · ')}
            </span>
          </div>
          {dress.isCustomFit && (
            <span className="text-[10px] font-semibold bg-purple-50 text-[#582F8E] px-1.5 py-0.5 rounded">
              تعديل للمقاس
            </span>
          )}
        </div>

        {/* Price & Action Footer */}
        <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between">
          <div>
            <span className="text-[10px] text-[#64748B] block">سعر الإيجار</span>
            <div className="flex items-baseline gap-1">
              <span className="text-base font-extrabold text-[#582F8E]">
                {dress.pricing.rentalPrice.toLocaleString()}
              </span>
              <span className="text-[11px] text-[#64748B] font-medium">{currency}</span>
            </div>
          </div>

          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            <Button
              size="sm"
              variant="outline"
              icon={<Eye className="w-3.5 h-3.5" />}
              onClick={() => onView(dress)}
            >
              عرض
            </Button>
            {hasPermission('dress.edit') && onEdit && (
              <Button
                size="sm"
                variant="ghost"
                icon={<Edit className="w-3.5 h-3.5 text-[#582F8E]" />}
                onClick={() => onEdit(dress)}
              />
            )}
            {hasPermission('dress.delete') && onDelete && (
              <Button
                size="sm"
                variant="ghost"
                icon={<Trash2 className="w-3.5 h-3.5 text-rose-500" />}
                onClick={() => onDelete(dress)}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
