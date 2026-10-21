import React from 'react';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { DJEvent } from '../types/v2';
import { djV2Storage } from '../services/djV2Storage';
import { storage } from '../../../services/storage';
import { Printer, Radio, MapPin, Users, Speaker, Disc, Calendar, Clock, CheckCircle } from 'lucide-react';

interface DJWaybillModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: DJEvent;
}

export const DJWaybillModal: React.FC<DJWaybillModalProps> = ({
  isOpen,
  onClose,
  event,
}) => {
  const booking = storage.getBookingById(event.bookingId);
  const customer = booking ? storage.getCustomerById(booking.customerId) : undefined;
  const musicBrief = djV2Storage.getMusicBriefByBookingId(event.bookingId);

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="أمر تشغيل وبوليصة حفل دي جي الميدانية (DJ Event Sheet)"
      maxWidth="xl"
    >
      <div className="space-y-6 text-slate-800 font-sans print:p-0" dir="rtl">
        {/* Printable Header */}
        <div className="border-b-2 border-purple-900 pb-4 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-black text-purple-900">منظومة Your Day Partner — قطاع الترفيه وهندسة الصوت</h2>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              وثيقة تشغيل وإسناد ميداني رسمية (DJ Event Operations Waybill)
            </p>
          </div>
          <div className="text-left font-mono">
            <span className="block text-sm font-bold text-slate-800">{event.bookingNumber}</span>
            <span className="text-xs text-slate-500">تاريخ الإصدار: {new Date().toLocaleDateString('ar-EG')}</span>
          </div>
        </div>

        {/* Commercial & Customer Summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
          <div>
            <span className="block text-slate-500 mb-0.5">اسم العميل / العريس:</span>
            <span className="font-bold text-slate-800 text-sm">{customer?.name || 'العميل الكريم'}</span>
          </div>
          <div>
            <span className="block text-slate-500 mb-0.5">رقم الهاتف:</span>
            <span className="font-bold font-mono text-slate-800">{customer?.phone || 'غير مسجل'}</span>
          </div>
          <div>
            <span className="block text-slate-500 mb-0.5">تاريخ الحفل المعتمد:</span>
            <span className="font-bold font-mono text-purple-900 text-sm">{event.eventDate}</span>
          </div>
          <div>
            <span className="block text-slate-500 mb-0.5">نوع المناسبة:</span>
            <span className="font-bold text-slate-800">
              {event.eventType === 'wedding' ? 'حفل زفاف رئيسي' : event.eventType === 'engagement' ? 'حفل خطوبة' : 'مناسبة خاصة'}
            </span>
          </div>
        </div>

        {/* Operational Timing Schedule */}
        <div className="bg-purple-50/50 p-4 rounded-xl border border-purple-200 text-xs">
          <h4 className="font-bold text-purple-950 mb-2 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-purple-800" />
            <span>الجدول الزمني للتشغيل الميداني وتوقيتات القاعة</span>
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
            <div className="bg-white p-2 rounded-lg border border-purple-100">
              <span className="block text-[11px] text-slate-500">وصول وتركيب (Setup)</span>
              <span className="font-bold font-mono text-purple-900">{event.setupStartTime}</span>
            </div>
            <div className="bg-white p-2 rounded-lg border border-purple-100">
              <span className="block text-[11px] text-slate-500">فحص الصوت (Soundcheck)</span>
              <span className="font-bold font-mono text-purple-900">{event.soundcheckStartTime}</span>
            </div>
            <div className="bg-white p-2 rounded-lg border border-purple-100">
              <span className="block text-[11px] text-slate-500">بدء الحفل (Live)</span>
              <span className="font-bold font-mono text-purple-900 text-sm">{event.eventStartTime}</span>
            </div>
            <div className="bg-white p-2 rounded-lg border border-purple-100">
              <span className="block text-[11px] text-slate-500">نهاية الحفل</span>
              <span className="font-bold font-mono text-purple-900 text-sm">{event.eventEndTime}</span>
            </div>
            <div className="bg-white p-2 rounded-lg border border-purple-100">
              <span className="block text-[11px] text-slate-500">الفك والمغادرة</span>
              <span className="font-bold font-mono text-purple-900">{event.breakdownEndTime}</span>
            </div>
          </div>
        </div>

        {/* Venue Technical Profile */}
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs space-y-1">
          <h4 className="font-bold text-slate-900 mb-1 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-purple-700" />
            <span>بيانات موقع الحفل والقاعة</span>
          </h4>
          <p><span className="text-slate-500">القاعة:</span> <span className="font-bold">{event.venueName}</span> {event.venueAddress ? `· ${event.venueAddress}` : ''}</p>
          {event.technicalRequirements && (
            <p className="pt-1"><span className="text-slate-500">المتطلبات الفنية:</span> {event.technicalRequirements}</p>
          )}
          {event.specialInstructions && (
            <p><span className="text-slate-500">تعليمات خاصة:</span> {event.specialInstructions}</p>
          )}
        </div>

        {/* Crew Assignments */}
        <div className="space-y-2">
          <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
            <Users className="w-4 h-4 text-purple-700" />
            <span>طاقم العمل المسند للحفل</span>
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs">
            {event.crewAssignments.map((crew, idx) => (
              <div key={idx} className="bg-white p-2.5 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-800 block">{crew.crewName}</span>
                  <span className="text-slate-500 text-[11px]">[{crew.role}]</span>
                </div>
                <span className="text-slate-400 font-mono text-[11px]">حضور: {crew.callTime}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Equipment Manifest */}
        <div className="space-y-2">
          <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
            <Speaker className="w-4 h-4 text-purple-700" />
            <span>بيان وتجهيزات المعدات المسلمة للحفل</span>
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs">
            {event.equipmentAssignments.map((eq, idx) => (
              <div key={idx} className="bg-white p-2.5 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-800 block">{eq.equipmentName}</span>
                  <span className="text-slate-500 text-[11px]">تصنيف: {eq.category}</span>
                </div>
                <div className="text-left font-mono">
                  <span className="font-bold text-purple-900">{eq.quantity} وحدة</span>
                  {eq.isSerialized && eq.serialNumber && (
                    <span className="block text-[10px] text-slate-400">{eq.serialNumber}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Music Brief Moments Summary */}
        {musicBrief && (
          <div className="bg-purple-50/40 p-4 rounded-xl border border-purple-200 text-xs space-y-2">
            <h4 className="font-bold text-purple-950 flex items-center gap-1.5">
              <Disc className="w-4 h-4 text-purple-700" />
              <span>ملخص بريف وفقرات الأغاني الرئيسية</span>
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="bg-white p-2 rounded-lg border border-purple-100">
                <span className="text-slate-400 text-[10px] block">زفة العروسة:</span>
                <span className="font-semibold text-slate-800">{musicBrief.moments?.brideEntranceSong || 'اختيار الدي جي'}</span>
              </div>
              <div className="bg-white p-2 rounded-lg border border-purple-100">
                <span className="text-slate-400 text-[10px] block">السلو (First Dance):</span>
                <span className="font-semibold text-slate-800">{musicBrief.moments?.firstDanceSong || 'اختيار الدي جي'}</span>
              </div>
              <div className="bg-white p-2 rounded-lg border border-purple-100">
                <span className="text-slate-400 text-[10px] block">تقطيع التورتة:</span>
                <span className="font-semibold text-slate-800">{musicBrief.moments?.cakeCuttingSong || 'اختيار الدي جي'}</span>
              </div>
              <div className="bg-white p-2 rounded-lg border border-purple-100">
                <span className="text-slate-400 text-[10px] block">رمي البوكيه:</span>
                <span className="font-semibold text-slate-800">{musicBrief.moments?.bouquetTossSong || 'اختيار الدي جي'}</span>
              </div>
            </div>
          </div>
        )}

        {/* Signature & Acknowledgment */}
        <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-200 text-xs text-center">
          <div>
            <span className="block text-slate-500 mb-8">مسؤول الحركة وتفريغ المعدات</span>
            <div className="border-b border-dashed border-slate-400 w-3/4 mx-auto mb-1"></div>
            <span className="text-[11px] text-slate-400">التوقيع والتاريخ</span>
          </div>
          <div>
            <span className="block text-slate-500 mb-8">فنان / مهندس دي جي الحفل</span>
            <div className="border-b border-dashed border-slate-400 w-3/4 mx-auto mb-1"></div>
            <span className="text-[11px] text-slate-400">التوقيع والتاريخ</span>
          </div>
          <div>
            <span className="block text-slate-500 mb-8">مدير العمليات والتشغيل</span>
            <div className="border-b border-dashed border-slate-400 w-3/4 mx-auto mb-1"></div>
            <span className="text-[11px] text-slate-400">الاعتماد الرسمي</span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 print:hidden">
          <Button type="button" variant="outline" onClick={onClose}>
            إغلاق
          </Button>
          <Button type="button" onClick={handlePrint} className="bg-purple-800 hover:bg-purple-900 text-white font-bold flex items-center gap-2">
            <Printer className="w-4 h-4" />
            <span>طباعة بوليصة التشغيل</span>
          </Button>
        </div>
      </div>
    </Modal>
  );
};
