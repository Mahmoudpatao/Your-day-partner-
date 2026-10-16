import React, { useState } from 'react';
import {
  CalendarDays,
  Clock,
  Users,
  Grid,
  FileSpreadsheet,
  AlertTriangle,
  Plus,
  CheckCircle2,
  MapPin,
  Sparkles,
  ShieldAlert,
  ChevronRight,
  Maximize2,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { hallV2Storage } from '../services/hallV2Storage';
import { hallStorage } from '../services/hallStorage';
import {
  HallShiftAssignment,
  HallBEO,
  HallFloorPlan,
  HallTable,
  ShiftRole,
  ShiftStatus,
} from '../types/v2';
import { Button } from '../../../components/common/Button';
import { storage } from '../../../services/storage';

export const HallOperationsView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency } = useAuth();
  const bookings = storage.getBookings(currentBusiness?.id, currentBranchId);
  const employees = storage.getEmployees(currentBusiness?.id);
  const halls = hallStorage.getHalls(currentBusiness?.id, currentBranchId);

  const [activeSubTab, setActiveSubTab] = useState<'beo' | 'shifts' | 'floorplan'>('beo');
  const [selectedBookingId, setSelectedBookingId] = useState(bookings[0]?.id || 'book_baron_demo_1');

  // Shifts state
  const [shifts, setShifts] = useState<HallShiftAssignment[]>(() =>
    hallV2Storage.getShiftAssignments(currentBusiness?.id)
  );
  const [conflictWarning, setConflictWarning] = useState<string | null>(null);

  // New Shift Modal
  const [isShiftModalOpen, setIsShiftModalOpen] = useState(false);
  const [shiftEmpId, setShiftEmpId] = useState(employees[0]?.id || '');
  const [shiftRole, setShiftRole] = useState<ShiftRole>('event_manager');
  const [shiftDate, setShiftDate] = useState('2026-11-15');
  const [shiftStartTime, setShiftStartTime] = useState('16:00');
  const [shiftEndTime, setShiftEndTime] = useState('02:00');
  const [shiftHourlyRate, setShiftHourlyRate] = useState('120');

  // BEO state
  const [beo, setBeo] = useState<HallBEO | undefined>(() =>
    hallV2Storage.getBEOByBookingId(selectedBookingId)
  );

  // Floor plan state
  const [floorPlan, setFloorPlan] = useState<HallFloorPlan | undefined>(() =>
    hallV2Storage.getFloorPlanByBookingId(selectedBookingId)
  );

  const selectedBooking = bookings.find((b) => b.id === selectedBookingId);

  const refreshData = () => {
    setShifts(hallV2Storage.getShiftAssignments(currentBusiness?.id));
    setBeo(hallV2Storage.getBEOByBookingId(selectedBookingId));
    setFloorPlan(hallV2Storage.getFloorPlanByBookingId(selectedBookingId));
  };

  const handleCreateShift = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find((e) => e.id === shiftEmpId);
    if (!emp) return;

    const rate = parseFloat(shiftHourlyRate) || 100;
    const startH = parseInt(shiftStartTime.split(':')[0] || '16');
    const endH = parseInt(shiftEndTime.split(':')[0] || '02');
    const hours = endH < startH ? endH + 24 - startH : endH - startH;
    const totalCost = hours * rate;

    const newShift: HallShiftAssignment = {
      id: 'shift_' + Date.now(),
      bookingId: selectedBookingId,
      businessId: currentBusiness?.id || 'biz_halls_baron',
      branchId: currentBranchId || 'branch_halls_cairo',
      employeeId: emp.id,
      employeeName: emp.name,
      role: shiftRole,
      shiftDate,
      startTime: shiftStartTime,
      endTime: shiftEndTime,
      hourlyRate: rate,
      totalCost,
      status: 'confirmed',
      createdAt: new Date().toISOString(),
    };

    const res = hallV2Storage.saveShiftAssignment(newShift);
    if (res.conflictWarning) {
      setConflictWarning(res.conflictWarning);
    } else {
      setConflictWarning(null);
    }
    setIsShiftModalOpen(false);
    refreshData();
  };

  // 2D Floor Plan: Add Table
  const handleAddTable = (type: 'round_10' | 'round_12' | 'vip_rectangle') => {
    if (!floorPlan) return;
    const capacity = type === 'round_10' ? 10 : 12;
    const newTable: HallTable = {
      id: 'tbl_' + Date.now(),
      number: floorPlan.tables.length + 1,
      type,
      capacity,
      x: 30 + (floorPlan.tables.length % 5) * 12,
      y: 40 + Math.floor(floorPlan.tables.length / 5) * 15,
      label: `طاولة رقم ${floorPlan.tables.length + 1}`,
      assignedGuests: [],
    };
    const updatedFP: HallFloorPlan = {
      ...floorPlan,
      tables: [...floorPlan.tables, newTable],
      totalSeatedCapacity: floorPlan.totalSeatedCapacity + capacity,
      updatedAt: new Date().toISOString(),
    };
    hallV2Storage.saveFloorPlan(updatedFP);
    setFloorPlan(updatedFP);
  };

  const roleLabels: Record<ShiftRole, string> = {
    event_manager: 'مدير الحفل',
    banquet_captain: 'كابتن الصالة والبوفيه',
    floor_supervisor: 'مشرف الصالة',
    receptionist: 'مسؤولة الاستقبال',
    waiter: 'ويتر سيرفيس',
    kitchen_chef: 'شيف المطبخ الرئيسي',
    kitchen_staff: 'طاقم المطبخ',
    security: 'أمن وحراسة',
    valet: 'فاليه وسيارات',
    cleaning: 'فريق النظافة والتطهير',
    setup_crew: 'فريق التجهيز والفرش',
    sound_lighting_tech: 'فني صوت وإضاءة',
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1E293B] flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-[#582F8E]" />
            <span>تشغيل المناسبات والورديات (Operations & Shift Roster)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            جدول تشغيل الحفل الميداني (BEO)، توزيع ورديات موظفي المنظومة مع كشف التعارضات، ومخطط الطاولات والمقاعد.
          </p>
        </div>

        {/* Booking Selector */}
        <div className="flex items-center gap-2 bg-white p-1 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-xs text-slate-500 px-2 font-medium">المناسبة المختارة:</span>
          <select
            value={selectedBookingId}
            onChange={(e) => {
              setSelectedBookingId(e.target.value);
              setBeo(hallV2Storage.getBEOByBookingId(e.target.value));
              setFloorPlan(hallV2Storage.getFloorPlanByBookingId(e.target.value));
            }}
            className="text-xs font-bold text-[#582F8E] bg-slate-50 py-1.5 px-3 rounded-lg border border-slate-200 focus:outline-hidden"
          >
            {bookings.map((b) => (
              <option key={b.id} value={b.id}>
                عقد {b.bookingNumber} • {b.eventDate} ({b.totalAmount.toLocaleString()} {currency})
              </option>
            ))}
          </select>
        </div>
      </div>

      {conflictWarning && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-center justify-between">
          <div className="flex items-center gap-2 font-medium">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{conflictWarning}</span>
          </div>
          <button onClick={() => setConflictWarning(null)} className="text-amber-900 font-bold hover:underline">
            إغلاق
          </button>
        </div>
      )}

      {/* Operations Sub-Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveSubTab('beo')}
          className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 ${
            activeSubTab === 'beo' ? 'bg-[#582F8E] text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <FileSpreadsheet className="w-3.5 h-3.5" /> أمر تشغيل الحفلة (BEO & Timeline)
        </button>
        <button
          onClick={() => setActiveSubTab('shifts')}
          className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 ${
            activeSubTab === 'shifts' ? 'bg-[#582F8E] text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Users className="w-3.5 h-3.5" /> الموظفون وورديات الحفل ({shifts.length})
        </button>
        <button
          onClick={() => setActiveSubTab('floorplan')}
          className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 ${
            activeSubTab === 'floorplan' ? 'bg-[#582F8E] text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Grid className="w-3.5 h-3.5" /> مخطط الطاولات والقاعة (2D Floor Plan)
        </button>
      </div>

      {/* SUB-TAB 1: BEO & Timeline */}
      {activeSubTab === 'beo' && (
        <div className="space-y-4">
          {beo ? (
            <div className="bg-white rounded-[16px] border border-slate-200 shadow-xs p-6 space-y-6">
              {/* Header Box */}
              <div className="flex flex-col md:flex-row md:items-center justify-between border-b pb-4 gap-3">
                <div>
                  <span className="text-[11px] font-bold text-purple-700">BANQUET EVENT ORDER (BEO)</span>
                  <h3 className="text-base font-black text-slate-900">
                    أمر التشغيل الميداني لحفل زفاف رقم ({selectedBooking?.bookingNumber || 'BK-HALL-01'})
                  </h3>
                  <p className="text-xs text-slate-500">
                    التاريخ: <strong className="text-slate-800">{beo.eventDate}</strong> • كابتن الصالة المسؤول:{' '}
                    <strong className="text-[#582F8E]">{beo.captainName}</strong>
                  </p>
                </div>

                <div className="flex items-center gap-3 bg-purple-50 p-3 rounded-xl border border-purple-100 text-xs">
                  <div>
                    <span className="text-slate-500 block">العدد المضمون:</span>
                    <strong className="text-base font-mono text-purple-900">{beo.headCountGuaranteed} ضيف</strong>
                  </div>
                  <div className="border-r border-purple-200 pr-3">
                    <span className="text-slate-500 block">العدد المتوقع:</span>
                    <strong className="text-base font-mono text-slate-700">{beo.headCountExpected} ضيف</strong>
                  </div>
                </div>
              </div>

              {/* Run of Show Milestones */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#582F8E]" />
                  <span>الجدول الزمني الدقيق لفقرات الحفل (Run of Show)</span>
                </h4>

                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {beo.runOfShow.map((item) => (
                    <div
                      key={item.id}
                      className="p-3 flex items-start justify-between gap-4 bg-white hover:bg-slate-50/70 text-xs"
                    >
                      <div className="flex items-center gap-2 w-28 shrink-0 font-mono font-bold text-purple-900">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>{item.time}</span>
                      </div>
                      <div className="flex-1 space-y-0.5">
                        <p className="font-bold text-slate-900">{item.activity}</p>
                        {item.notes && <p className="text-[11px] text-slate-500">{item.notes}</p>}
                      </div>
                      <div className="text-left w-48 text-[11px] text-slate-600 font-medium shrink-0">
                        المسؤول: {item.responsibleRole}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Special Instructions & Staging */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-1.5">
                  <h5 className="font-bold text-slate-900">تعليمات البوفيه والمأكولات:</h5>
                  <p className="text-slate-600 text-[11px] leading-relaxed">{beo.beverageSetup}</p>
                  <p className="text-purple-900 font-medium text-[11px]">{beo.specialDietaryRequirements}</p>
                </div>

                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-1.5">
                  <h5 className="font-bold text-slate-900">توجيهات المسرح وشاشات العرض:</h5>
                  <p className="text-slate-600 text-[11px] leading-relaxed">{beo.stagingAndAVInstructions}</p>
                  <p className="text-slate-600 text-[11px] leading-relaxed">{beo.setupInstructions}</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center bg-white rounded-xl border border-dashed border-slate-200 space-y-3">
              <p className="text-xs text-slate-500">لا يوجد أمر تشغيل BEO مسجل لهذا الحجز بعد.</p>
              <Button
                variant="primary"
                onClick={() => {
                  const defaultBEO: HallBEO = {
                    id: 'beo_' + Date.now(),
                    bookingId: selectedBookingId,
                    businessId: currentBusiness?.id || 'biz_halls_baron',
                    hallId: 'hall_baron_royal',
                    eventDate: selectedBooking?.eventDate || '2026-11-20',
                    headCountGuaranteed: selectedBooking?.hallDetails?.guestCount || 300,
                    headCountExpected: (selectedBooking?.hallDetails?.guestCount || 300) + 30,
                    captainEmployeeId: 'emp_halls_2',
                    captainName: 'محمد سعيد الشريف',
                    runOfShow: [
                      { id: 'ros_1', time: '17:00', activity: 'اكتمال فحص التكييف والإضاءة ونظافة القاعة', responsibleRole: 'فريق الإشراف', isCompleted: false },
                      { id: 'ros_2', time: '18:30', activity: 'فتح قاعة الاستقبال وبدء توزيع مشروبات الترحيب', responsibleRole: 'مضيفات الاستقبال', isCompleted: false },
                      { id: 'ros_3', time: '20:30', activity: 'بدء الزفة المصرية ودخول العروسين للقاعة', responsibleRole: 'فرقة الزفة', isCompleted: false },
                      { id: 'ros_4', time: '22:00', activity: 'افتتاح بوفيه العشاء المفتوح لكبار الزوار', responsibleRole: 'شيف المطبخ', isCompleted: false },
                    ],
                    menuCourses: [],
                    beverageSetup: 'بار عصائر ومياه مفتوح طوال الحفل.',
                    specialDietaryRequirements: 'لا توجد حساسيات مسجلة.',
                    stagingAndAVInstructions: 'تشغيل شاشات الـ LED بالصور التذكارية.',
                    setupInstructions: '30 طاولة دائرية مع تزيين الورد الطبيعي.',
                    status: 'confirmed',
                    updatedAt: new Date().toISOString(),
                  };
                  hallV2Storage.saveBEO(defaultBEO);
                  setBeo(defaultBEO);
                }}
              >
                إنشاء أمر تشغيل (Initialize BEO)
              </Button>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: Shift Roster */}
      {activeSubTab === 'shifts' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-[#582F8E]" />
              <span>طاقم العمل وتكليفات الورديات للحفل (Shift Roster)</span>
            </h3>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsShiftModalOpen(true)}
              icon={<Plus className="w-3.5 h-3.5" />}
            >
              إضافة وردية موظف
            </Button>
          </div>

          <div className="bg-white rounded-[16px] border border-slate-200 shadow-xs overflow-hidden">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="p-3 font-bold">الموظف</th>
                  <th className="p-3 font-bold">الدور والمسؤولية</th>
                  <th className="p-3 font-bold">التاريخ</th>
                  <th className="p-3 font-bold">ساعات الوردية</th>
                  <th className="p-3 font-bold">أجر الساعة</th>
                  <th className="p-3 font-bold">التكلفة الإجمالية</th>
                  <th className="p-3 font-bold">الحالة</th>
                  <th className="p-3 font-bold">الملاحظات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {shifts.map((shift) => (
                  <tr key={shift.id} className="hover:bg-slate-50/60">
                    <td className="p-3 font-bold text-slate-900">{shift.employeeName}</td>
                    <td className="p-3 text-purple-900 font-semibold">{roleLabels[shift.role] || shift.role}</td>
                    <td className="p-3 font-mono">{shift.shiftDate}</td>
                    <td className="p-3 font-mono font-bold text-slate-700">
                      {shift.startTime} ➔ {shift.endTime}
                    </td>
                    <td className="p-3 font-mono">{shift.hourlyRate} {currency}/ساعة</td>
                    <td className="p-3 font-mono font-bold text-[#582F8E]">
                      {shift.totalCost ? `${shift.totalCost.toLocaleString()} ${currency}` : '—'}
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-700">
                        مؤكدة
                      </span>
                    </td>
                    <td className="p-3 text-slate-500 text-[11px]">{shift.notes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: 2D Floor Plan */}
      {activeSubTab === 'floorplan' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                مخطط الطاولات والجلوس التفاعلي • {floorPlan?.title || 'مخطط القاعة'}
              </h3>
              <p className="text-xs text-slate-500">
                إجمالي المقاعد المتاحة:{' '}
                <strong className="text-[#582F8E] font-mono">{floorPlan?.totalSeatedCapacity || 300} مقعد</strong>
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleAddTable('round_10')}
                icon={<Plus className="w-3.5 h-3.5" />}
              >
                طاولة دائرية (10 أفراد)
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleAddTable('vip_rectangle')}
                icon={<Plus className="w-3.5 h-3.5" />}
              >
                طاولة VIP مستطيلة (12 فرد)
              </Button>
            </div>
          </div>

          {/* Visual 2D Canvas Viewport */}
          <div className="relative w-full h-[520px] bg-slate-900 rounded-[20px] border border-slate-800 p-4 overflow-hidden shadow-inner select-none">
            {/* Stage */}
            <div
              className="absolute bg-gradient-to-r from-purple-800 to-indigo-800 border-2 border-purple-400 rounded-xl flex items-center justify-center text-white font-black text-xs shadow-lg"
              style={{
                left: `${floorPlan?.stagePosition.x || 35}%`,
                top: `${floorPlan?.stagePosition.y || 8}%`,
                width: `${floorPlan?.stagePosition.width || 30}%`,
                height: `${floorPlan?.stagePosition.height || 14}%`,
              }}
            >
              {floorPlan?.stagePosition.label || 'مسرح الكوشة الملكية'}
            </div>

            {/* Dancefloor */}
            <div
              className="absolute border border-dashed border-purple-400/40 bg-purple-950/30 rounded-xl flex items-center justify-center text-purple-300 text-[11px] font-bold"
              style={{
                left: `${floorPlan?.dancefloorPosition.x || 35}%`,
                top: `${floorPlan?.dancefloorPosition.y || 26}%`,
                width: `${floorPlan?.dancefloorPosition.width || 30}%`,
                height: `${floorPlan?.dancefloorPosition.height || 18}%`,
              }}
            >
              منطقة الرقص (Dancefloor)
            </div>

            {/* Tables */}
            {floorPlan?.tables.map((table) => {
              const isVIP = table.type === 'vip_rectangle';
              return (
                <div
                  key={table.id}
                  className={`absolute flex flex-col items-center justify-center p-1.5 transition-transform hover:scale-110 cursor-pointer shadow-md ${
                    isVIP
                      ? 'bg-amber-600 text-white rounded-lg border-2 border-amber-300'
                      : 'bg-white text-slate-900 rounded-full border-2 border-[#582F8E]'
                  }`}
                  style={{
                    left: `${table.x}%`,
                    top: `${table.y}%`,
                    width: isVIP ? '90px' : '64px',
                    height: isVIP ? '48px' : '64px',
                  }}
                  title={`طاولة رقم ${table.number} - السعة: ${table.capacity} مقاعد`}
                >
                  <span className="text-[10px] font-bold font-mono">طاولة {table.number}</span>
                  <span className="text-[9px] opacity-80 font-mono">({table.capacity} فرد)</span>
                </div>
              );
            })}

            {/* Buffet */}
            <div
              className="absolute bg-slate-800 border border-slate-700 rounded-lg flex items-center justify-center text-slate-300 text-[11px] font-bold"
              style={{
                left: `${floorPlan?.buffetPosition.x || 10}%`,
                top: `${floorPlan?.buffetPosition.y || 88}%`,
                width: `${floorPlan?.buffetPosition.width || 80}%`,
                height: `${floorPlan?.buffetPosition.height || 8}%`,
              }}
            >
              محطات البوفيه المفتوح والضيافة (Open Buffet Stations)
            </div>
          </div>
        </div>
      )}

      {/* Add Shift Modal */}
      {isShiftModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-[20px] max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-[#582F8E]" />
              <span>إسناد وردية موظف للحفل</span>
            </h3>

            <form onSubmit={handleCreateShift} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">الموظف المسجل بالنظام *</label>
                <select
                  value={shiftEmpId}
                  onChange={(e) => setShiftEmpId(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg"
                  required
                >
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({emp.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">الدور الميداني للوردية *</label>
                <select
                  value={shiftRole}
                  onChange={(e) => setShiftRole(e.target.value as ShiftRole)}
                  className="w-full p-2 border border-slate-200 rounded-lg"
                >
                  {Object.entries(roleLabels).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">وقت البدء *</label>
                  <input
                    type="time"
                    value={shiftStartTime}
                    onChange={(e) => setShiftStartTime(e.target.value)}
                    className="w-full p-2 border border-slate-200 rounded-lg font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">وقت الانتهاء *</label>
                  <input
                    type="time"
                    value={shiftEndTime}
                    onChange={(e) => setShiftEndTime(e.target.value)}
                    className="w-full p-2 border border-slate-200 rounded-lg font-mono"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">أجر الساعة التقديري (ج.م)</label>
                <input
                  type="number"
                  value={shiftHourlyRate}
                  onChange={(e) => setShiftHourlyRate(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg font-mono"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button variant="outline" type="button" onClick={() => setIsShiftModalOpen(false)}>
                  إلغاء
                </Button>
                <Button variant="primary" type="submit">
                  حفظ الوردية
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
