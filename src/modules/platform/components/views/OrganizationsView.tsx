import React, { useState } from 'react';
import {
  Building2,
  Store,
  MapPin,
  Search,
  CheckCircle,
  AlertCircle,
  Phone,
  Layers,
  ArrowRightLeft,
  Eye,
} from 'lucide-react';
import { storage } from '../../../../services/storage';
import { subscriptionStorage } from '../../../../services/subscriptionStorage';
import { Business, Branch, Provider, UserRole } from '../../../../types';
import { platformDataService } from '../../services/platformDataService';
import { platformAuditService } from '../../services/platformAuditService';

interface OrganizationsViewProps {
  currentAdmin: { id: string; role: UserRole; name?: string };
  onRefresh: () => void;
}

export const OrganizationsView: React.FC<OrganizationsViewProps> = ({ currentAdmin, onRefresh }) => {
  const [activeTab, setActiveTab] = useState<'businesses' | 'providers' | 'branches'>('businesses');
  const [searchTerm, setSearchTerm] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Branch relocate modal
  const [relocateBranch, setRelocateBranch] = useState<Branch | null>(null);
  const [targetBusinessId, setTargetBusinessId] = useState('');
  const [relocateReason, setRelocateReason] = useState('');

  const providers = storage.getProviders();
  const businesses = storage.getBusinesses();
  const branches = businesses.flatMap((b) => storage.getBranches(b.id));

  const filteredBusinesses = businesses.filter(
    (b) =>
      b.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredBranches = branches.filter(
    (br) =>
      br.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      br.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
      br.address.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleBranchRelocateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!relocateBranch) return;

    try {
      platformDataService.relocateBranch(
        relocateBranch.id,
        targetBusinessId,
        currentAdmin,
        relocateReason
      );
      setFeedbackMsg({
        type: 'success',
        text: `تم توثيق طلب نقل الفرع "${relocateBranch.name}" واعتماد الضوابط الرقابية.`,
      });
      setRelocateBranch(null);
      setRelocateReason('');
      onRefresh();
    } catch (err: any) {
      setFeedbackMsg({
        type: 'error',
        text: err?.message || 'فشلت عملية نقل الفرع.',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-nav Tabs */}
      <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
        <div className="flex items-center gap-2">
          {[
            { id: 'businesses', label: 'الشركات والأنشطة' },
            { id: 'providers', label: 'المزودين الرئيسيين' },
            { id: 'branches', label: 'دليل الفروع التشغيلية' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2 rounded-[10px] text-xs font-bold transition ${
                activeTab === tab.id
                  ? 'bg-[#582F8E] text-white shadow-xs'
                  : 'bg-white text-[#64748B] hover:text-[#1E293B] border border-[#E2E8F0]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="text-xs text-[#64748B]">
          {businesses.length} منشأة معتمدة عبر {branches.length} فرع
        </div>
      </div>

      {feedbackMsg && (
        <div
          className={`p-3 rounded-[12px] text-xs flex items-center justify-between border ${
            feedbackMsg.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedbackMsg.type === 'success' ? (
              <CheckCircle className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600" />
            )}
            <span>{feedbackMsg.text}</span>
          </div>
          <button onClick={() => setFeedbackMsg(null)} className="text-xs font-bold hover:underline">
            إغلاق
          </button>
        </div>
      )}

      {/* Tab 1: Businesses */}
      {activeTab === 'businesses' && (
        <div className="bg-white border border-[#E2E8F0] rounded-[16px] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="relative w-72">
              <Search className="w-4 h-4 text-[#64748B] absolute right-3 top-3" />
              <input
                type="text"
                placeholder="بحث عن منشأة أو نشاط..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pr-9 pl-3 py-2 text-xs border border-[#E2E8F0] rounded-[10px] focus:outline-none focus:border-[#582F8E] bg-[#F8FAFC]"
              />
            </div>
            <span className="text-xs text-[#64748B]">{filteredBusinesses.length} منشأة</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredBusinesses.map((biz) => {
              const bizBranches = storage.getBranches(biz.id);
              const bizBookings = storage.getBookings(biz.id);
              const sub = subscriptionStorage.getSubscriptionByBusinessId(biz.id);
              return (
                <div key={biz.id} className="border border-[#E2E8F0] rounded-[14px] p-4 bg-[#F8FAFC] space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-bold text-sm text-[#1E293B]">{biz.name}</h4>
                      <span className="text-[11px] font-mono text-[#582F8E]">{biz.type}</span>
                    </div>
                    <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-[11px] font-semibold">
                      نشطة
                    </span>
                  </div>

                  <div className="space-y-1 text-xs text-[#64748B] pt-2 border-t border-slate-200/60">
                    <div className="flex justify-between">
                      <span>الفروع التابعة:</span>
                      <span className="font-bold text-[#1E293B]">{bizBranches.length} فرع</span>
                    </div>
                    <div className="flex justify-between">
                      <span>إجمالي الحجوزات:</span>
                      <span className="font-bold text-[#1E293B]">{bizBookings.length} حجز</span>
                    </div>
                    <div className="flex justify-between">
                      <span>حالة الاشتراك:</span>
                      <span className="font-medium text-[#582F8E]">{sub?.status || 'trial'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>ربط المتجر:</span>
                      <span className="text-emerald-700 font-medium">{sub?.marketplaceConnectionStatus || 'connected'}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 2: Providers */}
      {activeTab === 'providers' && (
        <div className="bg-white border border-[#E2E8F0] rounded-[16px] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#1E293B]">المزودين المعتمدين بالمنصة</h3>
            <span className="text-xs text-[#64748B]">{providers.length} مزود</span>
          </div>

          <div className="space-y-4">
            {providers.map((p) => {
              const pBiz = businesses.filter((b) => b.providerId === p.id);
              return (
                <div key={p.id} className="border border-[#E2E8F0] rounded-[14px] p-5 bg-[#F8FAFC] space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-base text-[#1E293B]">{p.name}</h4>
                      <span className="text-xs text-[#64748B]">{p.legalName} • {p.city}</span>
                    </div>
                    <span className="text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded text-xs font-semibold">
                      مزود ساري التراخيص
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs">
                    <div className="bg-white p-2.5 rounded-[10px] border border-slate-200">
                      <span className="text-[#64748B] block text-[11px]">الهاتف الرئيسي</span>
                      <span className="font-bold text-[#1E293B]">{p.phone}</span>
                    </div>
                    <div className="bg-white p-2.5 rounded-[10px] border border-slate-200">
                      <span className="text-[#64748B] block text-[11px]">السجل التجاري</span>
                      <span className="font-mono text-[#1E293B]">{p.commercialRegistrationNumber || p.taxRegistrationNumber || 'EG-TAX-7890'}</span>
                    </div>
                    <div className="bg-white p-2.5 rounded-[10px] border border-slate-200">
                      <span className="text-[#64748B] block text-[11px]">المنشآت المسجلة</span>
                      <span className="font-bold text-[#582F8E]">{pBiz.length} منشأة</span>
                    </div>
                    <div className="bg-white p-2.5 rounded-[10px] border border-slate-200">
                      <span className="text-[#64748B] block text-[11px]">بادئة الفواتير</span>
                      <span className="font-mono text-[#1E293B]">{p.invoiceSettings?.prefix || 'INV-EG'}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 3: Branches */}
      {activeTab === 'branches' && (
        <div className="bg-white border border-[#E2E8F0] rounded-[16px] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="relative w-72">
              <Search className="w-4 h-4 text-[#64748B] absolute right-3 top-3" />
              <input
                type="text"
                placeholder="بحث باسم الفرع أو المدينة..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pr-9 pl-3 py-2 text-xs border border-[#E2E8F0] rounded-[10px] focus:outline-none focus:border-[#582F8E] bg-[#F8FAFC]"
              />
            </div>
            <span className="text-xs text-[#64748B]">{filteredBranches.length} فرع</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B] bg-[#F8FAFC]">
                  <th className="py-3 px-3">الفرع التشغيلي</th>
                  <th className="py-3 px-3">المنشأة التابع لها</th>
                  <th className="py-3 px-3">المدينة والعنوان</th>
                  <th className="py-3 px-3">الهاتف</th>
                  <th className="py-3 px-3">الحالة</th>
                  <th className="py-3 px-3 text-center">إجراء النقل الإداري</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filteredBranches.map((br) => {
                  const biz = businesses.find((b) => b.id === br.businessId);
                  return (
                    <tr key={br.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 px-3 font-medium text-[#1E293B]">
                        <div>{br.name}</div>
                        <div className="text-[10px] font-mono text-[#64748B]">{br.code}</div>
                      </td>
                      <td className="py-3 px-3 text-[#1E293B] font-semibold">{biz?.name || br.businessId}</td>
                      <td className="py-3 px-3 text-[#64748B]">
                        <div>{br.city}</div>
                        <div className="text-[11px] truncate max-w-xs">{br.address}</div>
                      </td>
                      <td className="py-3 px-3 text-[#64748B]">{br.phone}</td>
                      <td className="py-3 px-3">
                        <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-[11px] font-medium">
                          {br.isActive ? 'مفعل' : 'معطل'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <button
                          onClick={() => {
                            setRelocateBranch(br);
                            setTargetBusinessId(businesses[0]?.id || '');
                            setRelocateReason('');
                          }}
                          className="px-2.5 py-1 text-[#582F8E] bg-purple-50 hover:bg-purple-100 rounded-[8px] text-[11px] font-bold transition flex items-center gap-1 mx-auto"
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5" />
                          نقل المنشأة
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Relocate Branch Modal */}
      {relocateBranch && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-[16px] max-w-md w-full p-6 shadow-xl space-y-4 border border-[#E2E8F0]">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2 text-[#582F8E]">
                <ArrowRightLeft className="w-5 h-5" />
                <h3 className="font-bold text-sm text-[#1E293B]">نقل الفرع إدارياً بين المنشآت</h3>
              </div>
              <button onClick={() => setRelocateBranch(null)} className="text-[#64748B] hover:text-[#1E293B] text-xs">
                ✕
              </button>
            </div>

            <form onSubmit={handleBranchRelocateSubmit} className="space-y-3 text-xs">
              <div>
                <span className="text-[#64748B]">الفرع المراد نقله:</span>
                <div className="font-bold text-sm text-[#1E293B] mt-0.5">{relocateBranch.name} ({relocateBranch.city})</div>
              </div>

              <div>
                <label className="block text-[#1E293B] font-semibold mb-1">المنشأة المستهدفة:</label>
                <select
                  value={targetBusinessId}
                  onChange={(e) => setTargetBusinessId(e.target.value)}
                  className="w-full border border-[#E2E8F0] rounded-[10px] p-2 text-xs bg-white text-[#1E293B] focus:border-[#582F8E] focus:outline-none"
                >
                  {businesses.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.type})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[#1E293B] font-semibold mb-1">المبرر الإداري للنقل:</label>
                <textarea
                  required
                  rows={2}
                  value={relocateReason}
                  onChange={(e) => setRelocateReason(e.target.value)}
                  placeholder="سبب إعادة تعيين الفرع للمنشأة الجديدة..."
                  className="w-full border border-[#E2E8F0] rounded-[10px] p-2 text-xs focus:border-[#582F8E] focus:outline-none bg-[#F8FAFC]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setRelocateBranch(null)}
                  className="px-4 py-2 border border-[#E2E8F0] rounded-[10px] text-[#64748B] hover:bg-slate-50 transition"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#582F8E] text-white rounded-[10px] font-bold hover:bg-[#482476] transition shadow-xs"
                >
                  تأكيد النقل والتوثيق
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
