import React, { useMemo } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { carStorage } from '../services/carStorage';
import { Button } from '../../../components/common/Button';
import {
  Car,
  UserCheck,
  CalendarDays,
  CreditCard,
  Plus,
  ArrowUpRight,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  Clock,
  Shield,
  MapPin,
  CheckCircle2,
} from 'lucide-react';

interface CarsDashboardViewProps {
  onNavigate: (view: string) => void;
}

export const CarsDashboardView: React.FC<CarsDashboardViewProps> = ({ onNavigate }) => {
  const { currentBusiness, currentBranchId, currency } = useAuth();
  const businessId = currentBusiness?.id || 'biz_cars_1';
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const vehicles = useMemo(() => carStorage.getVehicles(businessId, branchId), [businessId, branchId]);
  const drivers = useMemo(() => carStorage.getDrivers(businessId, branchId), [businessId, branchId]);
  const packages = useMemo(() => carStorage.getPackages(businessId, branchId), [businessId, branchId]);

  const bookings = useMemo(() => {
    return storage.getBookings(businessId, branchId).filter((b) => !!b.carDetails);
  }, [businessId, branchId]);

  const invoices = useMemo(() => storage.getInvoices(businessId, branchId), [businessId, branchId]);
  const payments = useMemo(() => storage.getPayments(businessId, branchId), [businessId, branchId]);

  // Dynamic Metrics Calculation
  const totalVehicles = vehicles.length;
  const availableVehicles = vehicles.filter((v) => v.status === 'available').length;
  const maintenanceVehicles = vehicles.filter((v) => v.status === 'maintenance').length;

  const activeDrivers = drivers.filter((d) => d.status === 'available' || d.status === 'busy').length;

  const totalRevenue = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
  const totalBookedValue = bookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
  const outstandingBalance = Math.max(0, totalBookedValue - totalRevenue);

  const todayStr = new Date().toISOString().split('T')[0];
  const todayTrips = bookings.filter((b) => b.eventDate === todayStr);
  const upcomingTrips = bookings.filter((b) => b.eventDate >= todayStr && b.status !== 'cancelled');

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-[#582F8E] via-[#6B3BA7] to-[#7C43C7] rounded-2xl p-6 text-white shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/20 text-white backdrop-blur-xs">
              أسطول سيارات الزفاف والليموزين الملكية
            </span>
            <span className="text-xs text-purple-200">
              {currentBusiness?.name || 'رويال ليموزين مصر'}
            </span>
          </div>
          <h2 className="text-xl font-black">لوحة مؤشرات أسطول سيارات الزفاف</h2>
          <p className="text-xs text-purple-100 mt-1 max-w-xl">
            متابعة فورية لجداول المشاوير، توفر السيارات والسائقين، خطوط السير، والتحصيل المالي بالجنيه المصري.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onNavigate('cars_availability')}
            icon={<CalendarDays className="w-4 h-4" />}
            className="bg-white/10 hover:bg-white/20 text-white border-white/20"
          >
            جدول التوفر والتقويم
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => onNavigate('bookings')}
            icon={<Plus className="w-4 h-4" />}
            className="bg-white text-[#582F8E] hover:bg-white/90 border-transparent font-bold"
          >
            حجز زفة جديد
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Vehicles Status */}
        <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-[#64748B]">أسطول السيارات</span>
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-[#582F8E] flex items-center justify-center">
              <Car className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-[#1E293B]">{totalVehicles}</span>
            <span className="text-xs text-[#64748B]">سيارة مسجلة</span>
          </div>
          <div className="mt-3 flex items-center gap-3 text-xs text-[#64748B] pt-2 border-t border-[#F1F5F9]">
            <span className="text-emerald-700 font-semibold">{availableVehicles} متاحة</span>
            <span>•</span>
            <span className="text-amber-700 font-semibold">{maintenanceVehicles} صيانة</span>
          </div>
        </div>

        {/* Drivers */}
        <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-[#64748B]">طاقم السائقين</span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <UserCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-[#1E293B]">{drivers.length}</span>
            <span className="text-xs text-[#64748B]">سائق محترف</span>
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs text-blue-700 font-semibold pt-2 border-t border-[#F1F5F9]">
            <span>{activeDrivers} جاهز للرحلات اليوم</span>
          </div>
        </div>

        {/* Upcoming Trips */}
        <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-[#64748B]">المشاوير القادمة</span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-[#1E293B]">{upcomingTrips.length}</span>
            <span className="text-xs text-[#64748B]">مشوار زفاف مجدول</span>
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs text-amber-700 font-semibold pt-2 border-t border-[#F1F5F9]">
            <span>{todayTrips.length} رحلات اليوم</span>
          </div>
        </div>

        {/* Revenue */}
        <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-[#64748B]">المقبوضات المحصلة</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-black text-[#1E293B]">{totalRevenue.toLocaleString()}</span>
            <span className="text-xs text-[#64748B]">{currency}</span>
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs text-slate-500 pt-2 border-t border-[#F1F5F9]">
            <span>متبقي مطلوب: <strong className="text-amber-700">{outstandingBalance.toLocaleString()} {currency}</strong></span>
          </div>
        </div>
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { id: 'cars_fleet', label: 'أسطول السيارات', icon: Car, count: totalVehicles },
          { id: 'cars_drivers', label: 'طاقم السائقين', icon: UserCheck, count: drivers.length },
          { id: 'cars_packages', label: 'باقات الزفاف', icon: Sparkles, count: packages.length },
          { id: 'cars_addons', label: 'تجهيزات الزينة', icon: Shield, count: carStorage.getAddons(businessId).length },
          { id: 'cars_availability', label: 'جدول التوفر', icon: CalendarDays, count: null },
          { id: 'cars_reports', label: 'التقارير المالية', icon: TrendingUp, count: null },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className="p-4 bg-white rounded-xl border border-[#E2E8F0] hover:border-[#582F8E] hover:shadow-xs transition-all text-right cursor-pointer group flex flex-col justify-between"
            >
              <div className="w-8 h-8 rounded-lg bg-slate-50 group-hover:bg-purple-50 text-[#64748B] group-hover:text-[#582F8E] flex items-center justify-center transition-colors">
                <Icon className="w-4 h-4" />
              </div>
              <div className="mt-3">
                <span className="text-xs font-bold text-[#1E293B] group-hover:text-[#582F8E] block transition-colors">
                  {item.label}
                </span>
                {item.count !== null && (
                  <span className="text-[11px] text-[#64748B]">{item.count} عنصر</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Fleet Spotlight & Recent Trips Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Fleet Spotlight */}
        <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3">
            <h3 className="text-sm font-extrabold text-[#1E293B] flex items-center gap-2">
              <Car className="w-4 h-4 text-[#582F8E]" />
              <span>سيارات الأسطول الملكية</span>
            </h3>
            <button
              onClick={() => onNavigate('cars_fleet')}
              className="text-xs text-[#582F8E] font-bold hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>عرض الأسطول كاملاً</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {vehicles.slice(0, 4).map((veh) => (
              <div
                key={veh.id}
                className="flex items-center justify-between p-3 rounded-xl border border-[#E2E8F0] hover:bg-[#F8FAFC] transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-10 rounded-lg bg-slate-100 overflow-hidden shrink-0">
                    <img
                      src={veh.images[0] || 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=800&q=80'}
                      alt={veh.model}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-[#1E293B]">
                      {veh.make} {veh.model}
                    </h4>
                    <span className="text-[10px] text-[#64748B] block">
                      لوحة: {veh.plateNumber} • {veh.year} • {veh.color}
                    </span>
                  </div>
                </div>

                <div className="text-left shrink-0">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full block mb-1 ${
                      veh.status === 'available'
                        ? 'bg-emerald-100 text-emerald-800'
                        : veh.status === 'maintenance'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-100 text-slate-800'
                    }`}
                  >
                    {veh.status === 'available'
                      ? 'متاحة'
                      : veh.status === 'maintenance'
                      ? 'صيانة'
                      : 'محجوزة'}
                  </span>
                  <span className="text-xs font-black text-[#582F8E]">
                    {veh.baseTripRate.toLocaleString()} {currency}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Bookings & Trips */}
        <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3">
            <h3 className="text-sm font-extrabold text-[#1E293B] flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-[#582F8E]" />
              <span>مواعيد ومشاوير الزفاف القادمة</span>
            </h3>
            <button
              onClick={() => onNavigate('bookings')}
              className="text-xs text-[#582F8E] font-bold hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>إدارة الحجوزات</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {bookings.length > 0 ? (
              bookings.slice(0, 4).map((b) => (
                <div
                  key={b.id}
                  className="p-3 rounded-xl border border-[#E2E8F0] hover:bg-[#F8FAFC] transition-colors space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#1E293B]">{b.bookingNumber}</span>
                    <span className="text-[10px] font-semibold text-[#582F8E] bg-purple-50 px-2 py-0.5 rounded">
                      {b.eventDate} ({b.startTime} - {b.endTime})
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-[#64748B]">
                    <span>{b.carDetails?.vehicleName || 'سيارة زفاف'}</span>
                    <span>سائق: {b.carDetails?.driverName || 'بدون سائق'}</span>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1 border-t border-[#F1F5F9]">
                    <div className="flex items-center gap-1 text-[11px] text-[#64748B]">
                      <MapPin className="w-3 h-3 text-[#582F8E]" />
                      <span className="truncate max-w-[200px]">
                        {b.carDetails?.destinationLocation || 'القاعة'}
                      </span>
                    </div>
                    <span className="font-extrabold text-[#1E293B]">
                      {b.totalAmount.toLocaleString()} {currency}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-xs text-[#64748B]">
                لا توجد حجوزات سيارات مسجلة حالياً
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
