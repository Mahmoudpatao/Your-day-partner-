import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { flowerV2Storage } from '../services/flowerV2Storage';
import { FloralDispatchWaybillV2, FloralDispatchStatus } from '../types/v2';
import {
  Truck,
  MapPin,
  Calendar,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Navigation,
  ShieldCheck,
  UserCheck,
  Phone,
  FileText,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Modal } from '../../../components/common/Modal';

export const FlowerV2DispatchView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency, hasPermission, currentUser } = useAuth();
  const businessId = currentBusiness?.id || 'biz_flowers_1';

  const [waybills, setWaybills] = useState<FloralDispatchWaybillV2[]>(() =>
    flowerV2Storage.getWaybills(businessId, currentBranchId)
  );
  const [selectedWaybill, setSelectedWaybill] = useState<FloralDispatchWaybillV2 | null>(null);
  const [locatingId, setLocatingId] = useState<string | null>(null);

  const refreshWaybills = () => {
    setWaybills(flowerV2Storage.getWaybills(businessId, currentBranchId));
  };

  /**
   * Real browser geolocation arrival verification with manual fallback
   * 0 hardcoded fake coordinates!
   */
  const handleVerifyArrivalGPS = (waybill: FloralDispatchWaybillV2) => {
    setLocatingId(waybill.id);
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          flowerV2Storage.confirmDispatchArrival({
            waybillId: waybill.id,
            businessId,
            method: 'gps',
            coordinates: {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            },
            actingUserId: currentUser?.id,
          });
          setLocatingId(null);
          refreshWaybills();
        },
        (error) => {
          console.warn('Geolocation error / permission denied:', error);
          alert('تعذر الوصول إلى نظام تحديد المواقع (GPS). يمكنك استخدام زر "تأكيد يدوي" لتأكيد وصول فريق الزهور.');
          setLocatingId(null);
        },
        { timeout: 8000 }
      );
    } else {
      alert('المتصفح لا يدعم Geolocation، يرجى استخدام التأكيد اليدوي.');
      setLocatingId(null);
    }
  };

  const handleVerifyArrivalManual = (waybill: FloralDispatchWaybillV2) => {
    flowerV2Storage.confirmDispatchArrival({
      waybillId: waybill.id,
      businessId,
      method: 'manual',
      actingUserId: currentUser?.id,
    });
    refreshWaybills();
  };

  return (
    <div className="space-y-6 text-right" dir="rtl">
      {/* Header */}
      <div className="bg-white rounded-[16px] p-6 border border-[#E2E8F0] shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#F3EAFA] text-[#582F8E]">
              النقل المبرد والتركيب الميداني V2
            </span>
            <span className="text-xs text-[#64748B]">·</span>
            <span className="text-xs text-[#64748B]">بوالص الشحن Waybills، التتبع وتأكيد الوصول بالقاعة</span>
          </div>
          <h2 className="text-xl font-extrabold text-[#1E293B]">شحن وتجهيز قاعات الزفاف (Floral Dispatch & Setup)</h2>
          <p className="text-xs text-[#64748B]">
            جدولة مواعيد تحرك الفانات المبردة، وصول طاقم التنسيق إلى القاعة، تركيب الكوشة والسنتربيس، ومطابقة الموقع.
          </p>
        </div>
      </div>

      {/* Waybills Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {waybills.map((w) => {
          const isArrived = w.status === 'arrived' || w.status === 'setup_in_progress' || w.status === 'setup_completed';
          const isGpsVerified = w.arrivalVerificationMethod === 'gps';

          return (
            <div
              key={w.id}
              className="bg-white rounded-[16px] border border-[#E2E8F0] p-5 shadow-xs flex flex-col justify-between space-y-4 hover:border-[#582F8E]/40 transition-all"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-[#1E293B]">{w.waybillNumber}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                        w.status === 'setup_completed'
                          ? 'bg-emerald-50 text-emerald-700'
                          : w.status === 'setup_in_progress'
                          ? 'bg-indigo-50 text-indigo-700'
                          : w.status === 'arrived'
                          ? 'bg-blue-50 text-blue-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {w.status === 'setup_in_progress'
                        ? 'التركيب جاري بالقاعة'
                        : w.status === 'setup_completed'
                        ? 'اكتمل التركيب'
                        : w.status === 'arrived'
                        ? 'وصل الموقع'
                        : w.status}
                    </span>
                  </div>

                  <span className="text-xs font-semibold text-[#64748B]">
                    حجز #{w.bookingId}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-extrabold text-[#1E293B] flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#582F8E]" />
                    {w.venueName}
                  </h3>
                  <p className="text-xs text-[#64748B] mt-0.5">{w.venueAddress}</p>
                </div>

                {/* Logistics Info */}
                <div className="p-3 bg-[#F8FAFC] rounded-[10px] border border-[#E2E8F0] text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-[#64748B]">مركبة النقل:</span>
                    <span className="font-bold text-[#1E293B]">{w.vehicleReference || 'فان مبرد'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#64748B]">التحرك المقدر:</span>
                    <span className="font-bold text-[#1E293B]">{w.departureTime}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#64748B]">وقت التركيب بالقاعة:</span>
                    <span className="font-bold text-[#1E293B]">{w.setupStartTime}</span>
                  </div>
                  {w.actualArrivalTime && (
                    <div className="flex justify-between pt-1 border-t border-[#E2E8F0]">
                      <span className="text-[#64748B]">الوصول الفعلي:</span>
                      <span className="font-extrabold text-blue-700">
                        {w.actualArrivalTime} (
                        {isGpsVerified ? 'تم التحقق عبر GPS' : 'تم التأكيد يدوياً'}
                        )
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between">
                <div className="text-xs text-[#64748B] flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-[#64748B]" />
                  {w.venueContactPerson}: <strong>{w.venueContactPhone}</strong>
                </div>

                <div className="flex items-center gap-2">
                  {!isArrived && hasPermission('flower.manage_dispatch') && (
                    <>
                      <Button
                        size="sm"
                        className="bg-[#582F8E] hover:bg-[#43236e] text-white text-xs flex items-center gap-1"
                        disabled={locatingId === w.id}
                        onClick={() => handleVerifyArrivalGPS(w)}
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        {locatingId === w.id ? 'جاري التحديد...' : 'وصول عبر GPS'}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-xs border-[#E2E8F0] text-[#1E293B]"
                        onClick={() => handleVerifyArrivalManual(w)}
                      >
                        تأكيد يدوي
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
