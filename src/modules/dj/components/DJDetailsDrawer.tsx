import React from 'react';
import { Drawer } from '../../../components/common/Drawer';
import { Button } from '../../../components/common/Button';
import { DJProfile, DJ_GENRE_LABELS } from '../types';
import { djStorage } from '../services/djStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import {
  Star,
  Phone,
  Mail,
  Instagram,
  Clock,
  Music,
  MapPin,
  Calendar,
  Users,
  Edit2,
  Trash2,
  CheckCircle,
  XCircle,
  Sparkles,
} from 'lucide-react';

interface DJDetailsDrawerProps {
  dj: DJProfile | null;
  onClose: () => void;
  onEdit: (dj: DJProfile) => void;
  onDeleted: () => void;
}

export const DJDetailsDrawer: React.FC<DJDetailsDrawerProps> = ({
  dj,
  onClose,
  onEdit,
  onDeleted,
}) => {
  const { hasPermission, currency } = useAuth();

  if (!dj) return null;

  const branch = storage.getBranches().find((b) => b.id === dj.branchId);
  const allBookings = storage.getBookings(dj.businessId);

  // Bookings involving this DJ
  const djBookings = allBookings
    .filter((b) => b.djDetails?.djId === dj.id && b.status !== 'cancelled')
    .sort((a, b) => a.eventDate.localeCompare(b.eventDate));

  const handleDelete = () => {
    if (!hasPermission('dj.delete')) {
      alert('غير مصرح لك بحذف ملف الفنان أو الفريق (صلاحية dj.delete مطلوبة)');
      return;
    }
    if (confirm(`هل أنت متأكد من حذف (${dj.displayName || dj.name}) نهائياً من المنظومة؟`)) {
      try {
        djStorage.deleteDJ(dj.id);
        onDeleted();
        onClose();
      } catch (err: any) {
        alert(err.message || 'حدث خطأ أثناء الحذف');
      }
    }
  };

  return (
    <Drawer
      isOpen={!!dj}
      onClose={onClose}
      title={dj.displayName || dj.name}
      subtitle={dj.isTeam ? `طاقم دي جي استعراضي متكامل (${dj.teamMembersCount} أفراد)` : 'فنان دي جي معتمد'}
      width="lg"
    >
      <div className="space-y-6 text-xs text-[#1E293B]">
        {/* Profile Card Header */}
        <div className="p-4 bg-gradient-to-r from-purple-50 via-white to-purple-50/40 rounded-[16px] border border-[#E2E8F0] flex items-center gap-4">
          <img
            src={
              dj.avatarUrl ||
              'https://images.unsplash.com/photo-1571266028243-3716f02d2d2e?auto=format&fit=crop&w=400&q=80'
            }
            alt={dj.name}
            className="w-16 h-16 rounded-full object-cover border-2 border-[#582F8E] shadow-sm shrink-0"
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h4 className="font-extrabold text-base text-[#1E293B] truncate">
                {dj.displayName || dj.name}
              </h4>
              {dj.active ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  <CheckCircle className="w-3 h-3" /> متاح للحجز
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                  <XCircle className="w-3 h-3" /> غير نشط
                </span>
              )}
            </div>
            {dj.displayName && dj.displayName !== dj.name && (
              <p className="text-[11px] text-[#64748B]">الاسم الحقيقي: {dj.name}</p>
            )}
            <div className="flex items-center gap-3 mt-1.5 text-[11px] text-[#475569]">
              <span className="flex items-center gap-1 text-amber-600 font-bold">
                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                {dj.rating.toFixed(1)} / 5.0
              </span>
              <span>•</span>
              <span className="flex items-center gap-1 font-semibold text-[#582F8E]">
                <Clock className="w-3.5 h-3.5" />
                {dj.experienceYears} سنوات خبرة
              </span>
              <span>•</span>
              <span className="font-bold text-[#1E293B]">
                {dj.hourlyRate?.toLocaleString()} {currency} / ساعة
              </span>
            </div>
          </div>
        </div>

        {/* Contact Information & Branch */}
        <div className="p-4 rounded-[12px] bg-white border border-[#E2E8F0] space-y-2.5">
          <h5 className="font-bold text-[#1E293B] flex items-center gap-1.5">
            <Phone className="w-4 h-4 text-[#582F8E]" />
            <span>بيانات التواصل والفرع</span>
          </h5>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[#475569]">
            <div className="flex items-center gap-2">
              <span className="text-[#64748B]">الهاتف:</span>
              <span className="font-bold text-[#1E293B] dir-ltr">{dj.phone}</span>
            </div>
            {dj.email && (
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#64748B]" />
                <span className="text-[#1E293B] font-medium truncate">{dj.email}</span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-[#64748B]" />
              <span className="text-[#1E293B] font-medium">{branch?.name || 'كافة الفروع'}</span>
            </div>
            {dj.instagramHandle && (
              <div className="flex items-center gap-2">
                <Instagram className="w-3.5 h-3.5 text-pink-600" />
                <span className="text-pink-700 font-bold dir-ltr">{dj.instagramHandle}</span>
              </div>
            )}
          </div>
        </div>

        {/* Music Genres */}
        <div className="p-4 rounded-[12px] bg-white border border-[#E2E8F0] space-y-2">
          <h5 className="font-bold text-[#1E293B] flex items-center gap-1.5">
            <Music className="w-4 h-4 text-[#582F8E]" />
            <span>الألوان والأنماط الموسيقية</span>
          </h5>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {dj.genres.map((g) => (
              <span
                key={g}
                className="px-2.5 py-1 bg-purple-50 text-[#582F8E] font-bold rounded-lg border border-purple-200 text-[11px]"
              >
                {DJ_GENRE_LABELS[g] || g}
              </span>
            ))}
          </div>
        </div>

        {/* Sound Style & Bio */}
        {dj.soundStyle && (
          <div className="p-4 rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
            <span className="text-[#64748B] font-semibold block text-[11px]">الطابع الموسيقي والصوتي:</span>
            <p className="font-bold text-[#1E293B]">{dj.soundStyle}</p>
          </div>
        )}

        {dj.description && (
          <div className="p-4 rounded-[12px] bg-white border border-[#E2E8F0] space-y-1">
            <span className="text-[#64748B] font-semibold block text-[11px]">نبذة تعريفية وسجل الحفلات:</span>
            <p className="text-[#475569] leading-relaxed whitespace-pre-line">{dj.description}</p>
          </div>
        )}

        {/* Upcoming Bookings */}
        <div className="p-4 rounded-[12px] bg-white border border-[#E2E8F0] space-y-3">
          <div className="flex items-center justify-between">
            <h5 className="font-bold text-[#1E293B] flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-[#582F8E]" />
              <span>الحفلات والارتباطات القادمة ({djBookings.length})</span>
            </h5>
            <span className="text-[10px] text-[#64748B]">تحديث فوري من العقود</span>
          </div>

          {djBookings.length === 0 ? (
            <p className="text-center py-4 text-[#64748B] bg-[#F8FAFC] rounded-lg">
              لا توجد حفلات محجوزة قريباً لهذا الفنان. الفنان جاهز للتعاقد!
            </p>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {djBookings.map((b) => (
                <div
                  key={b.id}
                  className="p-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-purple-50/40 transition-colors flex items-center justify-between"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#1E293B]">{b.eventDate}</span>
                      <span className="text-[#64748B]">
                        ({b.djDetails?.startTime || b.startTime} - {b.djDetails?.endTime || b.endTime})
                      </span>
                    </div>
                    <p className="text-[11px] text-[#582F8E] font-medium truncate">
                      {b.djDetails?.venueName || 'مكان الحفل'} • عقد [{b.bookingNumber}]
                    </p>
                  </div>
                  <span className="font-bold text-[#1E293B]">
                    {b.totalAmount.toLocaleString()} {currency}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-4 border-t border-[#E2E8F0]">
          {hasPermission('dj.delete') && (
            <button
              onClick={handleDelete}
              className="text-rose-600 hover:text-rose-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>حذف الفنان</span>
            </button>
          )}

          <div className="flex items-center gap-2 mr-auto">
            <Button variant="outline" onClick={onClose}>
              إغلاق
            </Button>
            {hasPermission('dj.edit') && (
              <Button
                variant="primary"
                onClick={() => {
                  onEdit(dj);
                }}
                className="flex items-center gap-1.5"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>تعديل البيانات</span>
              </Button>
            )}
          </div>
        </div>
      </div>
    </Drawer>
  );
};
