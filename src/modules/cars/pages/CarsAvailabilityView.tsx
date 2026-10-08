import React, { useState, useMemo, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { carStorage } from '../services/carStorage';
import { storage } from '../../../services/storage';
import { Vehicle, Driver } from '../types';
import { Booking } from '../../../types';
import { Button } from '../../../components/common/Button';
import { Input, Select } from '../../../components/common/FormInputs';
import {
  CalendarDays,
  Clock,
  Car,
  UserCheck,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  Sparkles,
} from 'lucide-react';

export const CarsAvailabilityView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency } = useAuth();
  const businessId = currentBusiness?.id || 'biz_cars_1';
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const vehicles = useMemo(() => carStorage.getVehicles(businessId, branchId), [businessId, branchId]);
  const drivers = useMemo(() => carStorage.getDrivers(businessId, branchId), [businessId, branchId]);

  const [selectedDate, setSelectedDate] = useState(() => {
    return '2026-10-25';
  });

  // Conflict Simulator State
  const [simVehicleId, setSimVehicleId] = useState('');
  const [simDriverId, setSimDriverId] = useState('');
  const [simWithDriver, setSimWithDriver] = useState(true);
  const [simDate, setSimDate] = useState('2026-10-25');
  const [simStartTime, setSimStartTime] = useState('18:00');
  const [simEndTime, setSimEndTime] = useState('23:00');

  useEffect(() => {
    if (vehicles.length > 0 && !simVehicleId) {
      setSimVehicleId(vehicles[0].id);
    }
    if (drivers.length > 0 && !simDriverId) {
      setSimDriverId(drivers[0].id);
    }
  }, [vehicles, drivers]);

  // Query actual active bookings
  const allCarBookings = useMemo(() => {
    return storage.getBookings(businessId).filter((b) => !!b.carDetails && b.status !== 'cancelled');
  }, [businessId]);

  const dateBookings = useMemo(() => {
    return allCarBookings.filter((b) => b.eventDate === selectedDate);
  }, [allCarBookings, selectedDate]);

  // Live Simulation Result
  const simResult = useMemo(() => {
    if (!simVehicleId || !simDate || !simStartTime || !simEndTime) {
      return { isAvailable: true };
    }
    return carStorage.checkTripAvailability({
      vehicleId: simVehicleId,
      driverId: simWithDriver ? simDriverId : undefined,
      withDriver: simWithDriver,
      eventDate: simDate,
      startTime: simStartTime,
      endTime: simEndTime,
      preparationBufferMinutes: 60,
      postTripBufferMinutes: 45,
    });
  }, [simVehicleId, simDriverId, simWithDriver, simDate, simStartTime, simEndTime]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-lg font-bold text-[#1E293B] flex items-center gap-2">
          <CalendarDays className="w-5 h-5 text-[#582F8E]" />
          <span>جدول التوفر والتقويم ومحاكي التضارب (Fleet Availability & Conflict Engine)</span>
        </h2>
        <p className="text-xs text-[#64748B]">
          فحص جاهزية السيارات والسائقين، واختبار فترات التجهيز والفك لضمان عدم التعارض المزدوج
        </p>
      </div>

      {/* Conflict Simulator Tool */}
      <div className="bg-white p-5 rounded-2xl border border-purple-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[#582F8E]">
            <Sparkles className="w-4 h-4" />
            <span>محاكي التعارض الفوري لمشاوير الزفاف (Real-time Conflict Simulator)</span>
          </div>
          <span className="text-[11px] text-[#64748B]">
            يشمل هوامش التجهيز (60 دقيقة) وفحص العودة (45 دقيقة)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
          <div>
            <label className="font-bold text-[#1E293B] block mb-1">السيارة المراد فحصها:</label>
            <select
              value={simVehicleId}
              onChange={(e) => setSimVehicleId(e.target.value)}
              className="w-full p-2 border border-[#E2E8F0] rounded-xl text-xs bg-white"
            >
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.make} {v.model} ({v.plateNumber})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="font-bold text-[#1E293B] block mb-1">السائق المطلوب:</label>
            <select
              value={simDriverId}
              onChange={(e) => setSimDriverId(e.target.value)}
              disabled={!simWithDriver}
              className="w-full p-2 border border-[#E2E8F0] rounded-xl text-xs bg-white disabled:bg-slate-50"
            >
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="font-bold text-[#1E293B] block mb-1">تاريخ المشوار:</label>
            <input
              type="date"
              value={simDate}
              onChange={(e) => setSimDate(e.target.value)}
              className="w-full p-2 border border-[#E2E8F0] rounded-xl text-xs bg-white"
            />
          </div>

          <div>
            <label className="font-bold text-[#1E293B] block mb-1">وقت البدء:</label>
            <input
              type="time"
              value={simStartTime}
              onChange={(e) => setSimStartTime(e.target.value)}
              className="w-full p-2 border border-[#E2E8F0] rounded-xl text-xs bg-white"
            />
          </div>

          <div>
            <label className="font-bold text-[#1E293B] block mb-1">وقت الانتهاء:</label>
            <input
              type="time"
              value={simEndTime}
              onChange={(e) => setSimEndTime(e.target.value)}
              className="w-full p-2 border border-[#E2E8F0] rounded-xl text-xs bg-white"
            />
          </div>

          <div className="flex flex-col justify-end">
            <label className="flex items-center gap-2 cursor-pointer pb-2 text-[11px] font-semibold text-[#1E293B]">
              <input
                type="checkbox"
                checked={simWithDriver}
                onChange={(e) => setSimWithDriver(e.target.checked)}
                className="w-4 h-4 text-[#582F8E] rounded"
              />
              <span>شامل سائق</span>
            </label>
          </div>
        </div>

        {/* Simulator Feedback Result Banner */}
        <div
          className={`p-4 rounded-xl border flex items-start gap-3 transition-colors ${
            simResult.isAvailable
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          {simResult.isAvailable ? (
            <>
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-xs">الموعد متاح بالكامل وجاهز للحجز (Available)</h4>
                <p className="text-[11px] text-emerald-700 mt-0.5">
                  السيارة والسائق متاحان في التاريخ والتوقيت المحدد بدون أي تضارب مع مشاوير أخرى، مع احتساب هوامش التجهيز والعودة.
                </p>
              </div>
            </>
          ) : (
            <>
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-xs">تعارض في المواعيد أو التوفر (Conflict Detected)</h4>
                <p className="text-[11px] text-red-700 mt-0.5">
                  {simResult.conflictReason}
                </p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Schedule by Date */}
      <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-[#F1F5F9] pb-3">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#582F8E]" />
            <h3 className="text-sm font-extrabold text-[#1E293B]">
              جدول مشاوير وحجوزات اليوم المحدد ({selectedDate})
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#64748B]">تغيير تاريخ العرض:</span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="text-xs p-1.5 border border-[#E2E8F0] rounded-lg"
            />
          </div>
        </div>

        {dateBookings.length > 0 ? (
          <div className="space-y-3">
            {dateBookings.map((b) => (
              <div
                key={b.id}
                className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-[#582F8E]">{b.bookingNumber}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      مؤكد
                    </span>
                  </div>
                  <h4 className="text-sm font-extrabold text-[#1E293B]">
                    {b.carDetails?.vehicleName}
                  </h4>
                  <div className="flex items-center gap-4 text-xs text-[#64748B]">
                    <span>السائق: <strong className="text-[#1E293B]">{b.carDetails?.driverName || 'بدون سائق'}</strong></span>
                    <span>من: <strong>{b.carDetails?.pickupLocation}</strong></span>
                    <span>إلى: <strong>{b.carDetails?.destinationLocation}</strong></span>
                  </div>
                </div>

                <div className="text-left shrink-0">
                  <div className="text-xs font-bold text-[#1E293B] bg-white px-3 py-1.5 rounded-lg border border-[#E2E8F0]">
                    {b.startTime} ➔ {b.endTime}
                  </div>
                  <span className="text-[11px] text-[#64748B] block mt-1">
                    المدة: {b.carDetails?.durationHours} ساعات
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-10 text-xs text-[#64748B]">
            لا توجد أي رحلات أو مشاوير سيارات مسجلة بتاريخ {selectedDate}
          </div>
        )}
      </div>
    </div>
  );
};
