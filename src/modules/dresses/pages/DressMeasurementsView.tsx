import React, { useState, useMemo } from 'react';
import {
  Ruler,
  Plus,
  Search,
  User,
  History,
  Calendar,
  Sparkles,
  Phone,
  Scissors,
  CheckCircle2,
  Clock,
  Printer,
  FileText,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { MeasurementProfileModal } from '../components/MeasurementProfileModal';
import { dressV2Storage } from '../services/dressV2Storage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { BridalMeasurementProfile } from '../types/v2';

export const DressMeasurementsView: React.FC = () => {
  const { currentBusiness, currentProvider, hasPermission } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const customers = storage.getCustomers(currentProvider?.id);
  const employees = storage.getEmployees(currentProvider?.id);
  const profiles = useMemo(() => {
    return dressV2Storage.getMeasurementProfiles(currentBusiness?.id);
  }, [currentBusiness?.id, refreshKey]);

  // Filtered profiles or customers
  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      const matchName = c.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchPhone = c.phone.includes(searchQuery);
      return matchName || matchPhone;
    });
  }, [customers, searchQuery]);

  const activeCustomer = selectedCustomerId
    ? customers.find((c) => c.id === selectedCustomerId)
    : filteredCustomers[0];

  const activeProfile = activeCustomer
    ? profiles.find((p) => p.customerId === activeCustomer.id)
    : null;

  const currentM = activeProfile?.currentMeasurements;
  const recorderEmployee = employees.find((e) => e.id === currentM?.recordedByEmployeeId);

  return (
    <div className="space-y-6 text-[#1E293B] font-['Cairo']">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#1E293B] tracking-tight">
            ملفات القياسات الرقمية للعرائس (Bridal Measurement Profiles)
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            تدوين وإدارة قياسات جسم العروس بدقة بالغة، أرشفة الإصدارات السابقة، وتوجيه فريق الخياطة والتفصيل
          </p>
        </div>

        {hasPermission('dress.edit') && (
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => {
              if (activeCustomer) setSelectedCustomerId(activeCustomer.id);
              setIsModalOpen(true);
            }}
          >
            تسجيل أو تحديث قياسات عروس
          </Button>
        )}
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Customer Selector & Search */}
        <div className="lg:col-span-4 space-y-4">
          <div className="p-4 bg-white rounded-2xl border border-[#E2E8F0] shadow-xs space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute right-3 top-3 text-[#94A3B8]" />
              <input
                type="text"
                placeholder="بحث باسم العروس أو الهاتف..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-3 pr-9 py-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#582F8E]"
              />
            </div>

            <div className="space-y-2 max-h-[500px] overflow-y-auto">
              {filteredCustomers.length === 0 ? (
                <div className="p-4 text-center text-xs text-[#94A3B8]">لا يوجد عميلات مطابقات للبحث</div>
              ) : (
                filteredCustomers.map((cust) => {
                  const hasProf = profiles.some((p) => p.customerId === cust.id);
                  const isSelected = activeCustomer?.id === cust.id;
                  return (
                    <button
                      key={cust.id}
                      onClick={() => setSelectedCustomerId(cust.id)}
                      className={`w-full p-3 text-right rounded-xl transition-all cursor-pointer flex items-center justify-between border ${
                        isSelected
                          ? 'bg-purple-50/70 border-[#582F8E] shadow-xs'
                          : 'bg-[#F8FAFC] border-[#E2E8F0] hover:bg-slate-50'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div className="text-xs font-bold text-[#1E293B] flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-[#582F8E]" />
                          {cust.name}
                        </div>
                        <div className="text-[11px] text-[#64748B] flex items-center gap-1">
                          <Phone className="w-3 h-3" />
                          {cust.phone}
                        </div>
                      </div>

                      {hasProf ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          قياسات مكتملة
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-full">
                          بانتظار القياس
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Active Measurement Profile Details */}
        <div className="lg:col-span-8 space-y-5">
          {activeCustomer ? (
            <div className="p-6 bg-white rounded-2xl border border-[#E2E8F0] shadow-xs space-y-6">
              {/* Customer Header Banner */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-5 border-b border-[#E2E8F0]">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-black text-[#1E293B]">{activeCustomer.name}</h3>
                    <span className="text-xs font-bold px-2.5 py-0.5 bg-purple-50 text-[#582F8E] rounded-full border border-purple-200">
                      كود العروس: {activeCustomer.id}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] mt-1">
                    هاتف: {activeCustomer.phone} | موعد الزفاف:{' '}
                    {activeCustomer.weddingDate ? activeCustomer.weddingDate : 'غير محدد'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    icon={<Printer className="w-4 h-4" />}
                    onClick={() => window.print()}
                  >
                    طباعة بطاقة الترزي
                  </Button>
                  <Button
                    variant="primary"
                    icon={<Ruler className="w-4 h-4" />}
                    onClick={() => {
                      setSelectedCustomerId(activeCustomer.id);
                      setIsModalOpen(true);
                    }}
                  >
                    تحديث القياسات
                  </Button>
                </div>
              </div>

              {currentM ? (
                <>
                  {/* Current Active Measurements Grid */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#582F8E] flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        القياسات المعتمدة الحالية (مرحلة: {currentM.fittingStage})
                      </h4>
                      <span className="text-[11px] text-[#64748B]">
                        مسجلة بواسطة: {recorderEmployee?.name || 'فريق الأتيليه'} |{' '}
                        {new Date(currentM.createdAt).toLocaleDateString('ar-EG')}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] text-center">
                        <span className="text-[11px] text-[#64748B] block">محيط الصدر</span>
                        <span className="text-lg font-black text-[#582F8E]">{currentM.bust}</span>
                        <span className="text-[10px] text-[#94A3B8] block">سم</span>
                      </div>
                      <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] text-center">
                        <span className="text-[11px] text-[#64748B] block">محيط الخصر</span>
                        <span className="text-lg font-black text-[#582F8E]">{currentM.waist}</span>
                        <span className="text-[10px] text-[#94A3B8] block">سم</span>
                      </div>
                      <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] text-center">
                        <span className="text-[11px] text-[#64748B] block">محيط الأرداف</span>
                        <span className="text-lg font-black text-[#582F8E]">{currentM.hips}</span>
                        <span className="text-[10px] text-[#94A3B8] block">سم</span>
                      </div>
                      <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] text-center">
                        <span className="text-[11px] text-[#64748B] block">عرض الكتفين</span>
                        <span className="text-lg font-black text-[#582F8E]">{currentM.shoulderWidth}</span>
                        <span className="text-[10px] text-[#94A3B8] block">سم</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] text-center">
                        <span className="text-[11px] text-[#64748B] block">الارتفاع بالحذاء</span>
                        <span className="text-lg font-black text-[#1E293B]">{currentM.heightWithShoes}</span>
                        <span className="text-[10px] text-[#94A3B8] block">سم</span>
                      </div>
                      <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] text-center">
                        <span className="text-[11px] text-[#64748B] block">ارتفاع الكعب</span>
                        <span className="text-lg font-black text-[#1E293B]">{currentM.heelHeight}</span>
                        <span className="text-[10px] text-[#94A3B8] block">سم</span>
                      </div>
                      <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] text-center">
                        <span className="text-[11px] text-[#64748B] block">Hollow to Hem</span>
                        <span className="text-lg font-black text-[#1E293B]">{currentM.hollowToHem}</span>
                        <span className="text-[10px] text-[#94A3B8] block">سم</span>
                      </div>
                      <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] text-center">
                        <span className="text-[11px] text-[#64748B] block">طول الكم</span>
                        <span className="text-lg font-black text-[#1E293B]">{currentM.armLength}</span>
                        <span className="text-[10px] text-[#94A3B8] block">سم</span>
                      </div>
                    </div>

                    {currentM.trainPreference && (
                      <div className="p-3 bg-purple-50/50 rounded-xl border border-purple-100 text-xs text-[#582F8E]">
                        <span className="font-bold">تفضيل الذيل والطرحة: </span>
                        <span>{currentM.trainPreference}</span>
                      </div>
                    )}

                    {currentM.notes && (
                      <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] text-xs text-[#64748B]">
                        <span className="font-bold text-[#1E293B]">ملاحظات فريق الكوتور: </span>
                        <span>{currentM.notes}</span>
                      </div>
                    )}
                  </div>

                  {/* Historical Snapshots Timeline */}
                  {activeProfile.history.length > 0 && (
                    <div className="pt-5 border-t border-[#E2E8F0] space-y-3">
                      <h4 className="text-xs font-bold text-[#1E293B] flex items-center gap-1.5">
                        <History className="w-4 h-4 text-[#582F8E]" />
                        سجل تطور القياسات التاريخية (Historical Snapshots)
                      </h4>
                      <div className="space-y-2">
                        {activeProfile.history.map((hist, index) => (
                          <div
                            key={hist.id}
                            className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2"
                          >
                            <div className="space-y-0.5">
                              <span className="font-bold text-[#1E293B]">
                                نسخة رقم {activeProfile.history.length - index} ({hist.fittingStage})
                              </span>
                              <div className="text-[11px] text-[#64748B]">
                                الصدر: {hist.bust} سم | الخصر: {hist.waist} سم | الأرداف: {hist.hips} سم |
                                Hollow-to-Hem: {hist.hollowToHem} سم
                              </div>
                            </div>
                            <span className="text-[10px] text-[#94A3B8] whitespace-nowrap">
                              {new Date(hist.createdAt).toLocaleDateString('ar-EG')}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="p-8 text-center bg-[#F8FAFC] rounded-2xl border border-dashed border-[#CBD5E1] space-y-3">
                  <div className="w-12 h-12 rounded-full bg-purple-50 text-[#582F8E] flex items-center justify-center mx-auto">
                    <Ruler className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-bold text-[#1E293B]">لم يتم تسجيل قياسات لهذه العروس حتى الآن</h4>
                  <p className="text-xs text-[#64748B] max-w-sm mx-auto">
                    سجلي قياسات الصدر، الخصر، الأرداف، الارتفاع بالكعب، وتفضيلات الذيل للبدء في تجهيز الفستان والتعديلات.
                  </p>
                  <Button
                    variant="primary"
                    icon={<Plus className="w-4 h-4" />}
                    onClick={() => {
                      setSelectedCustomerId(activeCustomer.id);
                      setIsModalOpen(true);
                    }}
                  >
                    أخذ القياسات الرقمية الآن
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="p-12 text-center bg-white rounded-2xl border border-[#E2E8F0] text-xs text-[#94A3B8]">
              يرجى اختيار عميلة من القائمة الجانبية لعرض وتحديث قياساتها
            </div>
          )}
        </div>
      </div>

      {/* Measurement Modal */}
      <MeasurementProfileModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        customerId={selectedCustomerId || undefined}
        onSaved={() => setRefreshKey((k) => k + 1)}
      />
    </div>
  );
};
