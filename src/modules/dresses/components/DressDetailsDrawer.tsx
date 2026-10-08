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
} from 'lucide-react';
import { Drawer } from '../../../components/common/Drawer';
import { Button } from '../../../components/common/Button';
import { Dress, DressGalleryViewType } from '../types';
import { dressStorage } from '../services/dressStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';

interface DressDetailsDrawerProps {
  dress: Dress | null;
  onClose: () => void;
  onOpenBooking?: (dress: Dress) => void;
  onOpenFitting?: (dress: Dress) => void;
  onEdit?: (dress: Dress) => void;
}

export const DressDetailsDrawer: React.FC<DressDetailsDrawerProps> = ({
  dress,
  onClose,
  onOpenBooking,
  onOpenFitting,
  onEdit,
}) => {
  const { currency, hasPermission } = useAuth();
  const [selectedGalleryTab, setSelectedGalleryTab] = useState<string>('all');
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  if (!dress) return null;

  const branches = storage.getBranches(dress.businessId);
  const branch = branches.find((b) => b.id === dress.branchId);
  const collections = dressStorage.getCollections(dress.businessId);
  const collection = collections.find((c) => c.id === dress.collectionId);

  // Load related fittings, alterations, and bookings for this dress
  const allFittings = dressStorage.getFittings(dress.businessId, dress.branchId).filter((f) => f.dressId === dress.id);
  const allAlterations = dressStorage.getAlterations(dress.businessId, dress.branchId).filter((a) => a.dressId === dress.id);
  const allBookings = storage.getBookings(dress.businessId, dress.branchId).filter(
    (b) => b.dressDetails?.dressId === dress.id || b.serviceIds.includes(dress.id)
  );
  const customers = storage.getCustomers();

  // Combine cover image with gallery
  const allImages = [
    { id: 'cover', url: dress.coverImage, caption: 'الصورة الرئيسية', viewType: 'front' as DressGalleryViewType },
    ...(dress.gallery || []),
  ];

  const filteredImages = selectedGalleryTab === 'all'
    ? allImages
    : allImages.filter((img) => img.viewType === selectedGalleryTab);

  const activeImage = filteredImages[selectedImageIndex] || allImages[0];

  return (
    <Drawer
      isOpen={!!dress}
      onClose={onClose}
      title={`${dress.name} [${dress.code}]`}
      subtitle={`تصنيف: ${dress.category} · المصمم: ${dress.designer}`}
      width="lg"
    >
      <div className="space-y-6 text-xs text-[#1E293B]">
        {/* Gallery Hero Section */}
        <div className="space-y-3">
          <div className="relative h-72 rounded-[16px] overflow-hidden bg-slate-100 border border-[#E2E8F0]">
            <img
              src={activeImage?.url || dress.coverImage}
              alt={activeImage?.caption || dress.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute bottom-3 inset-x-3 pointer-events-none">
              <span className="inline-block bg-black/60 text-white backdrop-blur-xs text-[11px] font-bold px-3 py-1 rounded-md">
                {activeImage?.caption}
              </span>
            </div>
          </div>

          {/* Gallery Thumbnails */}
          {allImages.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {allImages.map((img, idx) => (
                <button
                  key={img.id || idx}
                  type="button"
                  onClick={() => setSelectedImageIndex(idx)}
                  className={`relative w-16 h-16 rounded-[8px] overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                    activeImage?.url === img.url
                      ? 'border-[#582F8E] ring-2 ring-purple-200'
                      : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={img.url} alt={img.caption} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Quick Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2E8F0]">
          {hasPermission('dress.manage_bookings') && onOpenBooking && (
            <Button
              variant="primary"
              icon={<CalendarDays className="w-4 h-4" />}
              onClick={() => onOpenBooking(dress)}
              className="flex-1"
            >
              حجز الفستان للزفاف
            </Button>
          )}
          {hasPermission('dress.manage_fittings') && onOpenFitting && (
            <Button
              variant="outline"
              icon={<Clock className="w-4 h-4 text-[#582F8E]" />}
              onClick={() => onOpenFitting(dress)}
            >
              حجز موعد بروفة
            </Button>
          )}
          {hasPermission('dress.edit') && onEdit && (
            <Button
              variant="ghost"
              icon={<Edit className="w-4 h-4 text-[#582F8E]" />}
              onClick={() => onEdit(dress)}
            >
              تعديل
            </Button>
          )}
        </div>

        {/* Pricing & Financial Card */}
        <div className="p-4 rounded-[12px] bg-gradient-to-r from-purple-50 to-[#F8FAFC] border border-purple-200 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#1E293B]">بيانات التسعير والتأمين</span>
            <span className="text-[11px] font-semibold text-[#582F8E] bg-white px-2 py-0.5 rounded shadow-xs">
              {currency}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="p-2.5 bg-white rounded-[10px] border border-[#E2E8F0]">
              <span className="text-[10px] text-[#64748B] block">سعر الإيجار</span>
              <span className="text-sm font-extrabold text-[#582F8E]">
                {dress.pricing.rentalPrice.toLocaleString()} {currency}
              </span>
            </div>
            <div className="p-2.5 bg-white rounded-[10px] border border-[#E2E8F0]">
              <span className="text-[10px] text-[#64748B] block">مبلغ التأمين المسترد</span>
              <span className="text-sm font-extrabold text-[#1E293B]">
                {dress.pricing.depositAmount.toLocaleString()} {currency}
              </span>
            </div>
            {dress.pricing.salePrice && (
              <div className="p-2.5 bg-white rounded-[10px] border border-[#E2E8F0]">
                <span className="text-[10px] text-[#64748B] block">سعر البيع المباشر</span>
                <span className="text-sm font-extrabold text-emerald-700">
                  {dress.pricing.salePrice.toLocaleString()} {currency}
                </span>
              </div>
            )}
            <div className="p-2.5 bg-white rounded-[10px] border border-[#E2E8F0]">
              <span className="text-[10px] text-[#64748B] block">التعديلات القياسية</span>
              <span className="text-xs font-bold text-emerald-700">
                {dress.pricing.alterationIncluded ? 'مشمولة مجاناً' : 'برسوم منفصلة'}
              </span>
            </div>
          </div>
        </div>

        {/* Specifications & Fabrics */}
        <div className="space-y-3 p-4 rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0]">
          <span className="font-bold text-sm text-[#1E293B] block">المواصفات والقصة</span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-2 gap-x-4 text-xs">
            <div>
              <span className="text-[#64748B] block">المصمم:</span>
              <span className="font-bold text-[#1E293B]">{dress.designer}</span>
            </div>
            <div>
              <span className="text-[#64748B] block">المجموعة:</span>
              <span className="font-bold text-[#1E293B]">{collection?.name || 'مستقل'}</span>
            </div>
            <div>
              <span className="text-[#64748B] block">الفرع المتواجد به:</span>
              <span className="font-bold text-[#1E293B]">{branch?.name || '-'}</span>
            </div>
            <div>
              <span className="text-[#64748B] block">الخامات:</span>
              <span className="font-bold text-[#1E293B]">{dress.fabric}</span>
            </div>
            <div>
              <span className="text-[#64748B] block">الألوان المتوفرة:</span>
              <span className="font-bold text-[#1E293B]">{dress.colors.join(' · ')}</span>
            </div>
            <div>
              <span className="text-[#64748B] block">المقاسات الجاهزة:</span>
              <span className="font-bold text-[#582F8E]">{dress.standardSizes.join(' · ')}</span>
            </div>
          </div>

          {/* Measurements */}
          {dress.measurements && (
            <div className="pt-2 border-t border-[#E2E8F0]">
              <span className="text-[11px] font-bold text-[#64748B] block mb-1">
                القياسات بالسنتيمتر (cm):
              </span>
              <div className="flex flex-wrap gap-2">
                {dress.measurements.bust && (
                  <span className="bg-white border border-[#E2E8F0] px-2 py-1 rounded text-[11px]">
                    الصدر: <b>{dress.measurements.bust} سم</b>
                  </span>
                )}
                {dress.measurements.waist && (
                  <span className="bg-white border border-[#E2E8F0] px-2 py-1 rounded text-[11px]">
                    الخصر: <b>{dress.measurements.waist} سم</b>
                  </span>
                )}
                {dress.measurements.hips && (
                  <span className="bg-white border border-[#E2E8F0] px-2 py-1 rounded text-[11px]">
                    الأرداف: <b>{dress.measurements.hips} سم</b>
                  </span>
                )}
                {dress.measurements.length && (
                  <span className="bg-white border border-[#E2E8F0] px-2 py-1 rounded text-[11px]">
                    الطول: <b>{dress.measurements.length} سم</b>
                  </span>
                )}
              </div>
              {dress.measurements.notes && (
                <p className="text-[11px] text-[#475569] mt-1.5 italic">
                  * {dress.measurements.notes}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Fitting Appointments History */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-sm text-[#1E293B] flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#582F8E]" />
              سجل مواعيد البروفات ({allFittings.length})
            </span>
          </div>

          {allFittings.length === 0 ? (
            <div className="p-3 bg-[#F8FAFC] rounded-[10px] text-center text-[#64748B] text-xs">
              لا توجد مواعيد بروفات مسجلة لهذا الفستان حتى الآن.
            </div>
          ) : (
            <div className="space-y-2">
              {allFittings.map((f) => {
                const cust = customers.find((c) => c.id === f.customerId);
                return (
                  <div key={f.id} className="p-3 rounded-[10px] bg-white border border-[#E2E8F0] flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#1E293B]">{cust?.name || 'العروس'}</span>
                        <span className="text-[11px] font-semibold text-[#582F8E] bg-purple-50 px-2 py-0.5 rounded">
                          {f.fittingDate} - {f.fittingTime}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#64748B] mt-1">{f.fittingNotes}</p>
                    </div>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-[#475569]">
                      {f.status}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Alterations History */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-sm text-[#1E293B] flex items-center gap-1.5">
              <Scissors className="w-4 h-4 text-[#582F8E]" />
              سجل التعديلات والخياطة ({allAlterations.length})
            </span>
          </div>

          {allAlterations.length === 0 ? (
            <div className="p-3 bg-[#F8FAFC] rounded-[10px] text-center text-[#64748B] text-xs">
              لا توجد طلبات تعديل جارية لهذا الفستان.
            </div>
          ) : (
            <div className="space-y-2">
              {allAlterations.map((alt) => (
                <div key={alt.id} className="p-3 rounded-[10px] bg-white border border-[#E2E8F0] flex items-center justify-between">
                  <div>
                    <span className="font-bold text-[#1E293B] block">{alt.description}</span>
                    <span className="text-[11px] text-[#64748B]">موعد التسليم: {alt.dueDate}</span>
                  </div>
                  <div className="text-end">
                    <span className="text-xs font-bold text-[#582F8E] block">{alt.estimatedCost} {currency}</span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-50 text-amber-700">
                      {alt.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bookings / Rental History */}
        <div className="space-y-3">
          <span className="font-bold text-sm text-[#1E293B] flex items-center gap-1.5">
            <Receipt className="w-4 h-4 text-[#582F8E]" />
            سجل العقود والحجوزات ({allBookings.length})
          </span>

          {allBookings.length === 0 ? (
            <div className="p-3 bg-[#F8FAFC] rounded-[10px] text-center text-[#64748B] text-xs">
              لا توجد عقود حجز سابقة لهذا الفستان.
            </div>
          ) : (
            <div className="space-y-2">
              {allBookings.map((b) => {
                const cust = customers.find((c) => c.id === b.customerId);
                return (
                  <div key={b.id} className="p-3 rounded-[10px] bg-white border border-[#E2E8F0] flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#582F8E]">{b.bookingNumber}</span>
                        <span className="font-semibold text-[#1E293B]">{cust?.name || 'العميل'}</span>
                      </div>
                      <span className="text-[11px] text-[#64748B]">
                        فترة الإيجار: {b.dressDetails?.rentalStartDate || b.eventDate} إلى {b.dressDetails?.rentalEndDate || b.eventDate}
                      </span>
                    </div>
                    <div className="text-end">
                      <span className="font-bold text-xs text-[#1E293B] block">
                        {b.totalAmount.toLocaleString()} {currency}
                      </span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-purple-50 text-[#582F8E]">
                        {b.status}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Drawer>
  );
};
