import React, { useState } from 'react';
import { Booking, Payment, Invoice, PaymentMethod } from '../../../types';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { Button } from '../../../components/common/Button';
import { Input, Select } from '../../../components/common/FormInputs';
import {
  X,
  Car,
  UserCheck,
  Calendar,
  Clock,
  MapPin,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  Receipt,
  Plus,
  Shield,
} from 'lucide-react';

interface CarBookingDetailsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  booking: Booking | null;
  onUpdate: () => void;
}

export const CarBookingDetailsDrawer: React.FC<CarBookingDetailsDrawerProps> = ({
  isOpen,
  onClose,
  booking,
  onUpdate,
}) => {
  const { currency } = useAuth();
  const [showAddPayment, setShowAddPayment] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('electronic_wallet');
  const [payNotes, setPayNotes] = useState('');
  const [payError, setPayError] = useState<string | null>(null);

  if (!isOpen || !booking) return null;

  const car = booking.carDetails;
  const customer = storage.getCustomerById(booking.customerId);
  const wedding = booking.weddingId ? storage.getWeddingById(booking.weddingId) : null;
  const invoices = storage.getInvoices().filter((inv) => inv.bookingId === booking.id);
  const payments = storage.getPayments().filter((p) => p.bookingId === booking.id);

  const totalPaid = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
  const remainingBalance = Math.max(0, booking.totalAmount - totalPaid);

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setPayError(null);

    const amt = parseFloat(payAmount);
    if (isNaN(amt) || amt <= 0) {
      setPayError('يرجى إدخال مبلغ دفع صالح أكبر من صفر.');
      return;
    }
    if (amt > remainingBalance) {
      setPayError(`المبلغ المدخل (${amt}) يتجاوز المتبقي من العقد (${remainingBalance} ${currency}).`);
      return;
    }

    try {
      const paymentId = `pay_car_${Date.now()}`;
      const newPayment: Payment = {
        id: paymentId,
        paymentNumber: `RCP-CAR-${Date.now().toString().slice(-6)}`,
        providerId: booking.providerId,
        businessId: booking.businessId,
        branchId: booking.branchId,
        customerId: booking.customerId,
        bookingId: booking.id,
        invoiceId: invoices[0]?.id,
        amount: amt,
        paymentDate: new Date().toISOString().split('T')[0],
        paymentMethod: payMethod,
        recordedByEmployeeId: 'emp_1',
        status: 'successful',
        currency: 'EGP',
        transactionRef: `WALLET-${Date.now().toString().slice(-4)}`,
        notes: payNotes.trim() || `دفعة إضافية لعقد زفة سيارة [${car?.vehicleName || booking.bookingNumber}]`,
      };

      storage.savePayment(newPayment);

      // Update booking status
      const updatedPaid = (booking.paidAmount || 0) + amt;
      booking.paidAmount = updatedPaid;
      booking.paymentStatus = updatedPaid >= booking.totalAmount ? 'paid' : 'partial';
      storage.saveBooking(booking);

      setShowAddPayment(false);
      setPayAmount('');
      setPayNotes('');
      onUpdate();
    } catch (err: any) {
      setPayError(err.message || 'حدث خطأ أثناء تسجيل الدفعة');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/40 backdrop-blur-xs flex justify-end animate-in fade-in duration-200">
      <div className="w-full max-w-2xl bg-white h-full shadow-2xl flex flex-col border-s border-[#E2E8F0]">
        {/* Header */}
        <div className="p-5 border-b border-[#E2E8F0] flex items-center justify-between bg-[#F8FAFC]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#582F8E] text-white flex items-center justify-center font-bold">
              <Car className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold text-[#1E293B]">
                  {booking.bookingNumber}
                </h3>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    booking.status === 'confirmed'
                      ? 'bg-emerald-100 text-emerald-800'
                      : booking.status === 'cancelled'
                      ? 'bg-red-100 text-red-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {booking.status === 'confirmed'
                    ? 'عقد مؤكد ومجدول'
                    : booking.status === 'cancelled'
                    ? 'ملغي'
                    : 'قيد التنفيذ'}
                </span>
              </div>
              <p className="text-xs text-[#64748B]">
                عقد سيارة زفاف ليموزين • تاريخ المناسبة: {booking.eventDate}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-[#64748B] hover:bg-slate-100 rounded-lg cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Customer & Wedding */}
          <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl space-y-2">
            <h4 className="text-xs font-bold text-[#582F8E] uppercase tracking-wider">
              بيانات العميل والزفاف
            </h4>
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-[#64748B] block">اسم العميل:</span>
                <span className="font-bold text-[#1E293B]">{customer?.name || 'عميل مسجل'}</span>
              </div>
              <div>
                <span className="text-[#64748B] block">رقم الهاتف:</span>
                <span className="font-bold text-[#1E293B] dir-ltr text-right block">
                  {customer?.phone || 'غير مسجل'}
                </span>
              </div>
              {wedding && (
                <>
                  <div>
                    <span className="text-[#64748B] block">مناسبة الزفاف:</span>
                    <span className="font-bold text-[#1E293B]">{wedding.groomName} و {wedding.brideName}</span>
                  </div>
                  <div>
                    <span className="text-[#64748B] block">مكان القاعة / الفندق:</span>
                    <span className="font-bold text-[#1E293B]">{wedding.venueName || 'غير محدد'}</span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Vehicle & Driver Details */}
          {car && (
            <div className="p-4 bg-purple-50/50 border border-purple-200 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-[#582F8E] flex items-center gap-1.5">
                  <Car className="w-4 h-4" />
                  <span>تفاصيل سيارة الزفاف والسائق</span>
                </h4>
                <span className="text-[11px] font-semibold text-[#582F8E] bg-white px-2 py-0.5 rounded-lg border border-purple-100">
                  لوحة: {car.vehiclePlate || 'مرخصة'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs bg-white p-3 rounded-lg border border-purple-100">
                <div>
                  <span className="text-[#64748B] block">السيارة:</span>
                  <span className="font-bold text-[#1E293B]">{car.vehicleName}</span>
                </div>
                <div>
                  <span className="text-[#64748B] block">الباقة المختارة:</span>
                  <span className="font-bold text-[#1E293B]">{car.packageName || 'باقة مخصصة'}</span>
                </div>
                <div>
                  <span className="text-[#64748B] block">السائق:</span>
                  <span className="font-bold text-[#1E293B]">
                    {car.withDriver ? car.driverName || 'سائق مخصص' : 'قيادة ذاتية (بدون سائق)'}
                  </span>
                </div>
                <div>
                  <span className="text-[#64748B] block">هاتف السائق:</span>
                  <span className="font-bold text-[#1E293B] dir-ltr text-right block">
                    {car.driverPhone || '-'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs pt-1">
                <div className="bg-white p-2.5 rounded-lg border border-purple-100">
                  <span className="text-[10px] text-[#64748B] block">وقت البدء:</span>
                  <span className="font-bold text-[#1E293B]">{car.startTime || booking.startTime}</span>
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-purple-100">
                  <span className="text-[10px] text-[#64748B] block">وقت الانتهاء:</span>
                  <span className="font-bold text-[#1E293B]">{car.endTime || booking.endTime}</span>
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-purple-100">
                  <span className="text-[10px] text-[#64748B] block">المدة المحسوبة:</span>
                  <span className="font-bold text-[#1E293B]">{car.durationHours} ساعات</span>
                </div>
              </div>
            </div>
          )}

          {/* Route Timeline & Stops */}
          {car && (
            <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl space-y-3">
              <h4 className="text-xs font-bold text-[#582F8E] flex items-center gap-1.5">
                <MapPin className="w-4 h-4" />
                <span>خط سير الموكب ومحطات التوقف (Route Timeline)</span>
              </h4>

              <div className="space-y-2 text-xs">
                <div className="flex items-center gap-2 p-2 bg-white rounded-lg border border-[#E2E8F0]">
                  <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                    A
                  </span>
                  <div className="flex-1">
                    <span className="text-[#64748B] text-[10px] block">نقطة الانطلاق والاستلام:</span>
                    <span className="font-bold text-[#1E293B]">{car.pickupLocation}</span>
                  </div>
                  <span className="text-[10px] font-semibold text-[#64748B] bg-slate-50 px-2 py-0.5 rounded">
                    {car.pickupTime}
                  </span>
                </div>

                {car.stops &&
                  car.stops.map((stop, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-2 p-2 bg-white rounded-lg border border-[#E2E8F0] me-3 ms-3"
                    >
                      <span className="w-5 h-5 rounded-full bg-[#582F8E] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                        {stop.order || i + 1}
                      </span>
                      <div className="flex-1">
                        <span className="font-medium text-[#1E293B]">{stop.location}</span>
                      </div>
                      {stop.arrivalTime && (
                        <span className="text-[10px] text-[#64748B] bg-slate-50 px-2 py-0.5 rounded">
                          {stop.arrivalTime}
                        </span>
                      )}
                    </div>
                  ))}

                <div className="flex items-center gap-2 p-2 bg-white rounded-lg border border-[#E2E8F0]">
                  <span className="w-5 h-5 rounded-full bg-purple-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                    B
                  </span>
                  <div className="flex-1">
                    <span className="text-[#64748B] text-[10px] block">الوجهة النهائية (القاعة):</span>
                    <span className="font-bold text-[#1E293B]">{car.destinationLocation}</span>
                  </div>
                </div>

                {car.returnTrip && (
                  <div className="flex items-center justify-between p-2 bg-purple-50 rounded-lg text-purple-900 text-xs font-semibold">
                    <span>مشمول مشوار عودة العروسين بعد الحفل</span>
                    <span>{car.returnTripTime || 'بعد انتهاء الفرح'}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Financial Overview */}
          <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-[#582F8E] flex items-center gap-1.5">
                <Receipt className="w-4 h-4" />
                <span>الموقف المالي والدفعات (Core Financials)</span>
              </h4>
              <span className="text-xs font-bold text-[#1E293B]">
                إجمالي العقد: {booking.totalAmount.toLocaleString()} {currency}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="bg-white p-3 rounded-lg border border-[#E2E8F0]">
                <span className="text-[10px] text-[#64748B] block">المبلغ الإجمالي:</span>
                <span className="font-bold text-[#1E293B]">{booking.totalAmount.toLocaleString()} {currency}</span>
              </div>
              <div className="bg-white p-3 rounded-lg border border-emerald-100">
                <span className="text-[10px] text-emerald-700 block">إجمالي المسدد:</span>
                <span className="font-bold text-emerald-700">{totalPaid.toLocaleString()} {currency}</span>
              </div>
              <div className="bg-white p-3 rounded-lg border border-amber-100">
                <span className="text-[10px] text-amber-700 block">المتبقي المطلوب:</span>
                <span className="font-bold text-amber-700">{remainingBalance.toLocaleString()} {currency}</span>
              </div>
            </div>

            {/* Invoices List */}
            {invoices.length > 0 && (
              <div className="space-y-1 pt-1">
                <span className="text-[11px] font-bold text-[#64748B]">الفاتورة الضريبية:</span>
                {invoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between p-2 bg-white rounded-lg border border-[#E2E8F0] text-xs"
                  >
                    <span>{inv.invoiceNumber}</span>
                    <span className="text-[#64748B]">{inv.issueDate}</span>
                    <span className="font-bold">{inv.totalAmount.toLocaleString()} {currency}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold">
                      {inv.status}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Payments List */}
            <div className="space-y-1 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#64748B]">سندات القبض المسجلة:</span>
                {remainingBalance > 0 && !showAddPayment && (
                  <button
                    onClick={() => {
                      setPayAmount(String(remainingBalance));
                      setShowAddPayment(true);
                    }}
                    className="text-xs text-[#582F8E] font-bold hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>تسجيل سند دفع جديد</span>
                  </button>
                )}
              </div>

              {payments.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between p-2 bg-white rounded-lg border border-[#E2E8F0] text-xs"
                >
                  <div>
                    <span className="font-semibold block">{p.paymentNumber}</span>
                    <span className="text-[10px] text-[#64748B]">{p.paymentDate} • {p.paymentMethod}</span>
                  </div>
                  <span className="font-bold text-emerald-700">+{p.amount.toLocaleString()} {currency}</span>
                </div>
              ))}
            </div>

            {/* Add Payment Form */}
            {showAddPayment && (
              <form onSubmit={handleRecordPayment} className="p-3 bg-white rounded-xl border border-purple-200 space-y-3">
                <h5 className="text-xs font-bold text-[#582F8E]">تسجيل دفعة نقدية أو إلكترونية جديدة</h5>
                {payError && (
                  <div className="p-2 bg-red-50 text-red-700 text-xs rounded-lg font-medium">{payError}</div>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    label={`المبلغ المحصل (${currency}) *`}
                    type="number"
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    max={remainingBalance}
                    required
                  />
                  <Select
                    label="طريقة السداد *"
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                    options={[
                      { value: 'electronic_wallet', label: 'محفظة إلكترونية (فودافون كاش / إنستاباي)' },
                      { value: 'cash', label: 'نقداً في الفرع (Cash)' },
                      { value: 'credit_card', label: 'بطاقة بنكية (Credit/Debit Card)' },
                      { value: 'bank_transfer', label: 'تحويل بنكي' },
                    ]}
                  />
                </div>
                <Input
                  label="ملاحظات السند"
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  placeholder="رقم العملية، اسم المحول..."
                />
                <div className="flex justify-end gap-2 pt-1">
                  <Button variant="secondary" size="sm" type="button" onClick={() => setShowAddPayment(false)}>
                    إلغاء
                  </Button>
                  <Button variant="primary" size="sm" type="submit">
                    حفظ سند القبض وتحديث العقد
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#E2E8F0] flex justify-end gap-2 bg-[#F8FAFC]">
          <Button variant="secondary" onClick={onClose}>
            إغلاق
          </Button>
        </div>
      </div>
    </div>
  );
};
