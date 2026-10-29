import React, { useState } from 'react';
import {
  Layers,
  Store,
  Flag,
  Megaphone,
  CheckCircle,
  AlertCircle,
  Clock,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  Plus,
} from 'lucide-react';
import { storage } from '../../../../services/storage';
import { subscriptionStorage } from '../../../../services/subscriptionStorage';
import { UserRole } from '../../../../types';
import { platformFeatureFlagService } from '../../services/platformFeatureFlagService';
import { platformHealthService } from '../../services/platformHealthService';
import { platformSettingsService } from '../../services/platformSettingsService';

interface PlatformControlViewProps {
  currentAdmin: { id: string; role: UserRole; name?: string };
  onRefresh: () => void;
}

export const PlatformControlView: React.FC<PlatformControlViewProps> = ({ currentAdmin, onRefresh }) => {
  const [activeTab, setActiveTab] = useState<'subscriptions' | 'modules' | 'flags' | 'announcements'>('subscriptions');
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // New announcement modal
  const [showAnnModal, setShowAnnModal] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');
  const [annSeverity, setAnnSeverity] = useState<'info' | 'warning' | 'urgent'>('info');

  const businesses = storage.getBusinesses();
  const subscriptions = subscriptionStorage.getSubscriptions();
  const plans = subscriptionStorage.getPlans();
  const modules = platformHealthService.getModuleRegistry();
  const flags = platformFeatureFlagService.getAllFlags();
  const announcements = platformSettingsService.getAnnouncements();

  const handleToggleFlag = (key: string, currentEnabled: boolean) => {
    try {
      platformFeatureFlagService.setFlag(
        key,
        { enabled: !currentEnabled },
        currentAdmin,
        `تعديل حالة راية الخاصية ${key} إلى ${!currentEnabled ? 'مفعل' : 'معطل'}`
      );
      setFeedbackMsg({
        type: 'success',
        text: `تم تحديث راية الخاصية "${key}" بنجاح وتوثيق التغيير.`,
      });
      onRefresh();
    } catch (err: any) {
      setFeedbackMsg({
        type: 'error',
        text: err?.message || 'فشل تعديل راية الخاصية.',
      });
    }
  };

  const handleCreateAnnouncementSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      platformSettingsService.createAnnouncement(
        {
          title: annTitle,
          message: annMessage,
          severity: annSeverity,
          targetScope: 'platform',
          createdBy: currentAdmin.name || currentAdmin.id,
          activePeriod: {
            start: new Date().toISOString(),
            end: new Date(Date.now() + 30 * 86400000).toISOString(),
          },
        },
        currentAdmin
      );
      setFeedbackMsg({
        type: 'success',
        text: `تم بث الإعلان الإداري "${annTitle}" بنجاح عبر المنصة.`,
      });
      setShowAnnModal(false);
      setAnnTitle('');
      setAnnMessage('');
      onRefresh();
    } catch (err: any) {
      setFeedbackMsg({
        type: 'error',
        text: err?.message || 'فشل بث الإعلان الإداري.',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-nav Tabs */}
      <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
        <div className="flex items-center gap-2">
          {[
            { id: 'subscriptions', label: 'اشتراكات المنشآت (SaaS)' },
            { id: 'modules', label: 'سجل الموديولات (Module Registry)' },
            { id: 'flags', label: 'رايات الخصائص (Feature Flags)' },
            { id: 'announcements', label: 'الإعلانات الإدارية' },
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

      {/* Tab 1: Subscriptions */}
      {activeTab === 'subscriptions' && (
        <div className="bg-white border border-[#E2E8F0] rounded-[16px] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#1E293B]">إدارة اشتراكات المنشآت وتراخيص SaaS</h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                متابعة الفترات التجريبية، الباقات المعتمدة، وسعات التشغيل لكل منشأة.
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded bg-purple-50 text-[#582F8E]">
              {subscriptions.length} اشتراك
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B] bg-[#F8FAFC]">
                  <th className="py-3 px-3">المنشأة</th>
                  <th className="py-3 px-3">الباقة</th>
                  <th className="py-3 px-3">الحالة</th>
                  <th className="py-3 px-3">تاريخ البداية</th>
                  <th className="py-3 px-3">نهاية الفترة التجريبية</th>
                  <th className="py-3 px-3">الربط بالمتجر</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {subscriptions.map((sub) => {
                  const biz = businesses.find((b) => b.id === sub.businessId);
                  const plan = plans.find((p) => p.id === sub.planId);
                  return (
                    <tr key={sub.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 px-3 font-semibold text-[#1E293B]">{biz?.name || sub.businessId}</td>
                      <td className="py-3 px-3 font-medium text-[#582F8E]">{plan?.name || sub.planId}</td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                            sub.status === 'active'
                              ? 'bg-blue-50 text-blue-700'
                              : sub.status === 'trial'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {sub.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-[#64748B]">{sub.startDate?.split('T')[0]}</td>
                      <td className="py-3 px-3 text-[#64748B]">{sub.trialEndDate?.split('T')[0] || 'غير محدد'}</td>
                      <td className="py-3 px-3">
                        <span className="text-[11px] font-medium text-emerald-700">
                          {sub.marketplaceConnectionStatus || 'connected'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Modules Registry */}
      {activeTab === 'modules' && (
        <div className="bg-white border border-[#E2E8F0] rounded-[16px] p-5 shadow-xs space-y-4">
          <div>
            <h3 className="text-base font-bold text-[#1E293B]">سجل الموديولات التخصصية (Vertical Modules)</h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              كافة الموديولات الـ 9 مغلقة ومعتمدة بنزاهة العزل المتعدد للمستأجرين.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {modules.map((m) => (
              <div key={m.id} className="border border-[#E2E8F0] rounded-[14px] p-4 bg-[#F8FAFC] space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-bold text-sm text-[#1E293B]">{m.nameAr}</h4>
                    <span className="text-[11px] text-[#64748B]">{m.name}</span>
                  </div>
                  <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-[11px] font-mono font-bold">
                    {m.version}
                  </span>
                </div>
                <p className="text-xs text-[#64748B] leading-relaxed">{m.description}</p>
                <div className="pt-2 border-t border-slate-200 text-xs flex items-center justify-between">
                  <span className="font-mono text-[11px] text-[#582F8E]">{m.permissionNamespace}</span>
                  <span className="text-emerald-700 font-semibold">{m.totalActiveBusinesses} منشأة</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Feature Flags */}
      {activeTab === 'flags' && (
        <div className="bg-white border border-[#E2E8F0] rounded-[16px] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#1E293B]">رايات الخصائص الموجهة (Feature Flags)</h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                تفعيل وتعطيل الميزات التدريجي حسب النطاق (Global, Provider, Business, Module).
              </p>
            </div>
            <span className="text-xs text-[#64748B] font-mono">{flags.length} Flags</span>
          </div>

          <div className="space-y-3">
            {flags.map((f) => (
              <div
                key={f.key}
                className="border border-[#E2E8F0] rounded-[14px] p-4 bg-[#F8FAFC] flex flex-col md:flex-row items-start md:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-[#1E293B]">{f.nameAr}</span>
                    <span className="font-mono text-xs text-[#582F8E] font-medium bg-purple-50 px-2 py-0.5 rounded">
                      {f.key}
                    </span>
                    <span className="text-[11px] text-slate-500 bg-slate-200 px-1.5 py-0.2 rounded">
                      نطاق: {f.scope}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] mt-1">{f.description}</p>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => handleToggleFlag(f.key, f.enabled)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] text-xs font-bold transition shadow-2xs ${
                      f.enabled
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                    }`}
                  >
                    {f.enabled ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                    <span>{f.enabled ? 'مفعلة' : 'معطلة'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Announcements */}
      {activeTab === 'announcements' && (
        <div className="bg-white border border-[#E2E8F0] rounded-[16px] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#1E293B]">الإعلانات الإدارية المركزية</h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                بث الرسائل التنبيهية والتحديثات لمزودي الخدمة والمنشآت.
              </p>
            </div>
            <button
              onClick={() => setShowAnnModal(true)}
              className="px-3 py-1.5 bg-[#582F8E] text-white rounded-[10px] text-xs font-bold hover:bg-[#482476] transition flex items-center gap-1 shadow-xs"
            >
              <Plus className="w-4 h-4" />
              بث إعلان جديد
            </button>
          </div>

          <div className="space-y-3">
            {announcements.map((ann) => (
              <div
                key={ann.id}
                className="border border-[#E2E8F0] rounded-[14px] p-4 bg-[#F8FAFC] space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Megaphone className="w-4 h-4 text-[#582F8E]" />
                    <h4 className="font-bold text-sm text-[#1E293B]">{ann.title}</h4>
                  </div>
                  <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                    نطاق: {ann.targetScope}
                  </span>
                </div>
                <p className="text-xs text-[#64748B] leading-relaxed">{ann.message}</p>
                <div className="text-[11px] text-[#64748B] pt-2 border-t border-slate-200 flex items-center justify-between">
                  <span>تاريخ البث: {new Date(ann.createdAt).toLocaleDateString('ar-EG')}</span>
                  <span>الناشر: {ann.createdBy}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Broadcast Announcement Modal */}
      {showAnnModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-[16px] max-w-md w-full p-6 shadow-xl space-y-4 border border-[#E2E8F0]">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2 text-[#582F8E]">
                <Megaphone className="w-5 h-5" />
                <h3 className="font-bold text-sm text-[#1E293B]">بث إعلان إداري جديد</h3>
              </div>
              <button onClick={() => setShowAnnModal(false)} className="text-[#64748B] hover:text-[#1E293B] text-xs">
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateAnnouncementSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-[#1E293B] font-semibold mb-1">عنوان الإعلان:</label>
                <input
                  type="text"
                  required
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder="مثال: ترقية قواعد الأمان السحابية"
                  className="w-full border border-[#E2E8F0] rounded-[10px] p-2 text-xs focus:border-[#582F8E] focus:outline-none bg-[#F8FAFC]"
                />
              </div>

              <div>
                <label className="block text-[#1E293B] font-semibold mb-1">نص الإعلان:</label>
                <textarea
                  required
                  rows={3}
                  value={annMessage}
                  onChange={(e) => setAnnMessage(e.target.value)}
                  placeholder="اكتب تفاصيل الإعلان..."
                  className="w-full border border-[#E2E8F0] rounded-[10px] p-2 text-xs focus:border-[#582F8E] focus:outline-none bg-[#F8FAFC]"
                />
              </div>

              <div>
                <label className="block text-[#1E293B] font-semibold mb-1">مستوى الأهمية:</label>
                <select
                  value={annSeverity}
                  onChange={(e) => setAnnSeverity(e.target.value as any)}
                  className="w-full border border-[#E2E8F0] rounded-[10px] p-2 text-xs bg-white text-[#1E293B] focus:border-[#582F8E] focus:outline-none"
                >
                  <option value="info">معلومة عامة (Info)</option>
                  <option value="warning">تنبيه هام (Warning)</option>
                  <option value="urgent">عاجل وفوري (Urgent)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setShowAnnModal(false)}
                  className="px-4 py-2 border border-[#E2E8F0] rounded-[10px] text-[#64748B] hover:bg-slate-50 transition"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#582F8E] text-white rounded-[10px] font-bold hover:bg-[#482476] transition shadow-xs"
                >
                  تأكيد البث
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
