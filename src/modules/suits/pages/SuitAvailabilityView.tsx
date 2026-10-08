import React, { useState, useMemo } from 'react';
import { Calendar, Search, CheckCircle, AlertTriangle, Briefcase, Ruler, MapPin } from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Input, Select } from '../../../components/common/FormInputs';
import { suitStorage } from '../services/suitStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { Booking } from '../../../types';

export const SuitAvailabilityView: React.FC = () => {
  const { currentBusiness, currency } = useAuth();
  const [selectedSuitId, setSelectedSuitId] = useState<string>('');
  const [startDate, setStartDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 11);
    return d.toISOString().split('T')[0];
  });

  const suits = suitStorage.getSuits(currentBusiness?.id);
  const bookings = storage.getBookings(currentBusiness?.id);

  // Initialize selected suit
  React.useEffect(() => {
    if (suits.length > 0 && !selectedSuitId) {
      setSelectedSuitId(suits[0].id);
    }
  }, [suits, selectedSuitId]);

  const selectedSuit = suits.find((s) => s.id === selectedSuitId);

  // Real-time check
  const availabilityResult = useMemo(() => {
    if (!selectedSuitId || !startDate || !endDate) return null;
    return suitStorage.checkSuitAvailability(selectedSuitId, startDate, endDate);
  }, [selectedSuitId, startDate, endDate]);

  // Active bookings for selected suit
  const suitBookings = useMemo(() => {
    if (!selectedSuitId) return [];
    return bookings.filter(
      (b: Booking) => b.suitDetails?.suitId === selectedSuitId && b.status !== 'cancelled'
    );
  }, [selectedSuitId, bookings]);

  return (
    <div className="space-y-6 text-[#1E293B]">
      {/* Header */}
      <div>
        <h2 className="text-xl font-extrabold text-[#1E293B] tracking-tight">
          جدول الإتاحة والتحقق من تضارب المواعيد (Suit Availability & Conflict Checker)
        </h2>
        <p className="text-xs text-[#64748B] mt-0.5">
          فحص توافر بدلات العريس، منع الحجوزات المزدوجة، واختبار فترات الإيجار المتداخلة
        </p>
      </div>

      {/* Interactive Checker Panel */}
      <div className="p-5 bg-white rounded-[16px] border border-[#E2E8F0] space-y-4 shadow-xs">
        <span className="font-bold text-sm text-[#1E293B] flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#582F8E]" />
          فاحص التوافر الفوري للبدلة
        </span>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Select
            label="اختر بدلة العريس"
            value={selectedSuitId}
            onChange={(e) => setSelectedSuitId(e.target.value)}
            options={suits.map((s) => ({
              value: s.id,
              label: `${s.name} [${s.code}]`,
            }))}
          />

          <Input
            label="تاريخ بداية الإيجار (الاستلام)"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />

          <Input
            label="تاريخ نهاية الإيجار (الإعادة)"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>

        {/* Real-time Result Badge */}
        {availabilityResult && (
          <div
            className={`p-4 rounded-[12px] border flex items-start gap-3 transition-all ${
              availabilityResult.isAvailable
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-300 text-rose-900'
            }`}
          >
            {availabilityResult.isAvailable ? (
              <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            )}
            <div>
              <span className="font-extrabold text-sm block">
                {availabilityResult.isAvailable ? 'البدلة متاحة تماماً للحجز' : 'غير متاحة - يوجد تضارب إيجار'}
              </span>
              <p className="text-xs mt-1 leading-relaxed">
                {availabilityResult.isAvailable
                  ? `يمكن تأكيد الحجز خلال الفترة من (${startDate}) إلى (${endDate}) للبدلة [${selectedSuit?.name}] دون أي تعارض زمني.`
                  : availabilityResult.conflictReason}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Bookings Timeline for selected suit */}
      {selectedSuit && (
        <div className="p-5 bg-white rounded-[16px] border border-[#E2E8F0] space-y-4">
          <div className="flex items-center justify-between">
            <span className="font-bold text-sm text-[#1E293B]">
              جدول الحجوزات والعقود النشطة للبدلة [ {selectedSuit.name} ] ({suitBookings.length})
            </span>
            <span className="text-xs text-[#582F8E] font-semibold bg-purple-50 px-2.5 py-1 rounded-md">
              كود: {selectedSuit.code}
            </span>
          </div>

          {suitBookings.length > 0 ? (
            <div className="space-y-2.5">
              {suitBookings.map((b) => (
                <div
                  key={b.id}
                  className="p-3.5 rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#1E293B]">عقد رقم: [{b.bookingNumber}]</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-[#582F8E]">
                        {b.status}
                      </span>
                    </div>
                    <span className="text-[#64748B] block">
                      فترة الإيجار: من{' '}
                      <strong className="text-rose-700">
                        {b.suitDetails?.rentalStartDate || b.eventDate}
                      </strong>{' '}
                      إلى{' '}
                      <strong className="text-rose-700">
                        {b.suitDetails?.rentalEndDate || b.eventDate}
                      </strong>
                    </span>
                  </div>

                  <div className="text-end">
                    <span className="font-mono font-bold text-[#1E293B] block">
                      {b.totalAmount.toLocaleString()} {currency}
                    </span>
                    <span className="text-[10px] text-[#64748B]">
                      تأمين: {(b.suitDetails?.depositAmount || 0).toLocaleString()} {currency}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center text-xs text-[#64748B] bg-[#F8FAFC] rounded-[12px] border border-dashed border-[#E2E8F0]">
              لا توجد عقود نشطة أو مواعيد إيجار مستقبلية لهذه البدلة حالياً.
            </div>
          )}
        </div>
      )}
    </div>
  );
};
