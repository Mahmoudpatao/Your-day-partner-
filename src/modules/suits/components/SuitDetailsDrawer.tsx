import React, { useState } from 'react';
import {
  CalendarDays,
  Sparkles,
  MapPin,
  Ruler,
  Clock,
  Scissors,
  CheckCircle,
  AlertTriangle,
  Receipt,
  Eye,
  Plus,
  Edit,
  Briefcase,
} from 'lucide-react';
import { Drawer } from '../../../components/common/Drawer';
import { Button } from '../../../components/common/Button';
import { Suit, SuitCategory, SuitGalleryViewType } from '../types';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';

interface SuitDetailsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  suit: Suit | null;
  onEdit?: (suit: Suit) => void;
  onBookSuit?: (suit: Suit) => void;
  onScheduleFitting?: (suit: Suit) => void;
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

export const SuitDetailsDrawer: React.FC<SuitDetailsDrawerProps> = ({
  isOpen,
  onClose,
  suit,
  onEdit,
  onBookSuit,
  onScheduleFitting,
}) => {
  const { hasPermission, currency } = useAuth();
  const [activeGalleryTab, setActiveGalleryTab] = useState<SuitGalleryViewType | 'all'>('all');
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  if (!suit) return null;

  const branches = storage.getBranches(suit.businessId);
  const branch = branches.find((b) => b.id === suit.branchId);

  // Gallery items including cover image
  const allImages = [
    {
      id: 'cover',
      url: suit.coverImage,
      caption: suit.name,
      viewType: 'front' as SuitGalleryViewType,
      displayOrder: 0,
    },
    ...(suit.gallery || []),
  ];

  const filteredImages =
    activeGalleryTab === 'all'
      ? allImages
      : allImages.filter((img) => img.viewType === activeGalleryTab);

  const currentDisplayImage = filteredImages[activeImageIndex] || filteredImages[0] || allImages[0];

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={suit.name}
      subtitle={`كود: ${suit.code} · ${CATEGORY_NAMES_AR[suit.category] || suit.category}`}
      width="lg"
    >
      <div className="space-y-6 text-xs text-[#1E293B]">
        {/* Gallery Viewer */}
        <div className="space-y-3">
          <div className="relative h-80 rounded-[14px] overflow-hidden bg-slate-900 border border-[#E2E8F0] shadow-xs">
            <img
              src={currentDisplayImage?.url || suit.coverImage}
              alt={currentDisplayImage?.caption || suit.name}
              className="w-full h-full object-contain"
            />
            {currentDisplayImage?.caption && (
              <div className="absolute bottom-2 inset-x-2 bg-black/60 backdrop-blur-xs text-white text-[11px] px-3 py-1.5 rounded-lg flex items-center justify-between">
                <span>{currentDisplayImage.caption}</span>
                <span className="text-[10px] text-purple-200">
                  {currentDisplayImage.viewType}
                </span>
              </div>
            )}
          </div>

          {/* Gallery Thumbnails */}
          {filteredImages.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {filteredImages.map((img, idx) => (
                <button
                  key={img.id}
                  onClick={() => setActiveImageIndex(idx)}
                  className={`relative w-16 h-16 rounded-[10px] overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                    (filteredImages[activeImageIndex]?.id || filteredImages[0]?.id) === img.id
                      ? 'border-[#582F8E] ring-2 ring-purple-100 scale-105'
                      : 'border-[#E2E8F0] opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img.url} alt={img.caption} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Quick Booking & Fitting Action Strip */}
        <div className="p-4 bg-purple-50/60 rounded-[14px] border border-purple-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[10px] text-[#64748B] block font-medium">سعر الإيجار الأساسي</span>
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-extrabold text-[#582F8E]">
                {suit.pricing.rentalPrice.toLocaleString()}
              </span>
              <span className="text-xs text-[#64748B] font-bold">{currency}</span>
              <span className="text-[10px] text-[#64748B] ms-2">
                (تأمين مسترد: {suit.pricing.depositAmount.toLocaleString()} {currency})
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {hasPermission('suit.manage_fittings') && onScheduleFitting && (
              <Button
                variant="outline"
                size="sm"
                icon={<Clock className="w-3.5 h-3.5" />}
                onClick={() => {
                  onScheduleFitting(suit);
                  onClose();
                }}
              >
                حجز موعد بروفة
              </Button>
            )}

            {(hasPermission('suit.manage_bookings') || hasPermission('manage_bookings')) && onBookSuit && (
              <Button
                variant="primary"
                size="sm"
                icon={<CalendarDays className="w-3.5 h-3.5" />}
                onClick={() => {
                  onBookSuit(suit);
                  onClose();
                }}
              >
                حجز البدلة الآن
              </Button>
            )}
          </div>
        </div>

        {/* Suit Specs Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 bg-[#F8FAFC] rounded-[14px] border border-[#E2E8F0]">
          <div>
            <span className="text-[10px] text-[#64748B] block">المصمم / الدار</span>
            <span className="font-bold text-[#1E293B] text-xs">{suit.designer}</span>
          </div>
          <div>
            <span className="text-[10px] text-[#64748B] block">الفرع الحالي</span>
            <span className="font-bold text-[#1E293B] text-xs">{branch?.name || 'غير محدد'}</span>
          </div>
          <div>
            <span className="text-[10px] text-[#64748B] block">اللون الأساسي</span>
            <span className="font-bold text-[#1E293B] text-xs">{suit.color}</span>
          </div>
          <div>
            <span className="text-[10px] text-[#64748B] block">نوع القماش</span>
            <span className="font-bold text-[#1E293B] text-xs">{suit.fabric || 'صوف إيطالي'}</span>
          </div>
          <div>
            <span className="text-[10px] text-[#64748B] block">الستايل</span>
            <span className="font-bold text-[#1E293B] text-xs">{suit.style || 'كلاسيك'}</span>
          </div>
          <div>
            <span className="text-[10px] text-[#64748B] block">حالة التعديلات القياسية</span>
            <span className="font-bold text-emerald-700 text-xs">
              {suit.pricing.alterationIncluded ? 'مشمولة مجاناً' : 'برسوم إضافية'}
            </span>
          </div>
        </div>

        {/* Sizes & Measurements */}
        <div className="space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#1E293B]">
            <Ruler className="w-4 h-4 text-[#582F8E]" />
            <span>المقاسات المتوفرة وأبعاد البدلة الأساسية</span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] text-[#64748B]">المقاسات الجاهزة:</span>
            {suit.standardSizes.map((sz) => (
              <span
                key={sz}
                className="px-2.5 py-1 rounded-[8px] bg-white border border-[#E2E8F0] font-mono font-bold text-[#1E293B]"
              >
                {sz}
              </span>
            ))}
          </div>

          {suit.measurements && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-[11px]">
              {suit.measurements.chest && (
                <div className="p-2 bg-white rounded-lg border border-[#E2E8F0]">
                  <span className="text-[#64748B] block text-[10px]">الصدر</span>
                  <span className="font-bold">{suit.measurements.chest} سم</span>
                </div>
              )}
              {suit.measurements.waist && (
                <div className="p-2 bg-white rounded-lg border border-[#E2E8F0]">
                  <span className="text-[#64748B] block text-[10px]">الخصر</span>
                  <span className="font-bold">{suit.measurements.waist} سم</span>
                </div>
              )}
              {suit.measurements.shoulder && (
                <div className="p-2 bg-white rounded-lg border border-[#E2E8F0]">
                  <span className="text-[#64748B] block text-[10px]">الأكتاف</span>
                  <span className="font-bold">{suit.measurements.shoulder} سم</span>
                </div>
              )}
              {suit.measurements.sleeveLength && (
                <div className="p-2 bg-white rounded-lg border border-[#E2E8F0]">
                  <span className="text-[#64748B] block text-[10px]">الكم</span>
                  <span className="font-bold">{suit.measurements.sleeveLength} سم</span>
                </div>
              )}
              {suit.measurements.jacketLength && (
                <div className="p-2 bg-white rounded-lg border border-[#E2E8F0]">
                  <span className="text-[#64748B] block text-[10px]">طول الجاكيت</span>
                  <span className="font-bold">{suit.measurements.jacketLength} سم</span>
                </div>
              )}
              {suit.measurements.trouserWaist && (
                <div className="p-2 bg-white rounded-lg border border-[#E2E8F0]">
                  <span className="text-[#64748B] block text-[10px]">خصر البنطلون</span>
                  <span className="font-bold">{suit.measurements.trouserWaist} سم</span>
                </div>
              )}
              {suit.measurements.trouserLength && (
                <div className="p-2 bg-white rounded-lg border border-[#E2E8F0]">
                  <span className="text-[#64748B] block text-[10px]">طول البنطلون</span>
                  <span className="font-bold">{suit.measurements.trouserLength} سم</span>
                </div>
              )}
              {suit.measurements.neck && (
                <div className="p-2 bg-white rounded-lg border border-[#E2E8F0]">
                  <span className="text-[#64748B] block text-[10px]">الرقبة</span>
                  <span className="font-bold">{suit.measurements.neck} سم</span>
                </div>
              )}
            </div>
          )}

          {suit.measurements?.notes && (
            <p className="text-[11px] text-[#64748B] bg-slate-50 p-2.5 rounded-lg border border-[#E2E8F0]">
              <span className="font-bold text-[#1E293B]">ملاحظات القياس: </span>
              {suit.measurements.notes}
            </p>
          )}
        </div>

        {/* Description & Care Notes */}
        {suit.description && (
          <div className="space-y-1">
            <span className="font-bold text-xs text-[#1E293B] block">عن البدلة وتفاصيل التصميم:</span>
            <p className="text-xs text-[#64748B] leading-relaxed">{suit.description}</p>
          </div>
        )}

        {suit.careNotes && (
          <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-[12px] text-amber-900 text-xs">
            <span className="font-bold block mb-1">تعليمات الغسيل والتعقيم:</span>
            <p className="text-[11px] text-amber-800">{suit.careNotes}</p>
          </div>
        )}

        {/* Footer */}
        <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-between">
          <Button variant="outline" size="sm" onClick={onClose}>
            إغلاق
          </Button>

          {hasPermission('suit.edit') && onEdit && (
            <Button
              variant="outline"
              size="sm"
              icon={<Edit className="w-3.5 h-3.5" />}
              onClick={() => {
                onEdit(suit);
                onClose();
              }}
            >
              تعديل بيانات البدلة
            </Button>
          )}
        </div>
      </div>
    </Drawer>
  );
};
