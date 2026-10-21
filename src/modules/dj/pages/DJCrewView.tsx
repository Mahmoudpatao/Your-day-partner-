import React, { useState, useMemo } from 'react';
import {
  Users,
  Plus,
  Phone,
  ShieldCheck,
  AlertTriangle,
  Calendar,
  DollarSign,
  Briefcase,
  Star,
  CheckCircle,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { djV2Storage } from '../services/djV2Storage';
import { DJCrewMember, DJCrewRole } from '../types/v2';
import { useAuth } from '../../../context/AuthContext';
import { DJCrewModal } from '../components/DJCrewModal';

export const DJCrewView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency, hasPermission } = useAuth();
  const businessId = currentBusiness?.id;
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const [selectedRole, setSelectedRole] = useState<string>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [crewToEdit, setCrewToEdit] = useState<DJCrewMember | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const reload = () => setRefreshKey((k) => k + 1);

  const rawCrew = useMemo(() => {
    if (!businessId) return [];
    return djV2Storage.getCrew(businessId, branchId);
  }, [businessId, branchId, refreshKey]);

  // Enrich with resolved employee details
  const enrichedCrew = useMemo(() => {
    return rawCrew.map((c) => djV2Storage.getResolvedCrewMember(c));
  }, [rawCrew]);

  const filteredCrew = useMemo(() => {
    return enrichedCrew.filter((c) => {
      if (selectedRole !== 'all' && c.role !== selectedRole) return false;
      return true;
    });
  }, [enrichedCrew, selectedRole]);

  const getRoleLabel = (role: DJCrewRole) => {
    switch (role) {
      case 'main_dj':
        return 'دي جي رئيسي (Main DJ)';
      case 'warmup_dj':
        return 'دي جي تحمية وافتتاحية';
      case 'sound_engineer':
        return 'مهندس صوت ومكسرات';
      case 'lighting_operator':
        return 'فني إضاءة ومؤثرات';
      case 'mc':
        return 'مقدم فقرات (MC / Host)';
      case 'technician':
        return 'فني مسرح وتوصيلات';
      case 'assistant':
        return 'مساعد فني لوجستي';
      default:
        return role;
    }
  };

  return (
    <div className="space-y-6 text-slate-800 font-sans" dir="rtl">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <Users className="w-7 h-7 text-purple-700" />
            <span>إدارة طاقم وفناني الدي جي (DJ Crew Management)</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            ربط مهندسي الصوت وفنيي الإضاءة ومقدمي الفقرات بسجلات شؤون العاملين (Core Employee) واحتساب البدلات
          </p>
        </div>

        <Button
          onClick={() => {
            setCrewToEdit(null);
            setIsModalOpen(true);
          }}
          className="bg-purple-800 hover:bg-purple-900 text-white font-bold flex items-center gap-2 px-5 py-2.5 rounded-xl self-start sm:self-auto"
        >
          <Plus className="w-5 h-5" />
          <span>إضافة عضو للطاقم</span>
        </Button>
      </div>

      {/* Role Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {[
          { key: 'all', label: 'كافة الأدوار' },
          { key: 'main_dj', label: 'الدي جي الرئيسي' },
          { key: 'sound_engineer', label: 'مهندسو الصوت' },
          { key: 'lighting_operator', label: 'فنيو الإضاءة' },
          { key: 'mc', label: 'مقدمو الفقرات (MC)' },
          { key: 'technician', label: 'الفنيون والمساعدون' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setSelectedRole(tab.key)}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all whitespace-nowrap ${
              selectedRole === tab.key
                ? 'bg-purple-900 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Crew Cards Grid */}
      {filteredCrew.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-3">
          <Users className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-700">لا يوجد أفراد مسجلون في هذا الدور</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            قم بإضافة مهندسي الصوت، فنيي الإضاءة، ودي جي الحفلات وتحديد طريقة تعويضهم المالية
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCrew.map((member) => (
            <div
              key={member.id}
              className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:border-purple-300 transition-all space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-base text-slate-900">{member.name}</h3>
                    <span className="text-xs text-purple-800 font-semibold block mt-0.5">
                      {getRoleLabel(member.role)}
                    </span>
                  </div>

                  {/* Core Employee Status Indicator */}
                  {member.isCoreEmployee ? (
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-lg border flex items-center gap-1 ${
                        member.employeeStatus === 'active'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : member.employeeStatus === 'on_leave'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-red-50 text-red-800 border-red-200'
                      }`}
                    >
                      <ShieldCheck className="w-3 h-3" />
                      <span>
                        {member.employeeStatus === 'active'
                          ? 'موظف نشط'
                          : member.employeeStatus === 'on_leave'
                          ? 'إجازة رسمية'
                          : 'غير نشط'}
                      </span>
                    </span>
                  ) : (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-blue-50 text-blue-800 border border-blue-200">
                      فني حر (Freelance)
                    </span>
                  )}
                </div>

                {/* Assignment Eligibility Alert if blocked */}
                {!member.isAssignable && (
                  <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>{member.blockReason || 'غير مؤهل للتعيين في الحفلات حالياً.'}</span>
                  </div>
                )}

                {/* Contact and Compensation details */}
                <div className="text-xs text-slate-600 space-y-1.5 pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-mono">{member.phone}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">نظام المحاسبة:</span>
                    <span className="font-bold text-slate-800">
                      {member.compensationBasis === 'per_event'
                        ? 'مقطوع لكل حفل'
                        : member.compensationBasis === 'hourly'
                        ? 'بالساعة'
                        : member.compensationBasis === 'monthly_salary'
                        ? 'راتب شهري'
                        : 'بدل شيفت'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">البدل / الأجر التشغيلي:</span>
                    <span className="font-bold text-purple-900 font-mono text-sm">
                      {member.defaultCompensationRate.toLocaleString()} {currency || 'ج.م'}
                    </span>
                  </div>
                </div>

                {member.notes && (
                  <p className="text-xs text-slate-500 bg-slate-50 p-2 rounded-xl line-clamp-2">
                    {member.notes}
                  </p>
                )}
              </div>

              {/* Card Footer Actions */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setCrewToEdit(member);
                    setIsModalOpen(true);
                  }}
                  className="text-xs font-bold text-purple-800 hover:text-purple-950 transition-colors"
                >
                  تعديل الملف والبدلات
                </button>

                <span className="text-[11px] text-slate-400 font-medium">
                  الحالة: {member.status === 'available' ? 'جاهز' : member.status === 'assigned' ? 'معين بحفل' : 'راحة'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Crew Modal */}
      {isModalOpen && (
        <DJCrewModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          crewToEdit={crewToEdit}
          onSaved={reload}
        />
      )}
    </div>
  );
};
