import React, { useState, useMemo } from 'react';
import { Users, Clock, Sparkles, CheckCircle, Plus, AlertCircle, Calendar, HeartHandshake, DollarSign, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { makeupV2Storage } from '../services/makeupV2Storage';
import { BridalPartyMember, BridalPartyRoster, BridalPartyRole } from '../types/v2';
import { Button } from '../../../components/common/Button';

export const MakeupV2BridalPartyView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency, hasPermission, currentUser } = useAuth();
  const businessId = currentBusiness?.id || '';

  const bookings = useMemo(() => {
    return storage.getBookings(businessId).filter((b) => !!b.makeupDetails);
  }, [businessId]);

  const [selectedBookingId, setSelectedBookingId] = useState<string>(bookings[0]?.id || 'bk_mu_2026_101');
  const [memberModalOpen, setMemberModalOpen] = useState(false);

  // Form state for adding/editing a bridal party member
  const [memberName, setMemberName] = useState('');
  const [memberRole, setMemberRole] = useState<BridalPartyRole>('bridesmaid');
  const [memberPhone, setMemberPhone] = useState('');
  const [serviceName, setServiceName] = useState('مكياج سواريه كامل للمرافقات');
  const [servicePrice, setServicePrice] = useState('3500');
  const [serviceDuration, setServiceDuration] = useState('60');
  const [assignedArtistId, setAssignedArtistId] = useState('');
  const [startTime, setStartTime] = useState('13:00');
  const [error, setError] = useState<string | null>(null);

  const artists = useMemo(() => makeupV2Storage.getArtistsV2(businessId), [businessId]);

  const currentRoster = useMemo(() => {
    if (!selectedBookingId) return undefined;
    return makeupV2Storage.getBridalPartyRoster(selectedBookingId, businessId);
  }, [selectedBookingId, businessId]);

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!hasPermission('makeup.manage_bridal_party')) {
      setError('ليس لديك صلاحية إدارة طاقم المرافقات (makeup.manage_bridal_party).');
      return;
    }

    if (!memberName.trim()) {
      setError('يرجى إدخال اسم المرافقة.');
      return;
    }

    const price = Math.max(0, parseFloat(servicePrice) || 0);
    const dur = Math.max(15, parseInt(serviceDuration) || 60);

    const [startH, startM] = startTime.split(':').map((v) => parseInt(v, 10));
    const endMinutes = startH * 60 + startM + dur;
    const endH = String(Math.floor((endMinutes % (24 * 60)) / 60)).padStart(2, '0');
    const endM = String(endMinutes % 60).padStart(2, '0');
    const endTime = `${endH}:${endM}`;

    const assignedArt = artists.find((a) => a.id === assignedArtistId);

    const newMember: BridalPartyMember = {
      id: `bpm_${Date.now()}`,
      name: memberName.trim(),
      role: memberRole,
      phone: memberPhone.trim() || undefined,
      requestedServices: [
        {
          serviceId: `srv_${Date.now()}`,
          serviceName: serviceName.trim(),
          durationMinutes: dur,
          price,
          category: memberRole === 'bride' ? 'bridal' : 'soiree',
        },
      ],
      assignedArtistId: assignedArtistId || undefined,
      assignedArtistName: assignedArt?.name || undefined,
      scheduledStartTime: startTime,
      scheduledEndTime: endTime,
      status: 'pending',
      addOnsTotal: 0,
      totalAmount: price,
    };

    const targetRoster: BridalPartyRoster = currentRoster || {
      id: `roster_${selectedBookingId}`,
      bookingId: selectedBookingId,
      businessId,
      providerId: currentBusiness?.providerId || '',
      weddingDate: new Date().toISOString().split('T')[0],
      readyByTime: '17:00',
      members: [],
      totalMembers: 0,
      totalRevenue: 0,
      estimatedTotalDurationMinutes: 0,
      createdAt: new Date().toISOString(),
    };

    const updatedMembers = [...targetRoster.members, newMember];
    try {
      makeupV2Storage.saveBridalPartyRoster(
        {
          ...targetRoster,
          members: updatedMembers,
        },
        currentUser?.id
      );
      setMemberModalOpen(false);
      setMemberName('');
      setMemberPhone('');
    } catch (err: any) {
      setError(err.message || 'حدث خطأ أثناء حفظ العضو');
    }
  };

  const roleLabels: Record<BridalPartyRole, string> = {
    bride: 'العروس',
    maid_of_honor: 'وصيفة الشرف (Maid of Honor)',
    bridesmaid: 'وصيفة (Bridesmaid)',
    mother_of_bride: 'والدة العروس',
    mother_of_groom: 'والدة العريس',
    sister: 'أخت العروس / العريس',
    flower_girl: 'وصيفة صغيرة (Flower Girl)',
    guest: 'ضيفة خاصة',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-purple-50 text-[#582F8E] rounded-xl">
              <HeartHandshake className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800">إدارة مرافقات العروس (Bridal Party Coordination)</h1>
              <p className="text-sm text-slate-500 mt-0.5">
                توزيع الخدمات والجدول الزمني التتابعي للعروس ووصيفاتها وأمهات العروسين
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedBookingId}
            onChange={(e) => setSelectedBookingId(e.target.value)}
            className="px-4 py-2 border border-slate-300 rounded-xl text-sm font-medium text-slate-700 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#582F8E]"
          >
            {bookings.length === 0 ? (
              <option value="">لا توجد حجوزات تجميل حالية</option>
            ) : (
              bookings.map((b) => (
                <option key={b.id} value={b.id}>
                  عقد {b.bookingNumber} - {b.eventDate} ({b.makeupDetails?.artistName})
                </option>
              ))
            )}
          </select>

          <Button
            onClick={() => setMemberModalOpen(true)}
            disabled={!selectedBookingId}
            className="bg-[#582F8E] hover:bg-[#4a267a] text-white flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            إضافة مرافقة جديدة
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 block mb-1">إجمالي الطاقم والمرافقات</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-800">{currentRoster?.totalMembers || 0}</span>
            <span className="text-xs text-slate-500">أفراد</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 block mb-1">إجمالي إيرادات المرافقات</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#582F8E]">
              {(currentRoster?.totalRevenue || 0).toLocaleString()}
            </span>
            <span className="text-xs text-slate-500">{currency}</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 block mb-1">الوقت الإجمالي المتوقع</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-800">
              {Math.round((currentRoster?.estimatedTotalDurationMinutes || 0) / 60)}
            </span>
            <span className="text-xs text-slate-500">ساعات عمل</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 block mb-1">موعد جهوزية العروس للزفة</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-emerald-600">{currentRoster?.readyByTime || '17:00'}</span>
            <span className="text-xs text-slate-500">Ready-by Time</span>
          </div>
        </div>
      </div>

      {/* Roster Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <Users className="w-5 h-5 text-[#582F8E]" />
            جدول مواعيد وخدمات طاقم العروس المعتمد
          </h2>
        </div>

        {!currentRoster || currentRoster.members.length === 0 ? (
          <div className="text-center py-12 text-slate-400">
            <HeartHandshake className="w-12 h-12 mx-auto mb-3 opacity-30 text-purple-600" />
            <p className="text-sm font-medium">لم يتم تسجيل مرافقات لهذا الحجز بعد.</p>
            <p className="text-xs text-slate-400 mt-1">انقر على "إضافة مرافقة جديدة" لجدولة وصيفات العروس.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-4">المرافقة</th>
                  <th className="py-3.5 px-4">صلة القرابة / الدور</th>
                  <th className="py-3.5 px-4">الخدمات المطلوبة</th>
                  <th className="py-3.5 px-4">الخبيرة / المساعدة</th>
                  <th className="py-3.5 px-4">الموعد الزمني</th>
                  <th className="py-3.5 px-4">القيمة الإجمالية</th>
                  <th className="py-3.5 px-4">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {currentRoster.members.map((member) => (
                  <tr key={member.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3.5 px-4 font-medium text-slate-900">{member.name}</td>
                    <td className="py-3.5 px-4">
                      <span className="text-xs px-2.5 py-1 bg-purple-50 text-[#582F8E] rounded-md font-semibold">
                        {roleLabels[member.role] || member.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      {member.requestedServices.map((s) => s.serviceName).join(' + ')}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {member.assignedArtistName || 'غير محدد'}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs">
                      {member.scheduledStartTime} - {member.scheduledEndTime}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900">
                      {member.totalAmount.toLocaleString()} {currency}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1 text-xs text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-md font-medium">
                        <CheckCircle className="w-3.5 h-3.5" />
                        مجدولة
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {memberModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
            <h3 className="text-lg font-bold text-slate-800 mb-4">إضافة مرافقة لطاقم العروس</h3>

            {error && (
              <div className="p-3 mb-4 bg-red-50 text-red-700 text-xs rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            <form onSubmit={handleAddMember} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">اسم المرافقة</label>
                <input
                  type="text"
                  required
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  placeholder="مثال: ياسمين الشناوي (أخت العروس)"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#582F8E] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">الدور / القرابة</label>
                  <select
                    value={memberRole}
                    onChange={(e) => setMemberRole(e.target.value as BridalPartyRole)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#582F8E] focus:outline-none bg-white"
                  >
                    <option value="maid_of_honor">وصيفة الشرف (Maid of Honor)</option>
                    <option value="bridesmaid">وصيفة (Bridesmaid)</option>
                    <option value="mother_of_bride">والدة العروس</option>
                    <option value="mother_of_groom">والدة العريس</option>
                    <option value="sister">أخت العروس / العريس</option>
                    <option value="guest">مرافقة خاصة</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">رقم الهاتف (اختياري)</label>
                  <input
                    type="text"
                    value={memberPhone}
                    onChange={(e) => setMemberPhone(e.target.value)}
                    placeholder="+20 100 ..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#582F8E] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">الخدمة المطلوبة</label>
                <input
                  type="text"
                  value={serviceName}
                  onChange={(e) => setServiceName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#582F8E] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">السعر ({currency})</label>
                  <input
                    type="number"
                    min="0"
                    value={servicePrice}
                    onChange={(e) => setServicePrice(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#582F8E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">المدة (دقيقة)</label>
                  <input
                    type="number"
                    min="15"
                    step="15"
                    value={serviceDuration}
                    onChange={(e) => setServiceDuration(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#582F8E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">وقت البدء</label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#582F8E] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">الخبيرة أو المساعدة المخصصة</label>
                <select
                  value={assignedArtistId}
                  onChange={(e) => setAssignedArtistId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#582F8E] focus:outline-none bg-white"
                >
                  <option value="">تخصيص تلقائي حسب التوفر</option>
                  {artists.map((art) => (
                    <option key={art.id} value={art.id}>
                      {art.name} ({art.tier === 'assistant' ? 'مساعدة' : 'خبيرة'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setMemberModalOpen(false)}
                >
                  إلغاء
                </Button>
                <Button
                  type="submit"
                  className="bg-[#582F8E] hover:bg-[#4a267a] text-white"
                >
                  حفظ المرافقة
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
