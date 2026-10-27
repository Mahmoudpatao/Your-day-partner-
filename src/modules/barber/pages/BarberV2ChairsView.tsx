import React, { useState } from 'react';
import {
  Scissors,
  Plus,
  Crown,
  CheckCircle2,
  Clock,
  AlertCircle,
  RefreshCw,
  Power,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { barberV2Storage } from '../services/barberV2Storage';
import { barberStorage } from '../services/barberStorage';
import { BarberChairV2, ChairStatus } from '../types/v2';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { Input, Select } from '../../../components/common/FormInputs';

const STATUS_LABELS: Record<ChairStatus, { label: string; badgeClass: string }> = {
  available: { label: 'متاح للخدمة', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  occupied: { label: 'مشغول بجلسة', badgeClass: 'bg-[#582F8E]/10 text-[#582F8E] border-[#582F8E]/30' },
  sanitizing: { label: 'جارٍ التعقيم والتطهير', badgeClass: 'bg-amber-50 text-amber-700 border-amber-200' },
  maintenance: { label: 'تحت الصيانة', badgeClass: 'bg-rose-50 text-rose-700 border-rose-200' },
};

export const BarberV2ChairsView: React.FC = () => {
  const { currentBusiness, currentBranch } = useAuth();
  const businessId = currentBusiness?.id || 'biz_barber_1';
  const branchId = currentBranch?.id;

  const [chairs, setChairs] = useState<BarberChairV2[]>(() =>
    barberV2Storage.getChairs(businessId, branchId)
  );

  const barbers = barberStorage.getBarbers(businessId, branchId);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formState, setFormState] = useState({
    name: '',
    chairNumber: 1,
    isVip: false,
    assignedBarberId: '',
  });

  const refreshChairs = () => {
    setChairs(barberV2Storage.getChairs(businessId, branchId));
  };

  const handleStatusChange = (chair: BarberChairV2, newStatus: ChairStatus) => {
    const updated = { ...chair, status: newStatus };
    barberV2Storage.saveChair(updated);
    refreshChairs();
  };

  const handleCreateChair = (e: React.FormEvent) => {
    e.preventDefault();
    const newChair: BarberChairV2 = {
      id: `chair_v2_${Date.now()}`,
      businessId,
      branchId: branchId || 'branch_barber_1',
      chairNumber: formState.chairNumber,
      name: formState.name,
      isVip: formState.isVip,
      status: 'available',
      assignedBarberId: formState.assignedBarberId || undefined,
      active: true,
    };

    barberV2Storage.saveChair(newChair);
    refreshChairs();
    setIsModalOpen(false);
  };

  const totalChairs = chairs.length;
  const availableChairs = chairs.filter((c) => c.status === 'available').length;
  const occupiedChairs = chairs.filter((c) => c.status === 'occupied').length;
  const vipChairs = chairs.filter((c) => c.isVip).length;

  return (
    <div className="space-y-6 font-['Cairo'] text-[#1E293B]">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#582F8E]/10 text-[#582F8E] flex items-center justify-center font-bold">
            <Scissors className="w-5 h-5 text-[#582F8E]" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#1E293B]">إدارة الكراسي والقدرة الاستيعابية (Chairs & Stations V2)</h1>
            <p className="text-sm text-slate-500">
              توزيع محطات الحلاقة، تخصيص مقاعد VIP الملكية للعرسان، ومراقبة حالة التعقيم والإشغال في الوقت الفعلي
            </p>
          </div>
        </div>

        <Button
          onClick={() => {
            setFormState({
              name: '',
              chairNumber: chairs.length + 1,
              isVip: false,
              assignedBarberId: '',
            });
            setIsModalOpen(true);
          }}
          className="bg-[#582F8E] hover:bg-[#482575] text-white flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>إضافة محطة / كرسي جديد</span>
        </Button>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <span className="text-xs font-medium text-slate-500">إجمالي الكراسي بالمقر</span>
          <p className="text-2xl font-bold text-[#1E293B] mt-1">{totalChairs}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <span className="text-xs font-medium text-slate-500">الكراسي المتاحة حالياً</span>
          <p className="text-2xl font-bold text-emerald-700 mt-1">{availableChairs}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <span className="text-xs font-medium text-slate-500">جلسات قيد التنفيذ (مشغول)</span>
          <p className="text-2xl font-bold text-[#582F8E] mt-1">{occupiedChairs}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <span className="text-xs font-medium text-slate-500">محطات VIP الملكية</span>
          <p className="text-2xl font-bold text-[#582F8E] mt-1">{vipChairs}</p>
        </div>
      </div>

      {/* Chairs Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {chairs.map((chair) => {
          const barber = barbers.find((b) => b.id === chair.assignedBarberId);
          const statusInfo = STATUS_LABELS[chair.status] || STATUS_LABELS.available;

          return (
            <div
              key={chair.id}
              className={`bg-white rounded-2xl p-5 border transition-all shadow-xs flex flex-col justify-between ${
                chair.isVip ? 'border-[#582F8E]/40 bg-gradient-to-b from-white to-[#F8FAFC]' : 'border-[#E2E8F0]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-[#582F8E]/10 text-[#582F8E] font-bold text-sm flex items-center justify-center">
                      #{chair.chairNumber}
                    </span>
                    <div>
                      <h3 className="font-bold text-[#1E293B] text-base">{chair.name}</h3>
                      {chair.isVip && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#582F8E]">
                          <Crown className="w-3 h-3 text-[#582F8E]" />
                          <span>محطة VIP للعرسان</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <span className={`text-xs px-2.5 py-1 rounded-full border font-bold ${statusInfo.badgeClass}`}>
                    {statusInfo.label}
                  </span>
                </div>

                <div className="mt-4 pt-3 border-t border-[#E2E8F0] space-y-2 text-xs text-slate-600">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">الحلاق المخصص:</span>
                    <span className="font-medium text-[#1E293B]">
                      {barber ? `${barber.name} (${barber.roleTitle === 'master_barber' ? 'ماستر' : 'مصفف'})` : 'غير معين'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Status Action Buttons */}
              <div className="mt-5 pt-3 border-t border-[#E2E8F0] flex items-center justify-between gap-1">
                <button
                  onClick={() => handleStatusChange(chair, 'available')}
                  className={`text-xs px-2.5 py-1 rounded-lg font-medium transition-colors ${
                    chair.status === 'available'
                      ? 'bg-emerald-600 text-white font-bold'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  إتاحة
                </button>
                <button
                  onClick={() => handleStatusChange(chair, 'occupied')}
                  className={`text-xs px-2.5 py-1 rounded-lg font-medium transition-colors ${
                    chair.status === 'occupied'
                      ? 'bg-[#582F8E] text-white font-bold'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  جلسة الآن
                </button>
                <button
                  onClick={() => handleStatusChange(chair, 'sanitizing')}
                  className={`text-xs px-2.5 py-1 rounded-lg font-medium transition-colors ${
                    chair.status === 'sanitizing'
                      ? 'bg-amber-600 text-white font-bold'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  تعقيم
                </button>
                <button
                  onClick={() => handleStatusChange(chair, 'maintenance')}
                  className={`text-xs px-2.5 py-1 rounded-lg font-medium transition-colors ${
                    chair.status === 'maintenance'
                      ? 'bg-rose-600 text-white font-bold'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  صيانة
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal: Create Chair */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="إضافة كرسي / محطة حلاقة">
        <form onSubmit={handleCreateChair} className="space-y-4">
          <Input
            label="اسم المحطة"
            required
            placeholder="مثال: محطة العريس الملكية (VIP)"
            value={formState.name}
            onChange={(e) => setFormState({ ...formState, name: e.target.value })}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              type="number"
              label="رقم الكرسي"
              required
              value={formState.chairNumber}
              onChange={(e) => setFormState({ ...formState, chairNumber: Number(e.target.value) })}
            />

            <Select
              label="الحلاق المسؤول افتراضياً"
              value={formState.assignedBarberId}
              onChange={(e) => setFormState({ ...formState, assignedBarberId: e.target.value })}
              options={[
                { value: '', label: 'بدون تخصيص افتراضي' },
                ...barbers.map((b) => ({ value: b.id, label: b.name })),
              ]}
            />
          </div>

          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="isVip"
              checked={formState.isVip}
              onChange={(e) => setFormState({ ...formState, isVip: e.target.checked })}
              className="w-4 h-4 text-[#582F8E] rounded focus:ring-[#582F8E]"
            />
            <label htmlFor="isVip" className="text-sm font-medium text-[#1E293B]">
              تحديد هذه المحطة كمحطة VIP مخصصة لتجهيز العرسان
            </label>
          </div>

          <div className="pt-4 flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" className="bg-[#582F8E] hover:bg-[#482575] text-white">
              حفظ الكرسي
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
