import React, { useState, useMemo } from 'react';
import {
  UserPlus,
  Phone,
  Calendar,
  DollarSign,
  Filter,
  Plus,
  Sparkles,
  ArrowRight,
  CheckCircle,
  Clock,
  MapPin,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { djV2Storage } from '../services/djV2Storage';
import { DJLead, DJLeadStatus } from '../types/v2';
import { useAuth } from '../../../context/AuthContext';
import { DJLeadModal } from '../components/DJLeadModal';

export const DJLeadsView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency, hasPermission } = useAuth();
  const businessId = currentBusiness?.id;
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [leadToEdit, setLeadToEdit] = useState<DJLead | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const reload = () => setRefreshKey((k) => k + 1);

  const allLeads = useMemo(() => {
    if (!businessId) return [];
    return djV2Storage.getLeads(businessId, branchId);
  }, [businessId, branchId, refreshKey]);

  const filteredLeads = useMemo(() => {
    return allLeads.filter((l) => {
      if (selectedStatus !== 'all' && l.status !== selectedStatus) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = l.clientName.toLowerCase().includes(q);
        const matchesPhone = l.clientPhone.includes(q);
        const matchesVenue = (l.venue || '').toLowerCase().includes(q);
        if (!matchesName && !matchesPhone && !matchesVenue) return false;
      }
      return true;
    });
  }, [allLeads, selectedStatus, searchQuery]);

  // Pipeline summary counts
  const counts = useMemo(() => {
    const c: Record<string, number> = {
      all: allLeads.length,
      lead: 0,
      contacted: 0,
      consultation: 0,
      quotation: 0,
      negotiation: 0,
      confirmed: 0,
      completed: 0,
      lost: 0,
    };
    allLeads.forEach((l) => {
      if (c[l.status] !== undefined) c[l.status]++;
    });
    return c;
  }, [allLeads]);

  const getStatusLabel = (s: DJLeadStatus) => {
    switch (s) {
      case 'lead':
        return 'طلب جديد';
      case 'contacted':
        return 'تم التواصل';
      case 'consultation':
        return 'جلسة استماع';
      case 'quotation':
        return 'عرض أسعار';
      case 'negotiation':
        return 'قيد التفاوض';
      case 'confirmed':
        return 'تم التعاقد';
      case 'completed':
        return 'مكتمل';
      case 'lost':
        return 'ملغي / اعتذر';
      default:
        return s;
    }
  };

  const getStatusColor = (s: DJLeadStatus) => {
    switch (s) {
      case 'lead':
        return 'text-blue-700 bg-blue-50 border-blue-200';
      case 'contacted':
        return 'text-amber-700 bg-amber-50 border-amber-200';
      case 'consultation':
        return 'text-purple-700 bg-purple-50 border-purple-200';
      case 'quotation':
        return 'text-indigo-700 bg-indigo-50 border-indigo-200';
      case 'negotiation':
        return 'text-orange-700 bg-orange-50 border-orange-200';
      case 'confirmed':
        return 'text-emerald-700 bg-emerald-50 border-emerald-200';
      case 'completed':
        return 'text-teal-700 bg-teal-50 border-teal-200';
      case 'lost':
        return 'text-slate-600 bg-slate-100 border-slate-200';
      default:
        return 'text-slate-700 bg-slate-50 border-slate-200';
    }
  };

  return (
    <div className="space-y-6 text-slate-800 font-sans" dir="rtl">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <UserPlus className="w-7 h-7 text-purple-700" />
            <span>إدارة طلبات وعملاء الدي جي (DJ CRM Pipeline)</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            متابعة استفسارات العرسان، جلسات الاستماع الموسيقية، وتحويل عروض الأسعار إلى عقود معتمدة
          </p>
        </div>

        <Button
          onClick={() => {
            setLeadToEdit(null);
            setIsModalOpen(true);
          }}
          className="bg-purple-800 hover:bg-purple-900 text-white font-bold flex items-center gap-2 px-5 py-2.5 rounded-xl self-start sm:self-auto"
        >
          <Plus className="w-5 h-5" />
          <span>طلب عميل جديد</span>
        </Button>
      </div>

      {/* Pipeline Status Filter Buttons (Interactive controls) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none">
        {[
          { key: 'all', label: 'كافة الطلبات' },
          { key: 'lead', label: 'طلبات جديدة' },
          { key: 'contacted', label: 'تم التواصل' },
          { key: 'consultation', label: 'جلسة استماع' },
          { key: 'quotation', label: 'عروض أسعار' },
          { key: 'negotiation', label: 'تفاوض' },
          { key: 'confirmed', label: 'تم التعاقد' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setSelectedStatus(tab.key)}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all whitespace-nowrap flex items-center gap-1.5 ${
              selectedStatus === tab.key
                ? 'bg-purple-900 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <span>{tab.label}</span>
            <span
              className={`text-[11px] px-1.5 py-0.2 rounded-md ${
                selectedStatus === tab.key ? 'bg-purple-800 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {counts[tab.key] || 0}
            </span>
          </button>
        ))}
      </div>

      {/* Leads Cards Grid */}
      {filteredLeads.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-3">
          <UserPlus className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-700">لا توجد طلبات عملاء في هذا القسم</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            قم بتسجيل استفسارات العرسان الجديدة لجلسات الاستماع وباقات الدي جي ومتابعة مراحل التحويل المالي
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredLeads.map((lead) => (
            <div
              key={lead.id}
              className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:border-purple-300 transition-all space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">{lead.clientName}</h3>
                    <div className="flex items-center gap-1 text-slate-500 text-xs mt-0.5 font-mono">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span>{lead.clientPhone}</span>
                    </div>
                  </div>
                  <span className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border ${getStatusColor(lead.status)}`}>
                    {getStatusLabel(lead.status)}
                  </span>
                </div>

                {/* Metadata in clean unboxed text */}
                <div className="text-xs text-slate-600 space-y-1 pt-1 border-t border-slate-100">
                  {lead.eventDate && (
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-purple-700 shrink-0" />
                      <span>تاريخ الحفل:</span>
                      <span className="font-mono font-bold text-slate-800">{lead.eventDate}</span>
                    </div>
                  )}
                  {lead.venue && (
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-purple-700 shrink-0" />
                      <span className="truncate">{lead.venue}</span>
                    </div>
                  )}
                  {lead.estimatedBudget && (
                    <div className="flex items-center gap-1.5">
                      <TrendingUp className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>الميزانية التقديرية:</span>
                      <span className="font-bold text-emerald-700">
                        {lead.estimatedBudget.toLocaleString()} {currency || 'ج.م'}
                      </span>
                    </div>
                  )}
                </div>

                {lead.notes && (
                  <p className="text-xs text-slate-500 bg-slate-50 p-2.5 rounded-xl line-clamp-2">
                    {lead.notes}
                  </p>
                )}
              </div>

              {/* Card Footer Actions */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setLeadToEdit(lead);
                    setIsModalOpen(true);
                  }}
                  className="text-xs font-bold text-purple-800 hover:text-purple-950 transition-colors"
                >
                  تعديل ومتابعة الطلب
                </button>

                {lead.status !== 'confirmed' && (
                  <button
                    type="button"
                    onClick={() => {
                      setLeadToEdit(lead);
                      setIsModalOpen(true);
                    }}
                    className="text-xs font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-1 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200"
                  >
                    <span>تحويل لتعاقد رسمي</span>
                    <ArrowRight className="w-3.5 h-3.5 rotate-180" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Lead Modal */}
      {isModalOpen && (
        <DJLeadModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          leadToEdit={leadToEdit}
          onSaved={reload}
        />
      )}
    </div>
  );
};
