import React, { useState, useMemo } from 'react';
import {
  Radio,
  Calendar,
  Clock,
  MapPin,
  Users,
  Speaker,
  Disc,
  Plus,
  Printer,
  ClipboardCheck,
  CheckCircle,
  AlertCircle,
  ChevronDown,
  Filter,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { djV2Storage } from '../services/djV2Storage';
import { DJEvent, DJEventStatus } from '../types/v2';
import { useAuth } from '../../../context/AuthContext';
import { DJEventModal } from '../components/DJEventModal';
import { DJWaybillModal } from '../components/DJWaybillModal';
import { DJMusicBriefModal } from '../components/DJMusicBriefModal';
import { DJInspectionModal } from '../components/DJInspectionModal';

export const DJEventsView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency, hasPermission } = useAuth();
  const businessId = currentBusiness?.id;
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [eventToEdit, setEventToEdit] = useState<DJEvent | null>(null);

  // Modals state
  const [activeWaybillEvent, setActiveWaybillEvent] = useState<DJEvent | null>(null);
  const [activeMusicBriefBookingId, setActiveMusicBriefBookingId] = useState<string | null>(null);
  const [activeInspection, setActiveInspection] = useState<{ eventId: string; type: 'pre_event' | 'post_event' } | null>(null);

  const [refreshKey, setRefreshKey] = useState(0);
  const reload = () => setRefreshKey((k) => k + 1);

  const events = useMemo(() => {
    if (!businessId) return [];
    return djV2Storage.getEvents(businessId, branchId);
  }, [businessId, branchId, refreshKey]);

  const filteredEvents = useMemo(() => {
    return events.filter((e) => {
      if (selectedStatus !== 'all' && e.operationalStatus !== selectedStatus) return false;
      return true;
    });
  }, [events, selectedStatus]);

  const getStatusBadge = (status: DJEventStatus) => {
    switch (status) {
      case 'scheduled':
        return { label: 'مجدول رسمياً', color: 'bg-blue-50 text-blue-800 border-blue-200' };
      case 'setup':
        return { label: 'مرحلة التركيب', color: 'bg-amber-50 text-amber-800 border-amber-200' };
      case 'soundcheck':
        return { label: 'فحص الصوت', color: 'bg-indigo-50 text-indigo-800 border-indigo-200' };
      case 'live':
        return { label: 'الحفل مباشر (Live)', color: 'bg-purple-100 text-purple-900 border-purple-300 animate-pulse font-black' };
      case 'breakdown':
        return { label: 'تفكيك وتحميل', color: 'bg-orange-50 text-orange-800 border-orange-200' };
      case 'completed':
        return { label: 'مكتمل ومستلم', color: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
      case 'cancelled':
        return { label: 'ملغي', color: 'bg-slate-100 text-slate-600 border-slate-200' };
      default:
        return { label: status, color: 'bg-slate-50 text-slate-700 border-slate-200' };
    }
  };

  const handleUpdateStatus = (eventId: string, newStatus: DJEventStatus) => {
    try {
      djV2Storage.updateEventStatus(eventId, newStatus);
      reload();
    } catch (err: any) {
      alert(err.message || 'حدث خطأ أثناء تحديث حالة الحفل');
    }
  };

  return (
    <div className="space-y-6 text-slate-800 font-sans" dir="rtl">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <Radio className="w-7 h-7 text-purple-700" />
            <span>تشغيل وإدارة حفلات الدي جي الميدانية V2 (DJ Operations)</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            متابعة مراحل التركيب، مهندسي الصوت، فحص الترددات، الحفل المباشر، وتفكيك المعدات
          </p>
        </div>

        <Button
          onClick={() => {
            setEventToEdit(null);
            setIsEventModalOpen(true);
          }}
          className="bg-purple-800 hover:bg-purple-900 text-white font-bold flex items-center gap-2 px-5 py-2.5 rounded-xl self-start sm:self-auto"
        >
          <Plus className="w-5 h-5" />
          <span>جدولة تشغيل حفل V2</span>
        </Button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {[
          { key: 'all', label: 'كافة الحفلات' },
          { key: 'scheduled', label: 'مجدولة' },
          { key: 'setup', label: 'قيد التركيب' },
          { key: 'soundcheck', label: 'فحص الصوت' },
          { key: 'live', label: 'مباشر (Live)' },
          { key: 'breakdown', label: 'تفكيك المعدات' },
          { key: 'completed', label: 'مكتملة' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setSelectedStatus(tab.key)}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all whitespace-nowrap ${
              selectedStatus === tab.key
                ? 'bg-purple-900 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Events List */}
      {filteredEvents.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-3">
          <Radio className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-700">لا توجد حفلات تشغيلية في هذا القسم</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            قم بجدولة مهام التشغيل الميداني وتسكين الفنيين والمعدات للحفلات المعتمدة
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredEvents.map((event) => {
            const badge = getStatusBadge(event.operationalStatus);

            return (
              <div
                key={event.id}
                className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs hover:border-purple-300 transition-all space-y-4"
              >
                {/* Event Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-sm bg-purple-50 text-purple-900 px-3 py-1.5 rounded-xl border border-purple-200">
                      {event.bookingNumber}
                    </span>
                    <div>
                      <h3 className="font-bold text-base text-slate-900">{event.venueName}</h3>
                      <div className="flex items-center gap-3 text-xs text-slate-500 mt-0.5">
                        <span className="flex items-center gap-1 font-mono">
                          <Calendar className="w-3.5 h-3.5 text-purple-700" />
                          <span>{event.eventDate}</span>
                        </span>
                        <span>·</span>
                        <span>{event.venueAddress || 'القاهرة'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className={`text-xs font-bold px-3 py-1 rounded-xl border ${badge.color}`}>
                      {badge.label}
                    </span>

                    {/* Operational Status Quick Transition Select */}
                    <select
                      value={event.operationalStatus}
                      onChange={(e) => handleUpdateStatus(event.id, e.target.value as DJEventStatus)}
                      className="text-xs font-bold bg-slate-50 border border-slate-300 text-slate-700 rounded-xl px-2.5 py-1.5 focus:ring-2 focus:ring-purple-700"
                    >
                      <option value="scheduled">تحديث: مجدول</option>
                      <option value="setup">تحديث: بدء التركيب (Setup)</option>
                      <option value="soundcheck">تحديث: فحص الصوت (Soundcheck)</option>
                      <option value="live">تحديث: انطلاق الحفل (Live)</option>
                      <option value="breakdown">تحديث: بدء التفكيك (Breakdown)</option>
                      <option value="completed">تحديث: اكتمال واستلام</option>
                      <option value="cancelled">إلغاء الحفل</option>
                    </select>
                  </div>
                </div>

                {/* Operational Details Grid */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
                  {/* Column 1: Timeline */}
                  <div className="space-y-1 bg-slate-50 p-3 rounded-xl border border-slate-200/60">
                    <span className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-purple-700" />
                      <span>المواعيد التشغيلية:</span>
                    </span>
                    <p className="flex justify-between text-slate-600">
                      <span>التركيب:</span> <span className="font-mono font-bold">{event.setupStartTime}</span>
                    </p>
                    <p className="flex justify-between text-slate-600">
                      <span>فحص الصوت:</span> <span className="font-mono font-bold">{event.soundcheckStartTime}</span>
                    </p>
                    <p className="flex justify-between text-purple-900 font-bold">
                      <span>بدء الحفل:</span> <span className="font-mono">{event.eventStartTime}</span>
                    </p>
                    <p className="flex justify-between text-purple-900 font-bold">
                      <span>نهاية الحفل:</span> <span className="font-mono">{event.eventEndTime}</span>
                    </p>
                  </div>

                  {/* Column 2: Crew Assignments */}
                  <div className="space-y-1 bg-slate-50 p-3 rounded-xl border border-slate-200/60">
                    <span className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-purple-700" />
                      <span>طاقم العمل المسند ({event.crewAssignments.length}):</span>
                    </span>
                    {event.crewAssignments.length === 0 ? (
                      <p className="text-slate-400">لم يسند فنيين بعد</p>
                    ) : (
                      event.crewAssignments.map((c, i) => (
                        <div key={i} className="flex justify-between text-slate-600">
                          <span className="truncate">{c.crewName}</span>
                          <span className="text-slate-400">[{c.role}]</span>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Column 3: Equipment Manifest */}
                  <div className="space-y-1 bg-slate-50 p-3 rounded-xl border border-slate-200/60">
                    <span className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                      <Speaker className="w-3.5 h-3.5 text-purple-700" />
                      <span>المعدات المخصصة ({event.equipmentAssignments.length}):</span>
                    </span>
                    {event.equipmentAssignments.length === 0 ? (
                      <p className="text-slate-400">لم تخصص معدات بعد</p>
                    ) : (
                      event.equipmentAssignments.slice(0, 3).map((e, i) => (
                        <div key={i} className="flex justify-between text-slate-600">
                          <span className="truncate">{e.equipmentName}</span>
                          <span className="font-bold">{e.quantity} وحدة</span>
                        </div>
                      ))
                    )}
                    {event.equipmentAssignments.length > 3 && (
                      <span className="text-purple-700 block font-semibold text-[11px]">
                        + {event.equipmentAssignments.length - 3} معدات إضافية
                      </span>
                    )}
                  </div>

                  {/* Column 4: Quick Action Controls */}
                  <div className="flex flex-col justify-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setActiveWaybillEvent(event)}
                      className="text-xs font-bold flex items-center justify-center gap-1.5 py-2 border-purple-200 text-purple-800 hover:bg-purple-50"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>بوليصة التشغيل (Waybill)</span>
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setActiveMusicBriefBookingId(event.bookingId)}
                      className="text-xs font-bold flex items-center justify-center gap-1.5 py-2 border-slate-300 text-slate-700 hover:bg-slate-50"
                    >
                      <Disc className="w-3.5 h-3.5 text-purple-700" />
                      <span>بريف الأغاني والموسيقى</span>
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setActiveInspection({ eventId: event.id, type: 'post_event' })}
                      className="text-xs font-bold flex items-center justify-center gap-1.5 py-2 border-emerald-300 text-emerald-800 hover:bg-emerald-50"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5 text-emerald-600" />
                      <span>محضر فحص المعدات</span>
                    </Button>
                  </div>
                </div>

                {/* Footer Controls */}
                <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setEventToEdit(event);
                      setIsEventModalOpen(true);
                    }}
                    className="font-bold text-purple-800 hover:text-purple-950 transition-colors"
                  >
                    تعديل بيانات الحفل وتسكين الطاقم
                  </button>

                  <div className="text-slate-400 font-mono text-[11px]">
                    تمت الجدولة: {new Date(event.createdAt).toLocaleDateString('ar-EG')}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Event Modal */}
      {isEventModalOpen && (
        <DJEventModal
          isOpen={isEventModalOpen}
          onClose={() => setIsEventModalOpen(false)}
          eventToEdit={eventToEdit}
          onSaved={reload}
        />
      )}

      {/* Waybill Modal */}
      {activeWaybillEvent && (
        <DJWaybillModal
          isOpen={!!activeWaybillEvent}
          onClose={() => setActiveWaybillEvent(null)}
          event={activeWaybillEvent}
        />
      )}

      {/* Music Brief Modal */}
      {activeMusicBriefBookingId && (
        <DJMusicBriefModal
          isOpen={!!activeMusicBriefBookingId}
          onClose={() => setActiveMusicBriefBookingId(null)}
          bookingId={activeMusicBriefBookingId}
          onSaved={reload}
        />
      )}

      {/* Inspection Modal */}
      {activeInspection && (
        <DJInspectionModal
          isOpen={!!activeInspection}
          onClose={() => setActiveInspection(null)}
          eventId={activeInspection.eventId}
          type={activeInspection.type}
          onSaved={reload}
        />
      )}
    </div>
  );
};
