import React, { useState, useMemo } from 'react';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { Booking } from '../../../types';
import { SongRequestModal } from '../components/SongRequestModal';
import { Button } from '../../../components/common/Button';
import { DJ_GENRE_LABELS } from '../types';
import {
  Music,
  Heart,
  Ban,
  Disc,
  Edit,
  Search,
  Calendar,
  MapPin,
  CheckCircle2,
  Sparkles,
  Users,
} from 'lucide-react';

export const DJSongsView: React.FC = () => {
  const { currentBusiness, currentBranchId, hasPermission } = useAuth();

  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedBookingForEdit, setSelectedBookingForEdit] = useState<Booking | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const reload = () => setRefreshKey((k) => k + 1);

  const allBookings = useMemo(() => {
    return storage.getBookings(currentBusiness?.id, currentBranchId);
  }, [currentBusiness?.id, currentBranchId, refreshKey]);

  // Bookings with DJ details
  const djBookings = useMemo(() => {
    return allBookings
      .filter((b) => !!b.djDetails && b.status !== 'cancelled')
      .sort((a, b) => a.eventDate.localeCompare(b.eventDate));
  }, [allBookings]);

  const filteredBookings = useMemo(() => {
    if (!searchQuery.trim()) return djBookings;
    const q = searchQuery.toLowerCase();
    return djBookings.filter((b) => {
      const dj = b.djDetails;
      if (!dj) return false;
      const sr = dj.songRequests;
      const matchesDJ = dj.djName.toLowerCase().includes(q);
      const matchesVenue = dj.venueName.toLowerCase().includes(q);
      const matchesNum = b.bookingNumber.toLowerCase().includes(q);
      const matchesSongs =
        sr?.firstDanceSong?.toLowerCase().includes(q) ||
        sr?.entranceSong?.toLowerCase().includes(q) ||
        sr?.cakeSong?.toLowerCase().includes(q) ||
        sr?.requestedSongs?.some((s) => s.toLowerCase().includes(q)) ||
        sr?.doNotPlaySongs?.some((s) => s.toLowerCase().includes(q));

      return matchesDJ || matchesVenue || matchesNum || matchesSongs;
    });
  }, [djBookings, searchQuery]);

  return (
    <div className="space-y-6 text-[#1E293B]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#1E293B] flex items-center gap-2">
            <Music className="w-6 h-6 text-[#582F8E]" />
            <span>قوائم الأغاني والزفات وطلبات العرسان (Playlists & Special Requests)</span>
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            تنسيق أغاني الدخول، رقصة السلو، تقطيع التورتة، وقوائم الممنوعات نهائياً لكل حفل
          </p>
        </div>
      </div>

      {/* Search and Summary */}
      <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute start-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث باسم أغنية معينة، اسم الفنان، العقد، أو القاعة..."
              className="w-full h-10 ps-9 pe-4 rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium focus:bg-white focus:border-[#582F8E] focus:outline-hidden"
            />
          </div>

          <div className="text-xs font-bold text-[#582F8E] bg-purple-50 px-3 py-2 rounded-[10px] border border-purple-200 shrink-0">
            إجمالي الحفلات المجدولة: {djBookings.length} مناسبة
          </div>
        </div>
      </div>

      {/* Bookings & Playlists List */}
      {filteredBookings.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-2">
          <Disc className="w-10 h-10 text-[#94A3B8] mx-auto" />
          <h4 className="font-bold text-sm text-[#1E293B]">لا توجد طلبات أغاني مطابقة</h4>
          <p className="text-xs text-[#64748B]">تأكد من تسجيل حجوزات دي جي مع إدراج أغاني الحفل</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((b) => {
            const dj = b.djDetails!;
            const sr = dj.songRequests;
            const customer = storage.getCustomers().find((c) => c.id === b.customerId);

            return (
              <div
                key={b.id}
                className="bg-white rounded-[18px] border border-[#E2E8F0] shadow-xs hover:border-purple-300 transition-all p-5 space-y-4"
              >
                {/* Event header line */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-[#E2E8F0] gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-purple-100 text-[#582F8E] flex items-center justify-center font-bold">
                      <Music className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-sm text-[#1E293B]">
                        حفل زفاف: {customer?.name || 'العميل'} • عقد [{b.bookingNumber}]
                      </h4>
                      <p className="text-[11px] text-[#64748B]">
                        الدي جي: <strong className="text-[#582F8E]">{dj.djName}</strong> • {dj.venueName}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-[#1E293B] flex items-center gap-1 bg-[#F8FAFC] px-2.5 py-1 rounded-md border border-[#E2E8F0]">
                      <Calendar className="w-3.5 h-3.5 text-[#582F8E]" />
                      {dj.eventDate} ({dj.startTime} - {dj.endTime})
                    </span>

                    {hasPermission('dj.manage_song_requests') && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedBookingForEdit(b)}
                        className="text-xs font-bold flex items-center gap-1 text-[#582F8E] border-[#582F8E]"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        <span>تعديل البرنامج</span>
                      </Button>
                    )}
                  </div>
                </div>

                {/* Key Wedding Moments Songs */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 rounded-[12px] bg-purple-50/60 border border-purple-200 space-y-1">
                    <span className="text-[10px] font-bold text-[#582F8E] flex items-center gap-1">
                      <Heart className="w-3.5 h-3.5" />
                      رقصة السلو (First Dance)
                    </span>
                    <p className="text-xs font-extrabold text-[#1E293B]">
                      {sr?.firstDanceSong || 'لم يتم تحديدها بعد'}
                    </p>
                  </div>

                  <div className="p-3 rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
                    <span className="text-[10px] font-bold text-[#475569] flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-[#582F8E]" />
                      زفة الدخول الرئيسية
                    </span>
                    <p className="text-xs font-extrabold text-[#1E293B]">
                      {sr?.entranceSong || 'متروكة لاختيار الدي جي'}
                    </p>
                  </div>

                  <div className="p-3 rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
                    <span className="text-[10px] font-bold text-[#475569] flex items-center gap-1">
                      <Disc className="w-3.5 h-3.5 text-[#582F8E]" />
                      أغنية تقطيع التورتة
                    </span>
                    <p className="text-xs font-extrabold text-[#1E293B]">
                      {sr?.cakeSong || 'متروكة لاختيار الدي جي'}
                    </p>
                  </div>
                </div>

                {/* Two column: Requested vs Do Not Play */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-1">
                  {/* Requested songs */}
                  <div className="space-y-1.5 p-3 rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0]">
                    <span className="font-bold text-[#1E293B] block flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>الأغاني المطلوبة المفضلة ({sr?.requestedSongs?.length || 0}):</span>
                    </span>
                    {sr?.requestedSongs && sr.requestedSongs.length > 0 ? (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {sr.requestedSongs.map((song, idx) => (
                          <span
                            key={idx}
                            className="bg-white text-[#1E293B] px-2 py-0.5 rounded text-[11px] font-medium border border-[#E2E8F0]"
                          >
                            {song}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-[11px] text-[#94A3B8]">لا توجد طلبات أغاني مسجلة</span>
                    )}
                  </div>

                  {/* Do not play */}
                  <div className="space-y-1.5 p-3 rounded-[12px] bg-rose-50/50 border border-rose-200">
                    <span className="font-bold text-rose-800 block flex items-center gap-1.5">
                      <Ban className="w-4 h-4 text-rose-600" />
                      <span>قائمة الممنوعات نهائياً ({sr?.doNotPlaySongs?.length || 0}):</span>
                    </span>
                    {sr?.doNotPlaySongs && sr.doNotPlaySongs.length > 0 ? (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {sr.doNotPlaySongs.map((song, idx) => (
                          <span
                            key={idx}
                            className="bg-white text-rose-900 px-2 py-0.5 rounded text-[11px] font-medium border border-rose-200"
                          >
                            {song}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-[11px] text-rose-400">لا توجد ممنوعات محددة</span>
                    )}
                  </div>
                </div>

                {/* Notes and instructions */}
                {sr?.notes && (
                  <div className="p-2.5 bg-amber-50/60 rounded-[10px] border border-amber-200 text-xs text-amber-900">
                    <strong>تعليمات خاصة:</strong> {sr.notes}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Song Request Modal */}
      {selectedBookingForEdit && (
        <SongRequestModal
          isOpen={!!selectedBookingForEdit}
          onClose={() => setSelectedBookingForEdit(null)}
          booking={selectedBookingForEdit}
          onSaved={reload}
        />
      )}
    </div>
  );
};
