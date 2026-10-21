import React, { useState, useMemo } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { carStorage } from '../services/carStorage';
import { carV2Storage } from '../services/carV2Storage';
import { storage } from '../../../services/storage';
import { CarTrip, TripOperationalStatus, TripLegType } from '../types';
import { TripDispatchModal } from '../components/TripDispatchModal';
import { TripMilestonesModal } from '../components/TripMilestonesModal';
import { CarInspectionModal } from '../components/CarInspectionModal';
import { ChauffeurTripSheetModal } from '../components/ChauffeurTripSheetModal';
import { Button } from '../../../components/common/Button';
import {
  Navigation,
  Plus,
  Search,
  Filter,
  Car,
  UserCheck,
  Calendar,
  Clock,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  Printer,
  FileCheck,
  Edit2,
  Trash2,
  Layers,
} from 'lucide-react';

export const CarsTripsView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency, hasPermission } = useAuth();
  const businessId = currentBusiness?.id;
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const [trips, setTrips] = useState<CarTrip[]>(() =>
    businessId ? carV2Storage.getTrips(businessId, branchId) : []
  );
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedLeg, setSelectedLeg] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDate, setSelectedDate] = useState<string>('');

  // Modals
  const [isDispatchOpen, setIsDispatchOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState<CarTrip | null>(null);

  const [isMilestoneOpen, setIsMilestoneOpen] = useState(false);
  const [milestoneTrip, setMilestoneTrip] = useState<CarTrip | null>(null);

  const [isInspectionOpen, setIsInspectionOpen] = useState(false);
  const [inspectionTrip, setInspectionTrip] = useState<CarTrip | null>(null);
  const [inspectionType, setInspectionType] = useState<'pre_trip_handover' | 'post_trip_return'>('pre_trip_handover');

  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [sheetTrip, setSheetTrip] = useState<CarTrip | null>(null);

  const reloadData = () => {
    if (businessId) {
      setTrips(carV2Storage.getTrips(businessId, branchId));
    }
  };

  const vehicles = useMemo(() => (businessId ? carStorage.getVehicles(businessId, branchId) : []), [businessId, branchId]);
  const drivers = useMemo(() => (businessId ? carStorage.getDrivers(businessId, branchId) : []), [businessId, branchId]);

  const filteredTrips = useMemo(() => {
    return trips.filter((t) => {
      const matchStatus = selectedStatus === 'all' || t.status === selectedStatus;
      const matchLeg = selectedLeg === 'all' || t.legType === selectedLeg;
      const matchDate = !selectedDate || t.scheduledDate === selectedDate;
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        t.bookingNumber.toLowerCase().includes(q) ||
        t.pickupLocation.toLowerCase().includes(q) ||
        t.destinationLocation.toLowerCase().includes(q);

      return matchStatus && matchLeg && matchDate && matchSearch;
    });
  }, [trips, selectedStatus, selectedLeg, selectedDate, searchQuery]);

  const handleOpenDispatchNew = () => {
    setEditingTrip(null);
    setIsDispatchOpen(true);
  };

  const handleOpenEditTrip = (t: CarTrip) => {
    setEditingTrip(t);
    setIsDispatchOpen(true);
  };

  const handleOpenMilestone = (t: CarTrip) => {
    setMilestoneTrip(t);
    setIsMilestoneOpen(true);
  };

  const handleOpenInspection = (t: CarTrip, type: 'pre_trip_handover' | 'post_trip_return') => {
    setInspectionTrip(t);
    setInspectionType(type);
    setIsInspectionOpen(true);
  };

  const handleOpenWaybill = (t: CarTrip) => {
    setSheetTrip(t);
    setIsSheetOpen(true);
  };

  const handleDeleteTrip = (id: string) => {
    if (window.confirm('هل أنت متأكد من حذف أمر تشغيل هذه الرحلة؟')) {
      carV2Storage.deleteTrip(id);
      reloadData();
    }
  };

  const getStatusBadge = (status: TripOperationalStatus) => {
    switch (status) {
      case 'completed':
        return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">اكتملت وعادت</span>;
      case 'in_transit':
        return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 animate-pulse">في الطريق (زفة)</span>;
      case 'at_pickup':
        return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">وصلت العروس</span>;
      case 'at_venue':
        return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-purple-100 text-purple-800">في القاعة</span>;
      case 'dispatched':
        return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800">انطلقت للتجهيز</span>;
      case 'cancelled':
        return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800">ملغاة</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-800">مجدولة</span>;
    }
  };

  const getLegBadge = (leg: TripLegType) => {
    switch (leg) {
      case 'bridal_lead':
        return <span className="text-[11px] font-bold text-[#582F8E] bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200">سيارة العروسين</span>;
      case 'family_convoy':
        return <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">موكب العائلة</span>;
      case 'photoshoot_shuttle':
        return <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">سيشن التصوير</span>;
      case 'after_party_return':
        return <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">توصيل بعد الفرح</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#582F8E] via-[#6B3BA7] to-[#7C43C7] rounded-2xl p-6 text-white shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/20 text-white backdrop-blur-xs">
              العمليات الميدانية والتشغيل V2
            </span>
            <span className="text-xs text-purple-200">
              {currentBusiness?.name || 'رويال ليموزين مصر'}
            </span>
          </div>
          <h2 className="text-xl font-black">إدارة رحلات الزفاف وتشغيل المواكب</h2>
          <p className="text-xs text-purple-100 mt-1 max-w-xl">
            متابعة حية لمراحل انطلاق السيارات، خطوط السير، تسليم العروسين، أوامر تشغيل السائقين، وفحص العداد والوقود.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="primary"
            onClick={handleOpenDispatchNew}
            icon={<Plus className="w-4 h-4" />}
            className="bg-white text-[#582F8E] hover:bg-white/90 border-transparent font-bold"
          >
            إصدار أمر تشغيل رحلة
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <span className="text-xs font-bold text-[#64748B] block">إجمالي الرحلات</span>
          <span className="text-2xl font-black text-[#1E293B] mt-1 block">{trips.length}</span>
          <span className="text-[11px] text-purple-700 font-semibold block mt-1">رحلة مسجلة بالمنظومة</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <span className="text-xs font-bold text-[#64748B] block">الرحلات الجارية الآن</span>
          <span className="text-2xl font-black text-blue-600 mt-1 block">
            {trips.filter((t) => t.status === 'in_transit' || t.status === 'at_pickup' || t.status === 'dispatched').length}
          </span>
          <span className="text-[11px] text-blue-700 font-semibold block mt-1">مواكب على الطريق</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <span className="text-xs font-bold text-[#64748B] block">المكتملة اليوم</span>
          <span className="text-2xl font-black text-emerald-600 mt-1 block">
            {trips.filter((t) => t.status === 'completed').length}
          </span>
          <span className="text-[11px] text-emerald-700 font-semibold block mt-1">تمت العودة للجراج</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <span className="text-xs font-bold text-[#64748B] block">مستحقات السائقين</span>
          <span className="text-2xl font-black text-[#1E293B] mt-1 block">
            {trips.reduce((sum, t) => sum + (t.driverCompensationAmount || 0), 0)} {currency}
          </span>
          <span className="text-[11px] text-[#64748B] font-semibold block mt-1">إجمالي مكافآت التشغيل</span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-[#E2E8F0] shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative flex-1 w-full md:max-w-xs">
          <Search className="w-4 h-4 text-[#64748B] absolute start-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="بحث برقم العقد، أو موقع الاستلام والوجهة..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs ps-9 pe-3 py-2 border border-[#CBD5E1] rounded-xl text-[#1E293B] bg-white focus:outline-none focus:ring-2 focus:ring-[#582F8E]/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="text-xs p-2 border border-[#CBD5E1] rounded-xl text-[#1E293B] bg-white"
          />

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="text-xs p-2 border border-[#CBD5E1] rounded-xl text-[#1E293B] bg-white font-medium"
          >
            <option value="all">كل الحالات التشغيلية</option>
            <option value="scheduled">مجدولة</option>
            <option value="dispatched">انطلقت للتجهيز</option>
            <option value="at_pickup">وصلت للعروسين</option>
            <option value="in_transit">في الطريق (زفة)</option>
            <option value="at_venue">في القاعة</option>
            <option value="completed">مكتملة</option>
          </select>

          <select
            value={selectedLeg}
            onChange={(e) => setSelectedLeg(e.target.value)}
            className="text-xs p-2 border border-[#CBD5E1] rounded-xl text-[#1E293B] bg-white font-medium"
          >
            <option value="all">كل أنواع المواكب</option>
            <option value="bridal_lead">سيارة العروسين الرئيسية</option>
            <option value="family_convoy">موكب أهل العروسين</option>
            <option value="photoshoot_shuttle">سيشن التصوير</option>
            <option value="after_party_return">توصيل بعد الفرح</option>
          </select>

          {selectedDate && (
            <button
              onClick={() => setSelectedDate('')}
              className="text-xs text-[#582F8E] font-bold hover:underline cursor-pointer px-2"
            >
              عرض الكل
            </button>
          )}
        </div>
      </div>

      {/* Trips Table / Cards */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
        {filteredTrips.length === 0 ? (
          <div className="p-12 text-center text-[#64748B]">
            <Navigation className="w-12 h-12 text-[#94A3B8] mx-auto mb-3" />
            <h3 className="text-sm font-bold text-[#1E293B]">لا توجد رحلات زفاف مطابقة للفلاتر</h3>
            <p className="text-xs text-[#64748B] mt-1">قم بإصدار أمر تشغيل رحلة جديد لربط السيارة والسائق بالعقد.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B] font-bold">
                <tr>
                  <th className="p-3.5 text-start">رقم العقد والمسار</th>
                  <th className="p-3.5 text-start">السيارة والسائق</th>
                  <th className="p-3.5 text-start">التاريخ والمواعيد</th>
                  <th className="p-3.5 text-start">المحطات وهوامش الوقت</th>
                  <th className="p-3.5 text-start">الحالة التشغيلية</th>
                  <th className="p-3.5 text-start">مكافأة السائق</th>
                  <th className="p-3.5 text-end">الإجراءات والتشغيل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[#1E293B]">
                {filteredTrips.map((trip) => {
                  const veh = vehicles.find((v) => v.id === trip.vehicleId);
                  const drv = drivers.find((d) => d.id === trip.driverId);

                  return (
                    <tr key={trip.id} className="hover:bg-[#F8FAFC]/80 transition-colors">
                      <td className="p-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[#1E293B] block">{trip.bookingNumber}</span>
                          {getLegBadge(trip.legType)}
                        </div>
                        <div className="text-[11px] text-[#64748B] mt-1 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#582F8E] shrink-0" />
                          <span>{trip.pickupLocation} ➔ {trip.destinationLocation}</span>
                        </div>
                      </td>

                      <td className="p-3.5">
                        <span className="font-bold text-[#1E293B] block">
                          {veh ? `${veh.make} ${veh.model}` : 'سيارة زفاف'}
                        </span>
                        <div className="text-[11px] text-[#64748B] mt-0.5 flex items-center gap-2">
                          <span className="font-mono text-[#582F8E] font-bold">{veh?.plateNumber}</span>
                          <span>•</span>
                          <span>{drv ? drv.name : 'بدون سائق'}</span>
                        </div>
                      </td>

                      <td className="p-3.5">
                        <span className="font-semibold block">{trip.scheduledDate}</span>
                        <span className="text-[11px] text-[#64748B] font-mono block mt-0.5">
                          {trip.scheduledStartTime} ➔ {trip.scheduledEndTime}
                        </span>
                      </td>

                      <td className="p-3.5">
                        <span className="text-xs font-semibold block">
                          {trip.stops?.length || 0} محطات وسيطة
                        </span>
                        <span className="text-[10px] text-purple-700 font-bold block mt-0.5">
                          +{trip.preparationBufferMinutes}د تجهيز / +{trip.postTripBufferMinutes}د عودة
                        </span>
                      </td>

                      <td className="p-3.5">
                        {getStatusBadge(trip.status)}
                      </td>

                      <td className="p-3.5">
                        <span className="font-black text-[#1E293B]">
                          {trip.driverCompensationAmount} {currency}
                        </span>
                      </td>

                      <td className="p-3.5 text-end">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Live Milestones */}
                          <button
                            onClick={() => handleOpenMilestone(trip)}
                            title="تحديث المرحلة التشغيلية"
                            className="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors cursor-pointer"
                          >
                            <Clock className="w-4 h-4" />
                          </button>

                          {/* Pre-Trip Inspection */}
                          <button
                            onClick={() => handleOpenInspection(trip, 'pre_trip_handover')}
                            title="فحص تسليم ما قبل الرحلة"
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              trip.preTripHandoverId
                                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            <FileCheck className="w-4 h-4" />
                          </button>

                          {/* Printable Waybill */}
                          <button
                            onClick={() => handleOpenWaybill(trip)}
                            title="أمر تشغيل وخط سير السائق (طباعة)"
                            className="p-1.5 rounded-lg bg-purple-50 text-[#582F8E] hover:bg-purple-100 transition-colors cursor-pointer"
                          >
                            <Printer className="w-4 h-4" />
                          </button>

                          {/* Edit Trip */}
                          <button
                            onClick={() => handleOpenEditTrip(trip)}
                            title="تعديل تفاصيل الرحلة"
                            className="p-1.5 rounded-lg bg-slate-100 text-[#1E293B] hover:bg-slate-200 transition-colors cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>

                          {/* Delete Trip */}
                          <button
                            onClick={() => handleDeleteTrip(trip.id)}
                            title="حذف الرحلة"
                            className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modals */}
      <TripDispatchModal
        isOpen={isDispatchOpen}
        onClose={() => setIsDispatchOpen(false)}
        tripToEdit={editingTrip}
        onSaved={reloadData}
      />

      <TripMilestonesModal
        isOpen={isMilestoneOpen}
        onClose={() => setIsMilestoneOpen(false)}
        trip={milestoneTrip}
        onUpdated={reloadData}
      />

      <CarInspectionModal
        isOpen={isInspectionOpen}
        onClose={() => setIsInspectionOpen(false)}
        trip={inspectionTrip}
        type={inspectionType}
        onSaved={reloadData}
      />

      <ChauffeurTripSheetModal
        isOpen={isSheetOpen}
        onClose={() => setIsSheetOpen(false)}
        trip={sheetTrip}
      />
    </div>
  );
};
