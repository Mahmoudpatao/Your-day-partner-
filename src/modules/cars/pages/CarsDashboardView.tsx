import React, { useMemo } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { carStorage } from '../services/carStorage';
import { carV2Storage } from '../services/carV2Storage';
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
  Wrench,
  Fuel,
  Navigation,
  FileCheck,
  Activity,
  AlertCircle,
} from 'lucide-react';

interface CarsDashboardViewProps {
  onNavigate: (view: string) => void;
}

export const CarsDashboardView: React.FC<CarsDashboardViewProps> = ({ onNavigate }) => {
  const { currentBusiness, currentBranchId, currency } = useAuth();
  const businessId = currentBusiness?.id;
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const vehicles = useMemo(() => (businessId ? carStorage.getVehicles(businessId, branchId) : []), [businessId, branchId]);
  const drivers = useMemo(() => (businessId ? carStorage.getDrivers(businessId, branchId) : []), [businessId, branchId]);
  const packages = useMemo(() => (businessId ? carStorage.getPackages(businessId, branchId) : []), [businessId, branchId]);

  const trips = useMemo(() => (businessId ? carV2Storage.getTrips(businessId, branchId) : []), [businessId, branchId]);
  const maintenance = useMemo(() => (businessId ? carV2Storage.getMaintenanceRecords(businessId, branchId) : []), [businessId, branchId]);
  const expenses = useMemo(() => (businessId ? carV2Storage.getExpenses(businessId, branchId) : []), [businessId, branchId]);
  const compliance = useMemo(() => (businessId ? carV2Storage.getDocumentCompliance(businessId, branchId) : []), [businessId, branchId]);
  const aiInsights = useMemo(() => (businessId ? carV2Storage.getAIFleetInsights(businessId, branchId) : []), [businessId, branchId]);
  const utilization = useMemo(() => (businessId ? carV2Storage.calculateFleetUtilization(businessId, branchId) : null), [businessId, branchId, trips]);

  const bookings = useMemo(() => {
    return businessId ? storage.getBookings(businessId, branchId).filter((b) => !!b.carDetails) : [];
  }, [businessId, branchId]);

  const payments = useMemo(() => (businessId ? storage.getPayments(businessId, branchId) : []), [businessId, branchId]);

  // Dynamic Metrics
  const totalVehicles = vehicles.length;
  const availableVehicles = vehicles.filter((v) => v.status === 'available').length;
  const maintenanceVehicles = vehicles.filter((v) => v.status === 'maintenance').length;
  const activeDrivers = drivers.filter((d) => d.status === 'available' || d.status === 'busy').length;

  const totalRevenue = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
  const totalBookedValue = bookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
  const outstandingBalance = Math.max(0, totalBookedValue - totalRevenue);

  const activeTripsNow = trips.filter(
    (t) => t.status === 'in_transit' || t.status === 'at_pickup' || t.status === 'dispatched'
  ).length;

  const urgentDocs = compliance.filter((c) => c.status === 'expired' || c.status === 'critical');

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-[#582F8E] via-[#6B3BA7] to-[#7C43C7] rounded-2xl p-6 text-white shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/20 text-white backdrop-blur-xs">
              أسطول سيارات الزفاف والليموزين الملكية V2
            </span>
            <span className="text-xs text-purple-200">
              {currentBusiness?.name || 'رويال ليموزين مصر'}
            </span>
          </div>
          <h2 className="text-xl font-black">لوحة مؤشرات أسطول سيارات الزفاف والتشغيل</h2>
          <p className="text-xs text-purple-100 mt-1 max-w-xl">
            متابعة فورية للمواكب الجارية، إشغال السيارات، أوامر الصيانة، تكاليف الوقود، وتوثيق أذونات السائقين.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onNavigate('cars_trips')}
            icon={<Navigation className="w-4 h-4" />}
            className="bg-white/10 hover:bg-white/20 text-white border-white/20"
          >
            المواكب والرحلات الميدانية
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

      {/* Document Expiry Sentinel Warning Banner */}
      {urgentDocs.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-900 shadow-xs animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <span className="font-extrabold block">
                تنبيه انتهاء صلاحية مستندات ({urgentDocs.length} وثيقة بحاجة للمراجعة والتجديد)
              </span>
              <span className="text-[11px] text-amber-800">
                تشمل رخص تسيير أو فحص فني أو تأمين أسطول توشك على الانتهاء، مثل: {urgentDocs[0].entityName} ({urgentDocs[0].documentLabel}).
              </span>
            </div>
          </div>
          <button
            onClick={() => onNavigate('cars_fleet')}
            className="px-3.5 py-1.5 bg-amber-700 hover:bg-amber-800 text-white rounded-xl font-bold text-xs cursor-pointer shrink-0"
          >
            فحص أوراق الأسطول
          </button>
        </div>
      )}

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

        {/* Chauffeurs */}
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

        {/* Live Active Convoy Trips */}
        <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-[#64748B]">رحلات الزفاف الميدانية</span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Navigation className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-[#1E293B]">{trips.length}</span>
            <span className="text-xs text-[#64748B]">أمر تشغيل</span>
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs text-amber-700 font-semibold pt-2 border-t border-[#F1F5F9]">
            <span>{activeTripsNow} موكب في الطريق حالياً</span>
          </div>
        </div>

        {/* Fleet Revenue */}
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

      {/* Quick Navigation Cards (V1 + V2 Complete Module Suite) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { id: 'cars_fleet', label: 'أسطول السيارات', icon: Car, count: totalVehicles },
          { id: 'cars_drivers', label: 'طاقم السائقين', icon: UserCheck, count: drivers.length },
          { id: 'cars_trips', label: 'تشغيل المواكب V2', icon: Navigation, count: trips.length },
          { id: 'cars_maintenance', label: 'الصيانة والورش V2', icon: Wrench, count: maintenance.length },
          { id: 'cars_expenses', label: 'الوقود والربحية V2', icon: Fuel, count: expenses.length },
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

      {/* Grounded AI Fleet Assistant Insights */}
      {aiInsights.length > 0 && (
        <div className="bg-white p-5 rounded-2xl border border-purple-200 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3">
            <h3 className="text-sm font-extrabold text-[#1E293B] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#582F8E]" />
              <span>مساعد الأسطول الذكي (تحليلات وتنبؤات مبنية على البيانات الفعلية)</span>
            </h3>
            {utilization && (
              <span className="text-xs font-bold text-[#582F8E] bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-200">
                نسبة إشغال الأسطول: {utilization.utilizationRatePercent}%
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {aiInsights.map((insight) => (
              <div
                key={insight.id}
                className="p-3.5 rounded-xl border border-[#E2E8F0] bg-[#FAF5FF]/50 space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#582F8E]">{insight.title}</span>
                  {insight.metricBadge && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-[#582F8E] border border-purple-200">
                      {insight.metricBadge}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[#64748B] leading-relaxed">
                  {insight.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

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
                      لوحة: {veh.plateNumber} • {veh.year} • عداد: {veh.odometerKm || 18500} كم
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

        {/* Operational Car Trips */}
        <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3">
            <h3 className="text-sm font-extrabold text-[#1E293B] flex items-center gap-2">
              <Navigation className="w-4 h-4 text-[#582F8E]" />
              <span>مواعيد ومشاوير الزفاف التشغيلية</span>
            </h3>
            <button
              onClick={() => onNavigate('cars_trips')}
              className="text-xs text-[#582F8E] font-bold hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>إدارة المواكب</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {trips.length > 0 ? (
              trips.slice(0, 4).map((t) => {
                const veh = vehicles.find((v) => v.id === t.vehicleId);
                return (
                  <div
                    key={t.id}
                    className="p-3 rounded-xl border border-[#E2E8F0] hover:bg-[#F8FAFC] transition-colors space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#1E293B]">{t.bookingNumber}</span>
                      <span className="text-[10px] font-semibold text-[#582F8E] bg-purple-50 px-2 py-0.5 rounded">
                        {t.scheduledDate} ({t.scheduledStartTime} - {t.scheduledEndTime})
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs text-[#64748B]">
                      <span>{veh ? `${veh.make} ${veh.model}` : 'سيارة زفاف'}</span>
                      <span className="font-mono text-[#582F8E] font-bold">{veh?.plateNumber}</span>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1 border-t border-[#F1F5F9]">
                      <div className="flex items-center gap-1 text-[11px] text-[#64748B]">
                        <MapPin className="w-3 h-3 text-[#582F8E]" />
                        <span className="truncate max-w-[200px]">
                          {t.pickupLocation} ➔ {t.destinationLocation}
                        </span>
                      </div>
                      <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full">
                        {t.status === 'completed' ? 'مكتملة' : t.status === 'in_transit' ? 'الموكب بالطريق' : 'مجدولة'}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-8 text-xs text-[#64748B]">
                لا توجد رحلات زفاف تشغيلية مسجلة حالياً
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
