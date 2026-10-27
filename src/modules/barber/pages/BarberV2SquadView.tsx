import React, { useState } from 'react';
import {
  Users,
  Plus,
  Calendar,
  Clock,
  Sparkles,
  Search,
  CheckCircle2,
  Trash2,
  Edit2,
  UserCheck,
  ChevronRight,
  Shield,
  Phone,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { barberV2Storage } from '../services/barberV2Storage';
import { GroomSquadV2, GroomSquadMemberV2, SquadMemberRole } from '../types/v2';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { Input, Select } from '../../../components/common/FormInputs';

const ROLE_LABELS: Record<SquadMemberRole, string> = {
  groom: 'العريس (الملك)',
  best_man: 'الإشبين (Best Man)',
  father_of_groom: 'والد العريس',
  father_of_bride: 'والد العروس',
  brother: 'شقيق العريس / العروس',
  groomsman: 'رفيق العريس (Groomsman)',
  guest: 'ضيف خاص',
};

export const BarberV2SquadView: React.FC = () => {
  const { currentBusiness, currentBranch } = useAuth();
  const businessId = currentBusiness?.id || 'biz_barber_1';
  const branchId = currentBranch?.id;

  const [squads, setSquads] = useState<GroomSquadV2[]>(() =>
    barberV2Storage.getGroomSquads(businessId, branchId)
  );
  const [selectedSquad, setSelectedSquad] = useState<GroomSquadV2 | null>(() =>
    squads.length > 0 ? squads[0] : null
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);

  // Form State for Squad
  const [squadForm, setSquadForm] = useState({
    id: '',
    groomCustomerId: '',
    groomName: '',
    weddingDate: new Date().toISOString().split('T')[0],
    readyByTime: '17:00',
    packageTier: 'royal' as const,
    locationType: 'salon' as const,
    locationAddress: '',
  });

  // Form State for Member
  const [memberForm, setMemberForm] = useState<{
    name: string;
    role: SquadMemberRole;
    phone: string;
    allocatedMinutes: number;
    serviceName: string;
    servicePrice: number;
    notes: string;
  }>({
    name: '',
    role: 'groomsman',
    phone: '',
    allocatedMinutes: 45,
    serviceName: 'تصفيف وتهذيب اللحية',
    servicePrice: 600,
    notes: '',
  });

  const refreshSquads = () => {
    const list = barberV2Storage.getGroomSquads(businessId, branchId);
    setSquads(list);
    if (selectedSquad) {
      const updated = list.find((s) => s.id === selectedSquad.id);
      setSelectedSquad(updated || (list.length > 0 ? list[0] : null));
    } else if (list.length > 0) {
      setSelectedSquad(list[0]);
    }
  };

  const handleCreateSquad = (e: React.FormEvent) => {
    e.preventDefault();
    const newSquadId = `squad_v2_${Date.now()}`;
    const newSquad: GroomSquadV2 = {
      id: newSquadId,
      businessId,
      branchId: branchId || 'branch_barber_1',
      groomCustomerId: squadForm.groomCustomerId || `cust_${Date.now()}`,
      weddingDate: squadForm.weddingDate,
      readyByTime: squadForm.readyByTime,
      packageTier: squadForm.packageTier,
      locationType: squadForm.locationType,
      locationAddress: squadForm.locationAddress,
      totalAmount: 3500,
      status: 'confirmed',
      createdAt: new Date().toISOString(),
      members: [
        {
          id: `mem_${Date.now()}_1`,
          name: squadForm.groomName || 'العريس',
          role: 'groom',
          allocatedMinutes: 90,
          scheduledStartTime: '14:30',
          scheduledEndTime: '16:00',
          services: [{ serviceId: 'srv_royal', name: 'الباقة الملكية لتجهيز العريس', price: 3500, durationMinutes: 90 }],
          status: 'pending',
          notes: 'جلسة التجهيز الرئيسية',
        },
      ],
    };

    barberV2Storage.saveGroomSquad(newSquad);
    refreshSquads();
    setSelectedSquad(newSquad);
    setIsModalOpen(false);
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSquad) return;

    const newMember: GroomSquadMemberV2 = {
      id: `mem_${Date.now()}`,
      name: memberForm.name,
      role: memberForm.role,
      phone: memberForm.phone,
      allocatedMinutes: memberForm.allocatedMinutes,
      status: 'pending',
      notes: memberForm.notes,
      services: [
        {
          serviceId: `srv_custom_${Date.now()}`,
          name: memberForm.serviceName,
          price: memberForm.servicePrice,
          durationMinutes: memberForm.allocatedMinutes,
        },
      ],
    };

    const updatedSquad: GroomSquadV2 = {
      ...selectedSquad,
      members: [...selectedSquad.members, newMember],
    };

    barberV2Storage.saveGroomSquad(updatedSquad);
    refreshSquads();
    setIsMemberModalOpen(false);
    setMemberForm({
      name: '',
      role: 'groomsman',
      phone: '',
      allocatedMinutes: 45,
      serviceName: 'تصفيف وتهذيب اللحية',
      servicePrice: 600,
      notes: '',
    });
  };

  const handleRemoveMember = (memberId: string) => {
    if (!selectedSquad) return;
    const updatedMembers = selectedSquad.members.filter((m) => m.id !== memberId);
    if (updatedMembers.length === 0) {
      alert('لا يمكن حذف جميع أعضاء الفريق.');
      return;
    }
    const updatedSquad = {
      ...selectedSquad,
      members: updatedMembers,
    };
    barberV2Storage.saveGroomSquad(updatedSquad);
    refreshSquads();
  };

  const handleMemberStatusToggle = (memberId: string) => {
    if (!selectedSquad) return;
    const updatedMembers = selectedSquad.members.map((m) => {
      if (m.id === memberId) {
        const nextStatus = m.status === 'pending' ? 'in_chair' : m.status === 'in_chair' ? 'completed' : 'pending';
        return { ...m, status: nextStatus as any };
      }
      return m;
    });

    const updatedSquad = { ...selectedSquad, members: updatedMembers };
    barberV2Storage.saveGroomSquad(updatedSquad);
    refreshSquads();
  };

  const filteredSquads = squads.filter((s) =>
    s.members.some((m) => m.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
    s.weddingDate.includes(searchQuery)
  );

  return (
    <div className="space-y-6 font-['Cairo'] text-[#1E293B]">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#582F8E]/10 text-[#582F8E] flex items-center justify-center font-bold">
              <Users className="w-5 h-5 text-[#582F8E]" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#1E293B]">فريق العريس ورفقاء الزفاف (Groom Squad V2)</h1>
              <p className="text-sm text-slate-500">
                إدارة جداول تجهيز العريس والآباء والإشبين، وتوزيع باقات الحلاقة والتصفيف المنسقة
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            onClick={() => {
              setSquadForm({
                id: '',
                groomCustomerId: '',
                groomName: '',
                weddingDate: new Date().toISOString().split('T')[0],
                readyByTime: '17:00',
                packageTier: 'royal',
                locationType: 'salon',
                locationAddress: '',
              });
              setIsModalOpen(true);
            }}
            className="bg-[#582F8E] hover:bg-[#482575] text-white flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>حجز فريق عريس جديد</span>
          </Button>
        </div>
      </div>

      {/* Main Grid: Squads List & Active Squad Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Squads List */}
        <div className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#1E293B] flex items-center gap-2">
              <span>قوائم العرسان المحجوزة</span>
              <span className="text-xs bg-[#582F8E]/10 text-[#582F8E] px-2 py-0.5 rounded-full font-bold">
                {squads.length}
              </span>
            </h2>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute start-3 top-3" />
            <input
              type="text"
              placeholder="بحث باسم العريس أو التاريخ..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full ps-9 pe-4 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-sm focus:outline-none focus:border-[#582F8E]"
            />
          </div>

          <div className="space-y-3 max-h-[600px] overflow-y-auto">
            {filteredSquads.map((squad) => {
              const groom = squad.members.find((m) => m.role === 'groom') || squad.members[0];
              const isSelected = selectedSquad?.id === squad.id;

              return (
                <div
                  key={squad.id}
                  onClick={() => setSelectedSquad(squad)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#582F8E] bg-[#F8FAFC] shadow-xs'
                      : 'border-[#E2E8F0] bg-white hover:border-[#582F8E]/40'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-bold text-[#1E293B]">{groom?.name || 'فريق العريس'}</h3>
                      <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>{squad.weddingDate}</span>
                        <span>•</span>
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>جاهزية: {squad.readyByTime}</span>
                      </div>
                    </div>
                    <span
                      className={`text-xs px-2.5 py-1 rounded-full font-bold ${
                        squad.packageTier === 'royal'
                          ? 'bg-[#582F8E] text-white'
                          : squad.packageTier === 'vip'
                          ? 'bg-[#582F8E]/15 text-[#582F8E]'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {squad.packageTier === 'royal' ? 'باقة ملكية' : squad.packageTier === 'vip' ? 'باقة VIP' : 'كلاسيك'}
                    </span>
                  </div>

                  <div className="mt-3 pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs text-slate-500">
                    <span>{squad.members.length} أفراد بالفريق</span>
                    <span className="font-bold text-[#582F8E]">{squad.totalAmount.toLocaleString()} ج.م</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Columns: Active Squad Deep Dive */}
        {selectedSquad ? (
          <div className="lg:col-span-2 space-y-6">
            {/* Squad Overview Card */}
            <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#582F8E]/10 text-[#582F8E] font-bold">
                      {selectedSquad.locationType === 'salon' ? 'بالصالون الرئيسي' : 'إيفاد خارجي / فندق'}
                    </span>
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold">
                      حالة الحجز: {selectedSquad.status === 'confirmed' ? 'مؤكد' : selectedSquad.status}
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-[#1E293B] mt-1">
                    فريق تجهيز: {selectedSquad.members.find((m) => m.role === 'groom')?.name}
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    onClick={() => setIsMemberModalOpen(true)}
                    className="bg-[#582F8E] hover:bg-[#482575] text-white text-xs flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة رفيق للفريق</span>
                  </Button>
                </div>
              </div>

              {/* Stats Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="bg-[#F8FAFC] p-3 rounded-xl border border-[#E2E8F0]">
                  <span className="text-xs text-slate-500">تاريخ الزفاف</span>
                  <p className="font-bold text-sm text-[#1E293B] mt-0.5">{selectedSquad.weddingDate}</p>
                </div>
                <div className="bg-[#F8FAFC] p-3 rounded-xl border border-[#E2E8F0]">
                  <span className="text-xs text-slate-500">اكتمال الجاهزية</span>
                  <p className="font-bold text-sm text-[#582F8E] mt-0.5">{selectedSquad.readyByTime} مساءً</p>
                </div>
                <div className="bg-[#F8FAFC] p-3 rounded-xl border border-[#E2E8F0]">
                  <span className="text-xs text-slate-500">إجمالي الأفراد</span>
                  <p className="font-bold text-sm text-[#1E293B] mt-0.5">{selectedSquad.members.length} أفراد</p>
                </div>
                <div className="bg-[#F8FAFC] p-3 rounded-xl border border-[#E2E8F0]">
                  <span className="text-xs text-slate-500">إجمالي الفاتورة</span>
                  <p className="font-bold text-sm text-emerald-700 mt-0.5">{selectedSquad.totalAmount.toLocaleString()} ج.م</p>
                </div>
              </div>
            </div>

            {/* Squad Members Timeline & Details */}
            <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-[#1E293B] text-lg">أعضاء الفريق والخدمات المجدولة</h3>
                <span className="text-xs text-slate-500">انقر على الحالة للتغيير (قيد الانتظار ← على الكرسي ← مكتمل)</span>
              </div>

              <div className="space-y-3">
                {selectedSquad.members.map((member, idx) => (
                  <div
                    key={member.id}
                    className="p-4 rounded-xl border border-[#E2E8F0] bg-white hover:border-[#582F8E]/30 transition-all flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-[#582F8E]/10 text-[#582F8E] flex items-center justify-center font-bold text-sm shrink-0">
                        {idx + 1}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-[#1E293B]">{member.name}</h4>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
                            {ROLE_LABELS[member.role] || member.role}
                          </span>
                        </div>
                        {member.phone && (
                          <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
                            <Phone className="w-3 h-3 text-slate-400" />
                            <span>{member.phone}</span>
                          </div>
                        )}
                        <div className="flex flex-wrap gap-2 mt-2">
                          {member.services.map((srv, sIdx) => (
                            <span
                              key={sIdx}
                              className="text-xs bg-[#F8FAFC] border border-[#E2E8F0] px-2.5 py-1 rounded-lg text-slate-700"
                            >
                              {srv.name} ({srv.price} ج.م - {srv.durationMinutes} د)
                            </span>
                          ))}
                        </div>
                        {member.notes && <p className="text-xs text-slate-500 mt-1.5">ملاحظات: {member.notes}</p>}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 self-end md:self-center">
                      <button
                        onClick={() => handleMemberStatusToggle(member.id)}
                        className={`text-xs px-3 py-1.5 rounded-xl font-bold transition-colors ${
                          member.status === 'completed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : member.status === 'in_chair'
                            ? 'bg-[#582F8E] text-white'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {member.status === 'completed'
                          ? 'مكتمل ✓'
                          : member.status === 'in_chair'
                          ? 'على الكرسي حالياً'
                          : 'قيد الانتظار'}
                      </button>

                      {member.role !== 'groom' && (
                        <button
                          onClick={() => handleRemoveMember(member.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                          title="حذف العضو"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="lg:col-span-2 bg-white rounded-2xl p-12 text-center border border-[#E2E8F0]">
            <p className="text-slate-500">اختر فريق عريس من القائمة لمعاينة التفاصيل وجدول الجلسات.</p>
          </div>
        )}
      </div>

      {/* Modal: New Squad */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="حجز باقة فريق عريس جديدة">
        <form onSubmit={handleCreateSquad} className="space-y-4">
          <Input
            label="اسم العريس"
            required
            placeholder="مثال: كريم الألفي"
            value={squadForm.groomName}
            onChange={(e) => setSquadForm({ ...squadForm, groomName: e.target.value })}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              type="date"
              label="تاريخ الزفاف"
              required
              value={squadForm.weddingDate}
              onChange={(e) => setSquadForm({ ...squadForm, weddingDate: e.target.value })}
            />
            <Input
              type="time"
              label="ميعاد اكتمال التجهيز"
              required
              value={squadForm.readyByTime}
              onChange={(e) => setSquadForm({ ...squadForm, readyByTime: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="مستوى الباقة"
              value={squadForm.packageTier}
              onChange={(e) => setSquadForm({ ...squadForm, packageTier: e.target.value as any })}
              options={[
                { value: 'royal', label: 'الباقة الملكية المتكاملة' },
                { value: 'vip', label: 'باقة VIP الفاخرة' },
                { value: 'classic', label: 'الباقة الكلاسيكية' },
              ]}
            />

            <Select
              label="مكان التجهيز"
              value={squadForm.locationType}
              onChange={(e) => setSquadForm({ ...squadForm, locationType: e.target.value as any })}
              options={[
                { value: 'salon', label: 'الصالون الرئيسي' },
                { value: 'hotel', label: 'فندق / جناح العريس' },
                { value: 'venue', label: 'قاعة الزفاف' },
              ]}
            />
          </div>

          {squadForm.locationType !== 'salon' && (
            <Input
              label="عنوان وموقع التجهيز الخارجي"
              placeholder="مثال: فندق الفورسيزونز - جناح 1402"
              value={squadForm.locationAddress}
              onChange={(e) => setSquadForm({ ...squadForm, locationAddress: e.target.value })}
            />
          )}

          <div className="pt-4 flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" className="bg-[#582F8E] hover:bg-[#482575] text-white">
              حفظ وتأكيد الحجز
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Add Member */}
      <Modal isOpen={isMemberModalOpen} onClose={() => setIsMemberModalOpen(false)} title="إضافة رفيق لفريق العريس">
        <form onSubmit={handleAddMember} className="space-y-4">
          <Input
            label="اسم الشخص"
            required
            placeholder="مثال: أحمد عبد الله"
            value={memberForm.name}
            onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })}
          />

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="الصفة / الدور"
              value={memberForm.role}
              onChange={(e) => setMemberForm({ ...memberForm, role: e.target.value as any })}
              options={[
                { value: 'best_man', label: 'الإشبين (Best Man)' },
                { value: 'father_of_groom', label: 'والد العريس' },
                { value: 'father_of_bride', label: 'والد العروس' },
                { value: 'brother', label: 'شقيق العريس / العروس' },
                { value: 'groomsman', label: 'رفيق العريس' },
                { value: 'guest', label: 'ضيف خاص' },
              ]}
            />

            <Input
              label="رقم الهاتف"
              placeholder="010XXXXXXXX"
              value={memberForm.phone}
              onChange={(e) => setMemberForm({ ...memberForm, phone: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="الخدمة المطلوبة"
              required
              value={memberForm.serviceName}
              onChange={(e) => setMemberForm({ ...memberForm, serviceName: e.target.value })}
            />

            <Input
              type="number"
              label="السعر (ج.م)"
              required
              value={memberForm.servicePrice}
              onChange={(e) => setMemberForm({ ...memberForm, servicePrice: Number(e.target.value) })}
            />
          </div>

          <Input
            type="number"
            label="المدة المخصصة (بالدقائق)"
            required
            value={memberForm.allocatedMinutes}
            onChange={(e) => setMemberForm({ ...memberForm, allocatedMinutes: Number(e.target.value) })}
          />

          <Input
            label="ملاحظات وتفضيلات خاصة"
            placeholder="مثال: يفضل عدم استخدام عطور قوية"
            value={memberForm.notes}
            onChange={(e) => setMemberForm({ ...memberForm, notes: e.target.value })}
          />

          <div className="pt-4 flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setIsMemberModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" className="bg-[#582F8E] hover:bg-[#482575] text-white">
              إضافة العضو للفريق
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
