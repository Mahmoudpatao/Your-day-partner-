import React, { useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  FileText,
  Download,
  Search,
  Filter,
  CheckCircle,
  AlertCircle,
  Clock,
  Key,
  Flame,
  Lock,
} from 'lucide-react';
import { UserRole } from '../../../../types';
import { platformAuditService } from '../../services/platformAuditService';
import { platformSecurityService } from '../../services/platformSecurityService';
import { platformDataService } from '../../services/platformDataService';

interface SecurityViewProps {
  currentAdmin: { id: string; role: UserRole; name?: string };
  onRefresh: () => void;
}

export const SecurityView: React.FC<SecurityViewProps> = ({ currentAdmin, onRefresh }) => {
  const [activeTab, setActiveTab] = useState<'security_center' | 'audit_logs'>('audit_logs');
  const [searchTerm, setSearchTerm] = useState('');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Break glass modal
  const [showBreakGlassModal, setShowBreakGlassModal] = useState(false);
  const [bgScope, setBgScope] = useState('ALL_MODULES_EMERGENCY');
  const [bgReason, setBgReason] = useState('');
  const [bgMinutes, setBgMinutes] = useState(60);

  const auditEvents = platformAuditService.getEvents({
    search: searchTerm,
    severity: severityFilter === 'all' ? undefined : (severityFilter as any),
  });

  const breakGlassState = platformSecurityService.getBreakGlassState();

  const handleExportAudit = (format: 'json' | 'csv') => {
    try {
      const data = platformAuditService.exportAuditLogs(format);
      const blob = new Blob([data], { type: format === 'json' ? 'application/json' : 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `your_day_platform_audit_${Date.now()}.${format}`;
      a.click();
      URL.revokeObjectURL(url);

      platformAuditService.logEvent({
        actorId: currentAdmin.id,
        actorRole: currentAdmin.role,
        actorName: currentAdmin.name,
        action: 'AUDIT_LOGS_EXPORTED',
        targetType: 'audit_logs',
        targetId: format,
        reason: `تصدير سجلات التدقيق بصيغة ${format.toUpperCase()}`,
        outcome: 'success',
        severity: 'medium',
      });

      setFeedbackMsg({
        type: 'success',
        text: `تم تصدير سجلات التدقيق بصيغة ${format.toUpperCase()} بنجاح.`,
      });
    } catch (err: any) {
      setFeedbackMsg({
        type: 'error',
        text: err?.message || 'فشل تصدير سجلات التدقيق.',
      });
    }
  };

  const handleBreakGlassSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      platformSecurityService.requestBreakGlass(
        currentAdmin,
        bgScope,
        bgReason,
        bgMinutes
      );
      setFeedbackMsg({
        type: 'success',
        text: `تم تفعيل ترقية الطوارئ الاستثنائية لمدة ${bgMinutes} دقيقة.`,
      });
      setShowBreakGlassModal(false);
      setBgReason('');
      onRefresh();
    } catch (err: any) {
      setFeedbackMsg({
        type: 'error',
        text: err?.message || 'فشل تفعيل صلاحيات الطوارئ.',
      });
    }
  };

  const handleRevokeBreakGlass = () => {
    try {
      platformSecurityService.revokeBreakGlass(currentAdmin.id);
      setFeedbackMsg({
        type: 'success',
        text: 'تم إلغاء ترقية الطوارئ واستعادة الحماية الاعتيادية.',
      });
      onRefresh();
    } catch (err: any) {
      setFeedbackMsg({
        type: 'error',
        text: err?.message || 'فشل إلغاء ترقية الطوارئ.',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-nav Tabs */}
      <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
        <div className="flex items-center gap-2">
          {[
            { id: 'audit_logs', label: 'سجل التدقيق الأمني (Audit Logs)' },
            { id: 'security_center', label: 'مركز الأمان وسياسات الحماية' },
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
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleExportAudit('json')}
            className="px-3 py-1.5 border border-[#E2E8F0] bg-white rounded-[10px] text-xs font-bold text-[#1E293B] hover:bg-slate-50 transition flex items-center gap-1.5 shadow-2xs"
          >
            <Download className="w-3.5 h-3.5 text-[#582F8E]" />
            تصدير JSON
          </button>
          <button
            onClick={() => handleExportAudit('csv')}
            className="px-3 py-1.5 border border-[#E2E8F0] bg-white rounded-[10px] text-xs font-bold text-[#1E293B] hover:bg-slate-50 transition flex items-center gap-1.5 shadow-2xs"
          >
            <Download className="w-3.5 h-3.5 text-[#582F8E]" />
            تصدير CSV
          </button>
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

      {/* Break Glass Active Banner */}
      {breakGlassState.isElevated && (
        <div className="p-4 bg-rose-50 border border-rose-300 rounded-[16px] text-rose-900 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Flame className="w-6 h-6 text-rose-600 animate-pulse" />
            <div>
              <h4 className="font-bold text-sm">صلاحيات الطوارئ القصوى مفعلة (Emergency Break-Glass Active)</h4>
              <p className="text-xs text-rose-700 mt-0.5">
                النطاق: <span className="font-mono">{breakGlassState.scope}</span> • تنتهي الصلاحية في:{' '}
                {new Date(breakGlassState.expiresAt).toLocaleTimeString('ar-EG')} • السبب: {breakGlassState.reason}
              </p>
            </div>
          </div>
          <button
            onClick={handleRevokeBreakGlass}
            className="px-4 py-2 bg-rose-700 text-white font-bold text-xs rounded-[10px] hover:bg-rose-800 transition"
          >
            إنهاء الطوارئ فوراً
          </button>
        </div>
      )}

      {/* Tab 1: Audit Logs */}
      {activeTab === 'audit_logs' && (
        <div className="bg-white border border-[#E2E8F0] rounded-[16px] p-5 shadow-xs space-y-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-[#64748B] absolute right-3 top-3" />
              <input
                type="text"
                placeholder="بحث بالإجراء أو السبب أو الفاعل..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pr-9 pl-3 py-2 text-xs border border-[#E2E8F0] rounded-[10px] focus:outline-none focus:border-[#582F8E] bg-[#F8FAFC]"
              />
            </div>
            <div className="flex items-center gap-2 w-full md:w-auto">
              <span className="text-xs text-[#64748B]">مستوى الأهمية:</span>
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                className="text-xs border border-[#E2E8F0] rounded-[10px] px-3 py-2 bg-white text-[#1E293B] focus:outline-none focus:border-[#582F8E]"
              >
                <option value="all">كافة المستويات</option>
                <option value="critical">حرجة (Critical)</option>
                <option value="high">عالية (High)</option>
                <option value="medium">متوسطة (Medium)</option>
                <option value="low">منخفضة (Low)</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B] bg-[#F8FAFC]">
                  <th className="py-3 px-3">التوقيت</th>
                  <th className="py-3 px-3">الإجراء الموثق</th>
                  <th className="py-3 px-3">الفاعل (Actor)</th>
                  <th className="py-3 px-3">الهدف المستهدف</th>
                  <th className="py-3 px-3">المبرر الإداري</th>
                  <th className="py-3 px-3">الأهمية</th>
                  <th className="py-3 px-3">النتيجة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {auditEvents.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3 px-3 text-[#64748B] font-mono text-[11px] whitespace-nowrap">
                      {new Date(ev.timestamp).toLocaleDateString('ar-EG')}{' '}
                      {new Date(ev.timestamp).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="py-3 px-3 font-mono font-bold text-[#582F8E] text-[11px]">{ev.action}</td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-[#1E293B]">{ev.actorName || ev.actorId}</div>
                      <div className="text-[10px] text-[#64748B] font-mono">{ev.actorRole}</div>
                    </td>
                    <td className="py-3 px-3 text-[#1E293B]">
                      <div>{ev.targetType}</div>
                      <div className="text-[10px] text-[#64748B] font-mono truncate max-w-xs">{ev.targetId}</div>
                    </td>
                    <td className="py-3 px-3 text-[#1E293B] max-w-xs truncate">{ev.reason}</td>
                    <td className="py-3 px-3">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          ev.severity === 'critical'
                            ? 'bg-rose-100 text-rose-800'
                            : ev.severity === 'high'
                            ? 'bg-amber-100 text-amber-800'
                            : ev.severity === 'medium'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {ev.severity}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`text-[11px] font-semibold ${
                          ev.outcome === 'success'
                            ? 'text-emerald-700'
                            : ev.outcome === 'rejected'
                            ? 'text-amber-700'
                            : 'text-rose-700'
                        }`}
                      >
                        {ev.outcome}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Security Center */}
      {activeTab === 'security_center' && (
        <div className="bg-white border border-[#E2E8F0] rounded-[16px] p-5 shadow-xs space-y-5">
          <div>
            <h3 className="text-base font-bold text-[#1E293B]">مركز الأمان والحماية المركزية (Platform Security Center)</h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              سياسات التحقق من الهوية، عزل البيانات، وضوابط الوصول في حالات الطوارئ.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-[#E2E8F0] rounded-[14px] p-4 bg-[#F8FAFC] space-y-2">
              <div className="flex items-center gap-2 text-[#582F8E]">
                <ShieldCheck className="w-5 h-5" />
                <h4 className="font-bold text-sm text-[#1E293B]">سياسة العزل الصارم بين المنشآت</h4>
              </div>
              <p className="text-xs text-[#64748B] leading-relaxed">
                يضمن محرك ERP عدم تسريب أي حجز أو فاتورة أو عميل بين منشأة وأخرى، وتطبيق مفاتيح العزل الثنائي (providerId / businessId) في كافة الاستعلامات.
              </p>
            </div>

            <div className="border border-[#E2E8F0] rounded-[14px] p-4 bg-[#F8FAFC] space-y-2">
              <div className="flex items-center gap-2 text-[#582F8E]">
                <Key className="w-5 h-5" />
                <h4 className="font-bold text-sm text-[#1E293B]">حماية السوبر أدمن الأخير (Last Super Admin Rule)</h4>
              </div>
              <p className="text-xs text-[#64748B] leading-relaxed">
                يمنع النظام برمجياً أي محاولة لتجريد أو حذف أو تعليق آخر حساب بصلاحية Platform Super Admin، مما يضمن استمرارية الحوكمة وعدم إقفال المنصة.
              </p>
            </div>
          </div>

          <div className="p-4 border border-rose-200 bg-rose-50/50 rounded-[14px] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-rose-700">
                <Flame className="w-5 h-5" />
                <h4 className="font-bold text-sm">ترقية الطوارئ القصوى (Emergency Break-Glass Mode)</h4>
              </div>
              <p className="text-xs text-[#64748B] mt-1 max-w-xl">
                مخصص لحالات الأعطال الكبرى أو الصيانة الاستثنائية. يمنح وصولاً شاملاً مؤقتاً ومحدد التوقيت مع توثيق إلزامي في سجلات التدقيق الأمني.
              </p>
            </div>
            {!breakGlassState.isElevated ? (
              <button
                onClick={() => setShowBreakGlassModal(true)}
                className="px-4 py-2 bg-rose-600 text-white font-bold text-xs rounded-[10px] hover:bg-rose-700 transition shadow-xs"
              >
                تفعيل ترقية الطوارئ
              </button>
            ) : (
              <button
                onClick={handleRevokeBreakGlass}
                className="px-4 py-2 bg-rose-700 text-white font-bold text-xs rounded-[10px] hover:bg-rose-800 transition"
              >
                إلغاء وضع الطوارئ
              </button>
            )}
          </div>
        </div>
      )}

      {/* Break Glass Modal */}
      {showBreakGlassModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-[16px] max-w-md w-full p-6 shadow-xl space-y-4 border border-[#E2E8F0]">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2 text-rose-600">
                <Flame className="w-5 h-5" />
                <h3 className="font-bold text-sm text-[#1E293B]">تفعيل ترقية الطوارئ الاستثنائية</h3>
              </div>
              <button onClick={() => setShowBreakGlassModal(false)} className="text-[#64748B] hover:text-[#1E293B] text-xs">
                ✕
              </button>
            </div>

            <form onSubmit={handleBreakGlassSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-[#1E293B] font-semibold mb-1">نطاق الطوارئ:</label>
                <input
                  type="text"
                  required
                  value={bgScope}
                  onChange={(e) => setBgScope(e.target.value)}
                  className="w-full border border-[#E2E8F0] rounded-[10px] p-2 text-xs focus:border-[#582F8E] focus:outline-none bg-[#F8FAFC]"
                />
              </div>

              <div>
                <label className="block text-[#1E293B] font-semibold mb-1">مدة الصلاحية (بالدقائق):</label>
                <input
                  type="number"
                  min="5"
                  max="480"
                  required
                  value={bgMinutes}
                  onChange={(e) => setBgMinutes(parseInt(e.target.value) || 60)}
                  className="w-full border border-[#E2E8F0] rounded-[10px] p-2 text-xs focus:border-[#582F8E] focus:outline-none bg-[#F8FAFC]"
                />
              </div>

              <div>
                <label className="block text-[#1E293B] font-semibold mb-1">سبب الاستدعاء الطارئ (إلزامي):</label>
                <textarea
                  required
                  rows={2}
                  value={bgReason}
                  onChange={(e) => setBgReason(e.target.value)}
                  placeholder="وصف الحالة الطارئة والمبرر الإداري للترقية..."
                  className="w-full border border-[#E2E8F0] rounded-[10px] p-2 text-xs focus:border-[#582F8E] focus:outline-none bg-[#F8FAFC]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setShowBreakGlassModal(false)}
                  className="px-4 py-2 border border-[#E2E8F0] rounded-[10px] text-[#64748B] hover:bg-slate-50 transition"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-rose-600 text-white rounded-[10px] font-bold hover:bg-rose-700 transition shadow-xs"
                >
                  تأكيد التفعيل
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
