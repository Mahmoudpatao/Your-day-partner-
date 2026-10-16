import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { accessoryStorage } from '../services/accessoryStorage';
import { Calendar, Clock, Filter, Search, ChevronLeft, ChevronRight, UserCheck } from 'lucide-react';
import { Button } from '../../../components/common/Button';

export const AccessoriesAvailabilityView: React.FC = () => {
  const { currentBusiness, currentBranch } = useAuth();
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [selectedProductId, setSelectedProductId] = useState<string>('all');

  const businessId = currentBusiness?.id || 'biz_accessories_1';
  const branchId = currentBranch?.id;

  const products = accessoryStorage.getProducts(businessId, branchId);
  const bookings = storage.getBookings(businessId).filter((b) => {
    if (!b.accessoryDetails) return false;
    if (b.status === 'cancelled') return false;
    if (branchId && branchId !== 'all' && b.branchId && b.branchId !== branchId) return false;
    return true;
  });

  const dayBookings = bookings.filter((b) => b.eventDate === selectedDate);
  const fittings = accessoryStorage.getFittings(businessId, branchId).filter(
    (f) => f.appointmentDate === selectedDate && f.status !== 'cancelled'
  );

  const hours = Array.from({ length: 14 }, (_, i) => i + 10); // 10:00 to 23:00

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-[16px] border border-[#E2E8F0] shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-[#1E293B] flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#582F8E]" />
            جدول التوفر ومواعيد البروفات والتسليم
          </h1>
          <p className="text-xs text-[#64748B] mt-0.5">
            الجدول الزمني للبروفات، تسليم التيجان، والاسترجاع بحساب فترات الحماية الدقيقة (30 دقيقة قبل وبعد)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-xs font-bold text-[#582F8E] focus:outline-none focus:border-[#582F8E]"
          />
        </div>
      </div>

      {/* Daily Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-[16px] border border-[#E2E8F0] shadow-xs">
          <div className="text-xs text-[#64748B] font-medium">مواعيد التسليم والاستلام اليوم</div>
          <div className="text-2xl font-black text-[#582F8E] mt-1">{dayBookings.length}</div>
        </div>
        <div className="bg-white p-4 rounded-[16px] border border-[#E2E8F0] shadow-xs">
          <div className="text-xs text-[#64748B] font-medium">جلسات البروفة والقياس المجدولة</div>
          <div className="text-2xl font-black text-indigo-600 mt-1">{fittings.length}</div>
        </div>
        <div className="bg-white p-4 rounded-[16px] border border-[#E2E8F0] shadow-xs">
          <div className="text-xs text-[#64748B] font-medium">إجمالي قطع الإكسسوارات المحجوزة اليوم</div>
          <div className="text-2xl font-black text-emerald-600 mt-1">
            {dayBookings.reduce((sum, b) => sum + (b.accessoryDetails?.items.length || 0), 0)}
          </div>
        </div>
      </div>

      {/* Hourly Schedule Timeline */}
      <div className="bg-white rounded-[16px] border border-[#E2E8F0] p-5 shadow-sm space-y-3">
        <h2 className="text-sm font-bold text-[#1E293B] mb-2 flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#582F8E]" />
          الجدول الزمني ليوم ({selectedDate})
        </h2>
        <div className="divide-y divide-slate-100">
          {hours.map((hour) => {
            const timeStr = `${hour.toString().padStart(2, '0')}:00`;
            const bookingsAtHour = dayBookings.filter((b) => {
              if (!b.startTime || !b.endTime) return false;
              const startH = parseInt(b.startTime.split(':')[0], 10);
              const endH = parseInt(b.endTime.split(':')[0], 10);
              return hour >= startH && hour <= endH;
            });
            const fittingsAtHour = fittings.filter((f) => {
              if (!f.startTime || !f.endTime) return false;
              const startH = parseInt(f.startTime.split(':')[0], 10);
              const endH = parseInt(f.endTime.split(':')[0], 10);
              return hour >= startH && hour <= endH;
            });

            return (
              <div key={hour} className="py-2.5 flex items-start gap-4">
                <div className="w-16 font-mono text-xs font-bold text-slate-400 shrink-0">{timeStr}</div>
                <div className="flex-1 flex flex-wrap gap-2">
                  {bookingsAtHour.length === 0 && fittingsAtHour.length === 0 ? (
                    <span className="text-[11px] text-slate-300 italic">متاح</span>
                  ) : (
                    <>
                      {bookingsAtHour.map((b) => (
                        <div
                          key={b.id}
                          className="px-2.5 py-1 rounded-lg bg-[#F3EAFA] text-[#582F8E] border border-purple-200 text-xs font-semibold flex items-center gap-1.5"
                        >
                          <Clock className="w-3 h-3 text-[#582F8E]" />
                          <span>حجز {b.bookingNumber}</span>
                          <span className="text-[10px] text-purple-600">
                            ({b.startTime} - {b.endTime})
                          </span>
                        </div>
                      ))}
                      {fittingsAtHour.map((f) => (
                        <div
                          key={f.id}
                          className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold flex items-center gap-1.5"
                        >
                          <UserCheck className="w-3 h-3 text-indigo-600" />
                          <span>بروفة قياس</span>
                          <span className="text-[10px] text-indigo-500">
                            ({f.startTime} - {f.endTime})
                          </span>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
