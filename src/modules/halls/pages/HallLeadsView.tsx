import React, { useState } from 'react';
import {
  Users,
  Search,
  Plus,
  Calendar,
  Phone,
  DollarSign,
  Clock,
  ArrowRight,
  UserCheck,
  FileText,
  Filter,
  CheckCircle2,
  CalendarDays,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { hallV2Storage } from '../services/hallV2Storage';
import { HallLead, HallTour, LeadStatus } from '../types/v2';
import { Button } from '../../../components/common/Button';
import { LeadModal } from '../components/LeadModal';
import { SiteTourModal } from '../components/SiteTourModal';

interface HallLeadsViewProps {
  onNavigateToQuotations?: (leadId: string) => void;
}

export const HallLeadsView: React.FC<HallLeadsViewProps> = ({ onNavigateToQuotations }) => {
  const { currentBusiness, currentBranchId, currentProvider, currency, hasPermission } = useAuth();
  const [leads, setLeads] = useState<HallLead[]>(() =>
    hallV2Storage.getLeads(currentBusiness?.id, currentBranchId)
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'pipeline' | 'table'>('pipeline');

  // Modal states
  const [isLeadModalOpen, setIsLeadModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<HallLead | null>(null);
  const [selectedLeadForTour, setSelectedLeadForTour] = useState<HallLead | null>(null);

  const refreshLeads = () => {
    setLeads(hallV2Storage.getLeads(currentBusiness?.id, currentBranchId));
  };

  const handleSaveLead = (lead: HallLead) => {
    hallV2Storage.saveLead(lead);
    refreshLeads();
  };

  const handleSaveTour = (tour: HallTour) => {
    if (!selectedLeadForTour) return;
    const updatedLead: HallLead = {
      ...selectedLeadForTour,
      status: 'tour_scheduled',
      tours: [...selectedLeadForTour.tours, tour],
      updatedAt: new Date().toISOString(),
    };
    hallV2Storage.saveLead(updatedLead);
    refreshLeads();
  };

  const handleConvertToCustomer = (leadId: string) => {
    const cust = hallV2Storage.convertLeadToCustomer(leadId, currentProvider?.id || 'prov_egypt_1');
    if (cust) {
      refreshLeads();
    }
  };

  const filteredLeads = leads.filter((l) => {
    const matchesSearch =
      l.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      l.phone.includes(searchQuery) ||
      (l.notes && l.notes.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStatus = statusFilter === 'all' || l.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const pipelineStages: { id: LeadStatus; label: string; count: number }[] = [
    { id: 'new', label: 'استفسار جديد', count: leads.filter((l) => l.status === 'new').length },
    { id: 'contacted', label: 'تم التواصل', count: leads.filter((l) => l.status === 'contacted').length },
    { id: 'tour_scheduled', label: 'معاينة مجدولة', count: leads.filter((l) => l.status === 'tour_scheduled').length },
    { id: 'proposal_sent', label: 'عرض سعر مرسل', count: leads.filter((l) => l.status === 'proposal_sent').length },
    { id: 'converted', label: 'حجز مؤكد', count: leads.filter((l) => l.status === 'converted').length },
    { id: 'lost', label: 'ملغي / غير مهتم', count: leads.filter((l) => l.status === 'lost').length },
  ];

  return (
    <div className="space-y-6">
      {/* Top Header & Metrics */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1E293B] flex items-center gap-2">
            <Users className="w-5 h-5 text-[#582F8E]" />
            <span>إدارة العملاء المحتملين والجولات (CRM & Inquiries)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            متابعة مسار مبيعات القاعة، جدولة معاينات العرسان، والتحويل المباشر لعملاء معتمدين بدون تكرار بيانات.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
            <button
              onClick={() => setViewMode('pipeline')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                viewMode === 'pipeline' ? 'bg-white text-[#582F8E] shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              مسار المبيعات (Kanban)
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                viewMode === 'table' ? 'bg-white text-[#582F8E] shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              جدول الاستفسارات
            </button>
          </div>

          <Button
            variant="primary"
            onClick={() => {
              setEditingLead(null);
              setIsLeadModalOpen(true);
            }}
            icon={<Plus className="w-4 h-4" />}
          >
            تسجيل استفسار جديد
          </Button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-[16px] border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-center gap-3 justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
          <input
            type="text"
            placeholder="بحث بالاسم أو الهاتف أو الملاحظات..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pr-9 pl-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:border-[#582F8E]"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto">
          <span className="text-xs text-slate-500 shrink-0 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> تصفية:
          </span>
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-2.5 py-1 text-xs rounded-md font-medium whitespace-nowrap transition-colors ${
              statusFilter === 'all' ? 'bg-[#582F8E] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            الكل ({leads.length})
          </button>
          {pipelineStages.map((stage) => (
            <button
              key={stage.id}
              onClick={() => setStatusFilter(stage.id)}
              className={`px-2.5 py-1 text-xs rounded-md font-medium whitespace-nowrap transition-colors ${
                statusFilter === stage.id ? 'bg-[#582F8E] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {stage.label} ({stage.count})
            </button>
          ))}
        </div>
      </div>

      {/* Main Content Area: Kanban Pipeline or Table View */}
      {viewMode === 'pipeline' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {pipelineStages.map((stage) => {
            const stageLeads = filteredLeads.filter((l) => l.status === stage.id);
            return (
              <div key={stage.id} className="bg-slate-50/80 rounded-[14px] p-2.5 border border-slate-200/70 flex flex-col min-h-[420px]">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200">
                  <span className="text-xs font-bold text-slate-800">{stage.label}</span>
                  <span className="text-[11px] font-mono text-slate-500 bg-white px-2 py-0.5 rounded-full border border-slate-200">
                    {stageLeads.length}
                  </span>
                </div>

                <div className="space-y-2.5 flex-1 overflow-y-auto">
                  {stageLeads.map((lead) => (
                    <div
                      key={lead.id}
                      className="bg-white p-3 rounded-[12px] border border-slate-200/90 shadow-2xs hover:shadow-sm transition-shadow space-y-2"
                    >
                      <div className="flex items-start justify-between">
                        <h4 className="text-xs font-bold text-slate-900">{lead.customerName}</h4>
                        {lead.customerId && (
                          <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-medium">
                            عميل معتمد
                          </span>
                        )}
                      </div>

                      <div className="text-[11px] text-slate-600 space-y-1">
                        <div className="flex items-center gap-1.5 text-slate-500">
                          <Phone className="w-3 h-3 text-slate-400" />
                          <span className="font-mono">{lead.phone}</span>
                        </div>
                        {lead.preferredDate && (
                          <div className="flex items-center gap-1.5 text-slate-500">
                            <Calendar className="w-3 h-3 text-slate-400" />
                            <span>{lead.preferredDate}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-1.5 text-slate-500">
                          <Users className="w-3 h-3 text-slate-400" />
                          <span>{lead.estimatedGuests} فرد</span>
                          {lead.budget && (
                            <>
                              <span className="text-slate-300">·</span>
                              <span className="font-mono text-purple-900 font-bold">{lead.budget.toLocaleString()} {currency}</span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Site Tours count */}
                      {lead.tours.length > 0 && (
                        <div className="p-1.5 rounded bg-purple-50/70 border border-purple-100/60 text-[10px] text-[#582F8E] flex items-center justify-between">
                          <span className="flex items-center gap-1 font-medium">
                            <Clock className="w-3 h-3" /> {lead.tours.length} معاينة مسجلة
                          </span>
                          <span className="font-bold">{lead.tours[lead.tours.length - 1].status === 'completed' ? 'تمت' : 'مجدولة'}</span>
                        </div>
                      )}

                      {/* Card Action Buttons */}
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-1">
                        <button
                          onClick={() => {
                            setSelectedLeadForTour(lead);
                          }}
                          className="text-[11px] text-[#582F8E] hover:underline flex items-center gap-1"
                        >
                          <CalendarDays className="w-3 h-3" /> معاينة
                        </button>

                        {!lead.customerId && lead.status !== 'converted' && (
                          <button
                            onClick={() => handleConvertToCustomer(lead.id)}
                            className="text-[11px] text-emerald-700 hover:underline flex items-center gap-1 font-semibold"
                            title="تحويل العميل المحتمل لسجل عميل معتمد في النظام"
                          >
                            <UserCheck className="w-3 h-3" /> اعتماد عميل
                          </button>
                        )}

                        {onNavigateToQuotations && (
                          <button
                            onClick={() => onNavigateToQuotations(lead.id)}
                            className="text-[11px] text-slate-600 hover:text-[#582F8E] flex items-center gap-1"
                            title="إنشاء عرض أسعار"
                          >
                            <FileText className="w-3 h-3" /> عرض سعر
                          </button>
                        )}
                      </div>
                    </div>
                  ))}

                  {stageLeads.length === 0 && (
                    <div className="h-24 flex items-center justify-center text-[11px] text-slate-400 border border-dashed border-slate-200 rounded-lg">
                      لا توجد استفسارات
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Tabular View */
        <div className="bg-white rounded-[16px] border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4 font-bold">اسم العميل / العريس</th>
                  <th className="py-3 px-4 font-bold">الهاتف</th>
                  <th className="py-3 px-4 font-bold">التاريخ المطلوب</th>
                  <th className="py-3 px-4 font-bold">المدعوون</th>
                  <th className="py-3 px-4 font-bold">الميزانية</th>
                  <th className="py-3 px-4 font-bold">المصدر</th>
                  <th className="py-3 px-4 font-bold">الحالة</th>
                  <th className="py-3 px-4 font-bold">المعاينات</th>
                  <th className="py-3 px-4 font-bold text-center">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLeads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-900">
                      <div>{lead.customerName}</div>
                      {lead.customerId && (
                        <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1 rounded">معتمد بالنظام</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">{lead.phone}</td>
                    <td className="py-3 px-4 text-slate-600">{lead.preferredDate || '—'}</td>
                    <td className="py-3 px-4 font-mono">{lead.estimatedGuests} فرد</td>
                    <td className="py-3 px-4 font-mono font-bold text-purple-900">
                      {lead.budget ? `${lead.budget.toLocaleString()} ${currency}` : '—'}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{lead.source}</td>
                    <td className="py-3 px-4">
                      <span className="text-xs font-medium text-slate-700">
                        {lead.status === 'converted' ? 'حجز مؤكد' : lead.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {lead.tours.length > 0 ? `${lead.tours.length} جولات` : 'لا يوجد'}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => {
                            setEditingLead(lead);
                            setIsLeadModalOpen(true);
                          }}
                          className="text-[#582F8E] hover:underline"
                        >
                          تعديل
                        </button>
                        <button
                          onClick={() => setSelectedLeadForTour(lead)}
                          className="text-slate-600 hover:underline"
                        >
                          معاينة
                        </button>
                        {!lead.customerId && (
                          <button
                            onClick={() => handleConvertToCustomer(lead.id)}
                            className="text-emerald-700 hover:underline font-bold"
                          >
                            اعتماد
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Lead Modal */}
      {isLeadModalOpen && (
        <LeadModal
          isOpen={isLeadModalOpen}
          onClose={() => setIsLeadModalOpen(false)}
          lead={editingLead}
          onSave={handleSaveLead}
        />
      )}

      {/* Site Tour Modal */}
      {selectedLeadForTour && (
        <SiteTourModal
          isOpen={!!selectedLeadForTour}
          onClose={() => setSelectedLeadForTour(null)}
          lead={selectedLeadForTour}
          onSaveTour={handleSaveTour}
        />
      )}
    </div>
  );
};
