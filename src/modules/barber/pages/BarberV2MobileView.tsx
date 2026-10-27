import React, { useState } from 'react';
import {
  Navigation,
  Plus,
  MapPin,
  Clock,
  CheckSquare,
  Square,
  ShieldCheck,
  CheckCircle2,
  Truck,
  User,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { barberV2Storage } from '../services/barberV2Storage';
import { barberStorage } from '../services/barberStorage';
import { BarberWaybillV2, WaybillStatus } from '../types/v2';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { Input, Select } from '../../../components/common/FormInputs';

const STATUS_MAP: Record<WaybillStatus, { label: string; badge: string }> = {
  draft: { label: 'مسودة الإيفاد', badge: 'bg-slate-100 text-slate-700' },
  dispatched: { label: 'في الطريق للوجهة', badge: 'bg-[#582F8E]/10 text-[#582F8E]' },
  arrived: { label: 'تم الوصول للموقع', badge: 'bg-emerald-50 text-emerald-700' },
  session_active: { label: 'الجلسة جارية بالخارج', badge: 'bg-blue-50 text-blue-700' },
  returned: { label: 'عاد للصالون واستلمت الحقائب', badge: 'bg-purple-50 text-purple-700' },
  cancelled: { label: 'ملغي', badge: 'bg-rose-50 text-rose-700' },
};

export const BarberV2MobileView: React.FC = () => {
  const { currentBusiness, currentBranch } = useAuth();
  const businessId = currentBusiness?.id || 'biz_barber_1';
  const branchId = currentBranch?.id;

  const [waybills, setWaybills] = useState<BarberWaybillV2[]>(() =>
    barberV2Storage.getWaybills(businessId, branchId)
  );

  const barbers = barberStorage.getBarbers(businessId, branchId);

  const [activeWaybill, setActiveWaybill] = useState<BarberWaybillV2 | null>(() =>
    waybills.length > 0 ? waybills[0] : null
  );

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formState, setFormState] = useState({
    leadBarberId: barbers.length > 0 ? barbers[0].id : '',
    destinationType: 'hotel_suite' as const,
    destinationAddress: '',
    destinationCity: 'القاهرة - التجمع الخامس',
    scheduledDepartureTime: '13:00',
    targetArrivalTime: '13:45',
    notes: '',
  });

  const refreshWaybills = () => {
    const list = barberV2Storage.getWaybills(businessId, branchId);
    setWaybills(list);
    if (activeWaybill) {
      const updated = list.find((w) => w.id === activeWaybill.id);
      setActiveWaybill(updated || (list.length > 0 ? list[0] : null));
    } else if (list.length > 0) {
      setActiveWaybill(list[0]);
    }
  };

  const handleCreateWaybill = (e: React.FormEvent) => {
    e.preventDefault();
    const leadBarber = barbers.find((b) => b.id === formState.leadBarberId);

    const newWaybill: BarberWaybillV2 = {
      id: `waybill_v2_${Date.now()}`,
      businessId,
      branchId: branchId || 'branch_barber_1',
      bookingId: `bk_mobile_${Date.now()}`,
      leadBarberId: formState.leadBarberId,
      leadBarberName: leadBarber?.name || 'مصفف الحلاقة المتنقل',
      destinationType: formState.destinationType,
      destinationAddress: formState.destinationAddress,
      destinationCity: formState.destinationCity,
      scheduledDepartureTime: formState.scheduledDepartureTime,
      targetArrivalTime: formState.targetArrivalTime,
      arrivalVerificationMethod: 'manual',
      status: 'draft',
      checklistComplete: false,
      notes: formState.notes,
      createdAt: new Date().toISOString(),
      equipmentKit: [
        { itemId: 'kit_1', itemName: 'حقيبة ماكينات واليس اللاسلكية الاحترافية (Wahl Magic Clip + Senior)', category: 'clippers', checkedOut: true, checkedIn: false, condition: 'pristine' },
        { itemId: 'kit_2', itemName: 'مقصات يابانية ميزوتاني (Mizutani Shears) معقمة', category: 'shears', checkedOut: true, checkedIn: false, condition: 'pristine' },
        { itemId: 'kit_3', itemName: 'جهاز بخار متنقل وسخان فوط ساخنة', category: 'hot_towel_steamer', checkedOut: true, checkedIn: false, condition: 'pristine' },
        { itemId: 'kit_4', itemName: 'رينج لايت ومرآة إضاءة نقية LED قابلة للطي', category: 'mirror_light', checkedOut: true, checkedIn: false, condition: 'good' },
        { itemId: 'kit_5', itemName: 'حقيبة مستهلكات معقمة (أمواس، شفرات، ماسكات كولاجين، كولونيا)', category: 'consumables', checkedOut: true, checkedIn: false, condition: 'pristine' },
      ],
    };

    barberV2Storage.saveWaybill(newWaybill);
    refreshWaybills();
    setActiveWaybill(newWaybill);
    setIsModalOpen(false);
  };

  const handleToggleKitItem = (itemId: string, field: 'checkedOut' | 'checkedIn') => {
    if (!activeWaybill) return;
    const updatedKit = activeWaybill.equipmentKit.map((item) => {
      if (item.itemId === itemId) {
        return { ...item, [field]: !item[field] };
      }
      return item;
    });

    const isAllCheckedOut = updatedKit.every((item) => item.checkedOut);
    const updatedWaybill: BarberWaybillV2 = {
      ...activeWaybill,
      equipmentKit: updatedKit,
      checklistComplete: isAllCheckedOut,
    };

    barberV2Storage.saveWaybill(updatedWaybill);
    refreshWaybills();
  };

  const handleStatusChange = (status: WaybillStatus) => {
    if (!activeWaybill) return;
    const updated = { ...activeWaybill, status };
    barberV2Storage.saveWaybill(updated);
    refreshWaybills();
  };

  const handleManualArrivalVerification = () => {
    if (!activeWaybill) return;
    barberV2Storage.verifyArrival(activeWaybill.id, businessId, 'manual');
    refreshWaybills();
  };

  return (
    <div className="space-y-6 font-['Cairo'] text-[#1E293B]">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#582F8E]/10 text-[#582F8E] flex items-center justify-center font-bold">
            <Navigation className="w-5 h-5 text-[#582F8E]" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#1E293B]">الإيفاد الخارجي وبوالص الحركة (Mobile Ops & Waybills V2)</h1>
            <p className="text-sm text-slate-500">
              إدارة زيارات الفنادق وأجنحة العرسان، تدقيق حقائب الماكينات المعقمة، وتأكيد الوصول الميداني
            </p>
          </div>
        </div>

        <Button
          onClick={() => {
            setFormState({
              leadBarberId: barbers.length > 0 ? barbers[0].id : '',
              destinationType: 'hotel_suite',
              destinationAddress: '',
              destinationCity: 'القاهرة - التجمع الخامس',
              scheduledDepartureTime: '13:00',
              targetArrivalTime: '13:45',
              notes: '',
            });
            setIsModalOpen(true);
          }}
          className="bg-[#582F8E] hover:bg-[#482575] text-white flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>إصدار بوليصة إيفاد خارجي</span>
        </Button>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Waybills List */}
        <div className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-xs space-y-4">
          <h2 className="text-lg font-bold text-[#1E293B] flex items-center justify-between">
            <span>بوالص الإيفاد الصادرة</span>
            <span className="text-xs bg-[#582F8E]/10 text-[#582F8E] px-2 py-0.5 rounded-full font-bold">
              {waybills.length}
            </span>
          </h2>

          <div className="space-y-3">
            {waybills.map((w) => {
              const isSelected = activeWaybill?.id === w.id;
              const status = STATUS_MAP[w.status] || STATUS_MAP.draft;

              return (
                <div
                  key={w.id}
                  onClick={() => setActiveWaybill(w)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#582F8E] bg-[#F8FAFC] shadow-xs'
                      : 'border-[#E2E8F0] bg-white hover:border-[#582F8E]/40'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-bold text-[#1E293B] text-sm">{w.leadBarberName}</h3>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-1">{w.destinationAddress}</p>
                    </div>
                    <span className={`text-[11px] px-2 py-0.5 rounded-full font-bold ${status.badge}`}>
                      {status.label}
                    </span>
                  </div>

                  <div className="mt-3 pt-2 border-t border-[#E2E8F0] flex items-center justify-between text-xs text-slate-500">
                    <span>انطلاق: {w.scheduledDepartureTime}</span>
                    <span>وصول: {w.targetArrivalTime}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Columns: Active Waybill Detail */}
        {activeWaybill ? (
          <div className="lg:col-span-2 space-y-6">
            {/* Overview Card */}
            <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0]">
                <div>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#582F8E]/10 text-[#582F8E]">
                    {activeWaybill.destinationType === 'hotel_suite' ? 'جناح فندقي' : 'قاعة زفاف'}
                  </span>
                  <h2 className="text-xl font-bold text-[#1E293B] mt-1">{activeWaybill.destinationAddress}</h2>
                  <p className="text-xs text-slate-500">{activeWaybill.destinationCity}</p>
                </div>

                <div className="flex items-center gap-2">
                  {activeWaybill.status === 'draft' && (
                    <button
                      onClick={() => handleStatusChange('dispatched')}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#582F8E] hover:bg-[#482575] text-white"
                    >
                      بدء الانطلاق بالسيارة
                    </button>
                  )}

                  {activeWaybill.status === 'dispatched' && (
                    <button
                      onClick={handleManualArrivalVerification}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>تأكيد الوصول للموقع (يدوياً)</span>
                    </button>
                  )}

                  {activeWaybill.status === 'arrived' && (
                    <button
                      onClick={() => handleStatusChange('session_active')}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      بدء جلسة الحلاقة
                    </button>
                  )}

                  {activeWaybill.status === 'session_active' && (
                    <button
                      onClick={() => handleStatusChange('returned')}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white"
                    >
                      تسليم الحقائب والعودة
                    </button>
                  )}
                </div>
              </div>

              {/* Waybill Details */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]">
                  <span className="text-slate-500 block">الحلاق المسؤول</span>
                  <span className="font-bold text-[#1E293B] text-sm mt-0.5 block">{activeWaybill.leadBarberName}</span>
                </div>
                <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]">
                  <span className="text-slate-500 block">الانطلاق المجدول</span>
                  <span className="font-bold text-[#1E293B] text-sm mt-0.5 block">{activeWaybill.scheduledDepartureTime}</span>
                </div>
                <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]">
                  <span className="text-slate-500 block">الوصول الفعلي</span>
                  <span className="font-bold text-emerald-700 text-sm mt-0.5 block">
                    {activeWaybill.actualArrivalTime || 'في الانتظار'}
                  </span>
                </div>
                <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]">
                  <span className="text-slate-500 block">طريقة التحقق</span>
                  <span className="font-bold text-[#582F8E] text-sm mt-0.5 block">
                    {activeWaybill.arrivalVerificationMethod === 'manual' ? 'يدوي ومصادق' : 'GPS'}
                  </span>
                </div>
              </div>

              {activeWaybill.notes && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                  <span className="font-bold">ملاحظات التحرك: </span>
                  {activeWaybill.notes}
                </div>
              )}
            </div>

            {/* Equipment Kit Checklist */}
            <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-[#1E293B] text-base">تدقيق حقيبة الأدوات والمعدات المعقمة</h3>
                  <p className="text-xs text-slate-500">تأكد من فحص جميع الأجهزة قبل الخروج وعند العودة</p>
                </div>
                <span
                  className={`text-xs px-2.5 py-1 rounded-full font-bold ${
                    activeWaybill.checklistComplete
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {activeWaybill.checklistComplete ? 'الحقيبة مكتملة ومطابقة ✓' : 'قيد التدقيق'}
                </span>
              </div>

              <div className="space-y-3">
                {activeWaybill.equipmentKit.map((item) => (
                  <div
                    key={item.itemId}
                    className="p-3.5 rounded-xl border border-[#E2E8F0] bg-white flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => handleToggleKitItem(item.itemId, 'checkedOut')}
                        className="text-[#582F8E]"
                      >
                        {item.checkedOut ? (
                          <CheckSquare className="w-4 h-4 text-[#582F8E]" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400" />
                        )}
                      </button>
                      <div>
                        <span className="font-bold text-[#1E293B] block">{item.itemName}</span>
                        <span className="text-[11px] text-slate-500">
                          حالة التعقيم: {item.condition === 'pristine' ? 'معقمة وممتازة' : 'جيدة'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-slate-400">استلام بعد العودة:</span>
                      <button
                        onClick={() => handleToggleKitItem(item.itemId, 'checkedIn')}
                        className={`px-2 py-1 rounded-lg font-bold ${
                          item.checkedIn ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {item.checkedIn ? 'استُلمت ✓' : 'لم تُستلم'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* Modal: New Waybill */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="إصدار بوليصة إيفاد خارجي">
        <form onSubmit={handleCreateWaybill} className="space-y-4">
          <Select
            label="الحلاق المسؤول عن الإيفاد"
            value={formState.leadBarberId}
            onChange={(e) => setFormState({ ...formState, leadBarberId: e.target.value })}
            options={barbers.map((b) => ({ value: b.id, label: `${b.name} (${b.roleTitle})` }))}
          />

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="نوع الوجهة"
              value={formState.destinationType}
              onChange={(e) => setFormState({ ...formState, destinationType: e.target.value as any })}
              options={[
                { value: 'hotel_suite', label: 'جناح فندقي' },
                { value: 'groom_house', label: 'منزل العريس' },
                { value: 'wedding_hall', label: 'قاعة الزفاف' },
              ]}
            />

            <Input
              label="المدينة والمنطقة"
              required
              value={formState.destinationCity}
              onChange={(e) => setFormState({ ...formState, destinationCity: e.target.value })}
            />
          </div>

          <Input
            label="العنوان التفصيلي واسم الفندق / الغرفة"
            required
            placeholder="مثال: فندق الفورسيزونز - جناح 1402"
            value={formState.destinationAddress}
            onChange={(e) => setFormState({ ...formState, destinationAddress: e.target.value })}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              type="time"
              label="وقت الانطلاق المجدول"
              required
              value={formState.scheduledDepartureTime}
              onChange={(e) => setFormState({ ...formState, scheduledDepartureTime: e.target.value })}
            />

            <Input
              type="time"
              label="وقت الوصول المستهدف"
              required
              value={formState.targetArrivalTime}
              onChange={(e) => setFormState({ ...formState, targetArrivalTime: e.target.value })}
            />
          </div>

          <Input
            label="ملاحظات وتصاريح الدخول"
            placeholder="مثال: مراجعة منسق الحفل للدخول من بوابة الخدمات"
            value={formState.notes}
            onChange={(e) => setFormState({ ...formState, notes: e.target.value })}
          />

          <div className="pt-4 flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" className="bg-[#582F8E] hover:bg-[#482575] text-white">
              إصدار بوليصة الإيفاد
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
