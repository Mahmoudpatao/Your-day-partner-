import React, { useState, useMemo } from 'react';
import {
  Clock,
  Calendar,
  Plus,
  CheckCircle2,
  AlertTriangle,
  User,
  Shirt,
  Sparkles,
  MapPin,
  Flame,
  ArrowRight,
  ArrowLeft,
  Filter,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { SmartFittingModal } from '../components/SmartFittingModal';
import { FittingRoomModal } from '../components/FittingRoomModal';
import { dressV2Storage } from '../services/dressV2Storage';
import { dressStorage } from '../services/dressStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { SmartFittingAppointment, FittingRoom, AtelierWorkloadMetrics } from '../types/v2';

export const DressSmartFittingsView: React.FC = () => {
  const { currentBusiness, currentProvider, hasPermission } = useAuth();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [isFittingModalOpen, setIsFittingModalOpen] = useState(false);
  const [isRoomModalOpen, setIsRoomModalOpen] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<SmartFittingAppointment | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const customers = storage.getCustomers(currentProvider?.id);
  const dresses = dressStorage.getDresses(currentBusiness?.id);
  const employees = storage.getEmployees(currentProvider?.id);
  const rooms = useMemo(() => {
    return dressV2Storage.getFittingRooms(currentBusiness?.id);
  }, [currentBusiness?.id, refreshKey]);

  const appointments = useMemo(() => {
    return dressV2Storage.getSmartFittings(currentBusiness?.id, undefined, selectedDate);
  }, [currentBusiness?.id, selectedDate, refreshKey]);

  const workload: AtelierWorkloadMetrics = useMemo(() => {
    if (!currentBusiness?.id) {
      return {
        date: selectedDate,
        totalAppointments: 0,
        totalHoursBooked: 0,
        roomUtilizationPct: 0,
        stylistUtilizationPct: 0,
        workloadStatus: 'normal' as const,
      };
    }
    return dressV2Storage.calculateDailyWorkload(currentBusiness.id, undefined, selectedDate);
  }, [currentBusiness?.id, selectedDate, refreshKey]);

  const handleNextDay = () => {
    const cur = new Date(selectedDate);
    cur.setDate(cur.getDate() + 1);
    setSelectedDate(cur.toISOString().split('T')[0]);
  };

  const handlePrevDay = () => {
    const cur = new Date(selectedDate);
    cur.setDate(cur.getDate() - 1);
    setSelectedDate(cur.toISOString().split('T')[0]);
  };

  const handleStatusChange = (appt: SmartFittingAppointment, status: SmartFittingAppointment['status']) => {
    dressV2Storage.saveSmartFitting({
      ...appt,
      status,
    });
    setRefreshKey((k) => k + 1);
  };

  return (
    <div className="space-y-6 text-[#1E293B] font-['Cairo']">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#1E293B] tracking-tight">
            جدول البروفات الذكي ومنع التعارضات (Smart Fitting Scheduler)
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            محرك زمني ذكي لمنع التضارب في أجنحة القياس ومواعيد الستايلست، وتوزيع ضغط بروفات الأتيليه
          </p>
        </div>

        <div className="flex items-center gap-2">
          {hasPermission('dress.edit') && (
            <Button
              variant="outline"
              icon={<MapPin className="w-4 h-4" />}
              onClick={() => setIsRoomModalOpen(true)}
            >
              إدارة أجنحة البروفات
            </Button>
          )}

          {hasPermission('dress.manage_fittings') && (
            <Button
              variant="primary"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => {
                setEditingAppointment(null);
                setIsFittingModalOpen(true);
              }}
            >
              حجز موعد بروفة ذكي
            </Button>
          )}
        </div>
      </div>

      {/* Date Navigation & Workload Indicator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        {/* Date Selector */}
        <div className="lg:col-span-5 p-3 bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs flex items-center justify-between">
          <button
            onClick={handlePrevDay}
            className="p-1.5 text-[#64748B] hover:text-[#582F8E] hover:bg-purple-50 rounded-lg transition-colors cursor-pointer"
            title="اليوم السابق"
          >
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="text-center">
            <span className="text-xs font-black text-[#1E293B] block">
              {new Date(selectedDate).toLocaleDateString('ar-EG', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="text-[11px] text-[#582F8E] bg-transparent border-none cursor-pointer focus:outline-none"
            />
          </div>

          <button
            onClick={handleNextDay}
            className="p-1.5 text-[#64748B] hover:text-[#582F8E] hover:bg-purple-50 rounded-lg transition-colors cursor-pointer"
            title="اليوم التالي"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>

        {/* Workload Indicator Card */}
        <div className="lg:col-span-7 p-3 bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white shrink-0 ${
                workload.workloadStatus === 'overloaded'
                  ? 'bg-rose-600'
                  : workload.workloadStatus === 'busy'
                  ? 'bg-amber-500'
                  : 'bg-emerald-600'
              }`}
            >
              <Flame className="w-5 h-5" />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-[#1E293B]">
                  مستوى ضغط الأتيليه:{' '}
                  {workload.workloadStatus === 'overloaded'
                    ? 'مرتفع جداً (Overloaded)'
                    : workload.workloadStatus === 'busy'
                    ? 'نشط / مزدحم (Busy)'
                    : 'طبيعي ومثالي (Normal)'}
                </span>
              </div>
              <p className="text-[11px] text-[#64748B]">
                إجمالي المواعيد: {workload.totalAppointments} بروفة ({workload.totalHoursBooked} ساعة عمل)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-bold text-left">
            <div>
              <span className="text-[10px] text-[#64748B] block">إشغال الغرف</span>
              <span className="text-[#582F8E]">{workload.roomUtilizationPct}%</span>
            </div>
            <div>
              <span className="text-[10px] text-[#64748B] block">إشغال الستايلست</span>
              <span className="text-[#582F8E]">{workload.stylistUtilizationPct}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Fitting Rooms Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {rooms.map((room) => {
          const roomAppointments = appointments.filter((a) => a.fittingRoomId === room.id && a.status !== 'cancelled');
          return (
            <div
              key={room.id}
              className="p-3 bg-white rounded-xl border border-[#E2E8F0] shadow-2xs space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#1E293B] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#582F8E]" />
                  {room.name}
                </span>
                {room.hasMirrors360 && (
                  <span className="text-[9px] px-1.5 py-0.5 bg-purple-50 text-[#582F8E] rounded font-bold">
                    360°
                  </span>
                )}
              </div>
              <div className="text-[11px] text-[#64748B] flex items-center justify-between">
                <span>سعة المرافقين: {room.capacity}</span>
                <span className="font-bold text-[#582F8E]">{roomAppointments.length} بروفة اليوم</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Timeline Appointments Cards */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold text-[#1E293B] flex items-center gap-1.5">
          <Clock className="w-4 h-4 text-[#582F8E]" />
          جدول مواعيد اليوم الزمني ({appointments.length} مواعيد)
        </h3>

        {appointments.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-2xl border border-[#E2E8F0] text-xs text-[#94A3B8] space-y-2">
            <div>لا توجد بروفات مجدولة في هذا التاريخ</div>
            <Button
              variant="outline"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => {
                setEditingAppointment(null);
                setIsFittingModalOpen(true);
              }}
            >
              جدولة موعد في هذا اليوم
            </Button>
          </div>
        ) : (
          appointments.map((appt) => {
            const cust = customers.find((c) => c.id === appt.customerId);
            const dress = dresses.find((d) => d.id === appt.dressId);
            const room = rooms.find((r) => r.id === appt.fittingRoomId);
            const stylist = employees.find((e) => e.id === appt.assignedStylistId);
            const tailor = employees.find((e) => e.id === appt.assignedTailorId);

            return (
              <div
                key={appt.id}
                className="p-4 bg-white rounded-2xl border border-[#E2E8F0] shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4 transition-all hover:border-purple-200"
              >
                {/* Time slot & Client */}
                <div className="flex items-start gap-4">
                  <div className="px-3 py-2 bg-purple-50 text-[#582F8E] rounded-xl text-center border border-purple-200 shrink-0">
                    <span className="text-xs font-black block">
                      {appt.startTime} - {appt.endTime}
                    </span>
                    <span className="text-[10px] text-[#64748B] block mt-0.5">فترة محجوزة</span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-[#1E293B]">
                        {cust?.name || 'العروس'} ({cust?.phone})
                      </h4>
                      <span className="text-[10px] font-bold px-2 py-0.5 bg-slate-100 text-[#1E293B] rounded-full">
                        {appt.fittingType}
                      </span>
                    </div>

                    <div className="text-xs text-[#64748B] flex flex-wrap items-center gap-2">
                      <span className="flex items-center gap-1 font-semibold text-[#582F8E]">
                        <Shirt className="w-3.5 h-3.5" />
                        {dress?.name} ({dress?.code})
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {room?.name}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        الستايلست: {stylist?.name || 'فريق الأتيليه'}
                      </span>
                      {tailor && (
                        <>
                          <span>•</span>
                          <span>الترزي: {tailor.name}</span>
                        </>
                      )}
                    </div>

                    {appt.clientNotes && (
                      <p className="text-[11px] text-[#582F8E] bg-purple-50/50 px-2 py-0.5 rounded-md inline-block">
                        ملاحظة: {appt.clientNotes}
                      </p>
                    )}
                  </div>
                </div>

                {/* Status & Actions */}
                <div className="flex items-center gap-2 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
                  <select
                    value={appt.status}
                    onChange={(e) => handleStatusChange(appt, e.target.value as SmartFittingAppointment['status'])}
                    className="text-xs p-1.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg font-bold text-[#582F8E] cursor-pointer"
                  >
                    <option value="scheduled">مجدول (Scheduled)</option>
                    <option value="checked_in">وصلت العروس (Checked In)</option>
                    <option value="in_progress">قيد البروفة (In Progress)</option>
                    <option value="completed">اكتملت بنجاح (Completed)</option>
                    <option value="cancelled">ملغي (Cancelled)</option>
                    <option value="no_show">لم تحضر (No Show)</option>
                  </select>

                  <button
                    onClick={() => {
                      setEditingAppointment(appt);
                      setIsFittingModalOpen(true);
                    }}
                    className="text-xs px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-[#1E293B] rounded-lg font-bold transition-colors cursor-pointer"
                  >
                    تعديل
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <SmartFittingModal
        isOpen={isFittingModalOpen}
        onClose={() => setIsFittingModalOpen(false)}
        appointment={editingAppointment}
        onSaved={() => setRefreshKey((k) => k + 1)}
      />

      <FittingRoomModal
        isOpen={isRoomModalOpen}
        onClose={() => setIsRoomModalOpen(false)}
        onSaved={() => setRefreshKey((k) => k + 1)}
      />
    </div>
  );
};
