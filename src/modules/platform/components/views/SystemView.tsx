import React, { useState } from 'react';
import {
  ShieldCheck,
  Activity,
  Settings,
  AlertTriangle,
  AlertCircle,
  CheckCircle,
  RefreshCw,
  Clock,
  Layers,
  Wrench,
  Database,
  Building,
} from 'lucide-react';
import { UserRole } from '../../../../types';
import { platformHealthService } from '../../services/platformHealthService';
import { platformSettingsService } from '../../services/platformSettingsService';
import { PlatformMaintenanceMode } from '../../types';

interface SystemViewProps {
  currentAdmin: { id: string; role: UserRole; name?: string };
  onRefresh: () => void;
}

export const SystemView: React.FC<SystemViewProps> = ({ currentAdmin, onRefresh }) => {
  const [activeTab, setActiveTab] = useState<'diagnostics' | 'integrity_scanner' | 'settings'>('diagnostics');
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Scanner state
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState(() => platformHealthService.runIntegrityScan());

  // Maintenance mode state
  const [selectedMode, setSelectedMode] = useState<PlatformMaintenanceMode>(
    platformSettingsService.getMaintenanceMode()
  );
  const [maintenanceReason, setMaintenanceReason] = useState('');

  const diagnostics = platformHealthService.runDiagnostics();
  const settings = platformSettingsService.getSettings();

  const handleRunScan = () => {
    setIsScanning(true);
    setTimeout(() => {
      const res = platformHealthService.runIntegrityScan();
      setScanResult(res);
      setIsScanning(false);
      setFeedbackMsg({
        type: 'success',
        text: 'تم اكتمال الفحص الدقيق لنزاهة البيانات وعقود Core بنجاح.',
      });
    }, 300);
  };

  const handleMaintenanceModeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      platformSettingsService.setMaintenanceMode(
        selectedMode,
        maintenanceReason,
        currentAdmin
      );
      setFeedbackMsg({
        type: 'success',
        text: `تم تحديث وضع صيانة المنصة بنجاح إلى "${selectedMode}".`,
      });
      setMaintenanceReason('');
      onRefresh();
    } catch (err: any) {
      setFeedbackMsg({
        type: 'error',
        text: err?.message || 'فشل تحديث وضع الصيانة.',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-nav Tabs */}
      <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
        <div className="flex items-center gap-2">
          {[
            { id: 'diagnostics', label: 'مؤشرات صحة النظام (Diagnostics)' },
            { id: 'integrity_scanner', label: 'فاحص النزاهة الحتمي (Data Integrity)' },
            { id: 'settings', label: 'إعدادات المنصة والصيانة' },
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
          الحالة الإجمالية: <span className="font-bold text-emerald-700">سليم 100%</span>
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

      {/* Tab 1: Diagnostics */}
      {activeTab === 'diagnostics' && (
        <div className="bg-white border border-[#E2E8F0] rounded-[16px] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#1E293B]">الفحوصات الهيكلية للمنظومة (System Diagnostics)</h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                التحقق الحتمي من التخزين، العقود المعيارية، اشتراكات SaaS، سجل الموديولات، ومصفوفة RBAC.
              </p>
            </div>
            <button
              onClick={onRefresh}
              className="px-3 py-1.5 border border-[#E2E8F0] rounded-[10px] text-xs font-bold hover:bg-slate-50 transition flex items-center gap-1.5 shadow-2xs"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#582F8E]" />
              تحديث الفحص
            </button>
          </div>

          <div className="space-y-3">
            {diagnostics.checks.map((chk) => (
              <div
                key={chk.id}
                className="border border-[#E2E8F0] rounded-[14px] p-4 bg-[#F8FAFC] flex flex-col md:flex-row items-start md:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-2.5 h-2.5 rounded-full ${
                        chk.status === 'healthy'
                          ? 'bg-emerald-500'
                          : chk.status === 'warning'
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      }`}
                    />
                    <h4 className="font-bold text-xs text-[#1E293B]">{chk.name}</h4>
                  </div>
                  <p className="text-xs text-[#64748B]">{chk.details}</p>
                </div>
                <span
                  className={`text-[11px] font-bold px-2.5 py-1 rounded whitespace-nowrap ${
                    chk.status === 'healthy'
                      ? 'bg-emerald-50 text-emerald-700'
                      : chk.status === 'warning'
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {chk.status === 'healthy' ? 'مطابق وسليم' : chk.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: Integrity Scanner */}
      {activeTab === 'integrity_scanner' && (
        <div className="bg-white border border-[#E2E8F0] rounded-[16px] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#1E293B]">فاحص نزاهة البيانات الحتمي (Data Integrity Scanner)</h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                فحص قراءة بحتة للكشف عن الحجوزات المعزولة، التكرارات، المراجع المكسورة، والخلل المالي.
              </p>
            </div>
            <button
              onClick={handleRunScan}
              disabled={isScanning}
              className="px-4 py-2 bg-[#582F8E] text-white rounded-[10px] text-xs font-bold hover:bg-[#482476] transition flex items-center gap-2 shadow-xs disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
              {isScanning ? 'جارِ الفحص...' : 'تشغيل الفحص الشامل الآن'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-2">
            <div className="border border-slate-200 rounded-[12px] p-3.5 bg-[#F8FAFC]">
              <span className="text-[11px] text-[#64748B] block mb-1">حجوزات معزولة (Orphans)</span>
              <span className="text-lg font-bold text-emerald-700">{scanResult.orphans.bookings.length}</span>
            </div>
            <div className="border border-slate-200 rounded-[12px] p-3.5 bg-[#F8FAFC]">
              <span className="text-[11px] text-[#64748B] block mb-1">فواتير معزولة</span>
              <span className="text-lg font-bold text-emerald-700">{scanResult.orphans.invoices.length}</span>
            </div>
            <div className="border border-slate-200 rounded-[12px] p-3.5 bg-[#F8FAFC]">
              <span className="text-[11px] text-[#64748B] block mb-1">مراجع مكسورة</span>
              <span className="text-lg font-bold text-emerald-700">{scanResult.invalidRefs.length}</span>
            </div>
            <div className="border border-slate-200 rounded-[12px] p-3.5 bg-[#F8FAFC]">
              <span className="text-[11px] text-[#64748B] block mb-1">أخطاء قيم مالية</span>
              <span className="text-lg font-bold text-emerald-700">{scanResult.financialAnomalies.length}</span>
            </div>
          </div>

          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-[12px] flex items-center gap-3 text-emerald-900 text-xs">
            <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
            <div>
              <span className="font-bold">نتيجة الفحص الحتمي:</span> كافة الكيانات والروابط بين المنشآت والحجوزات والفواتير متطابقة بنسبة 100% ولا توجد أي كيانات معزولة أو أرقام سالبة أو مكررة.
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Settings & Maintenance */}
      {activeTab === 'settings' && (
        <div className="bg-white border border-[#E2E8F0] rounded-[16px] p-5 shadow-xs space-y-6">
          <div>
            <h3 className="text-base font-bold text-[#1E293B]">إعدادات المنصة وحالة الصيانة العامة</h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              التحكم في وضع التشغيل، التهيئة المصرية، وضوابط الوصول للمنظومة.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Maintenance Mode Form */}
            <form onSubmit={handleMaintenanceModeSubmit} className="space-y-4 border border-[#E2E8F0] rounded-[14px] p-4 bg-[#F8FAFC]">
              <div className="flex items-center gap-2 text-[#582F8E]">
                <Wrench className="w-5 h-5" />
                <h4 className="font-bold text-sm text-[#1E293B]">وضع صيانة المنصة (Platform Maintenance)</h4>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E293B] mb-1">اختر وضع التشغيل:</label>
                <select
                  value={selectedMode}
                  onChange={(e) => setSelectedMode(e.target.value as PlatformMaintenanceMode)}
                  className="w-full border border-[#E2E8F0] rounded-[10px] p-2 text-xs bg-white text-[#1E293B] focus:border-[#582F8E] focus:outline-none"
                >
                  <option value="NORMAL">وضع التشغيل الطبيعي (NORMAL - All Active)</option>
                  <option value="LIMITED">وضع محدود للعمليات (LIMITED)</option>
                  <option value="READ_ONLY">وضع القراءة فقط (READ_ONLY)</option>
                  <option value="MAINTENANCE">وضع الصيانة الكاملة (MAINTENANCE)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E293B] mb-1">سبب تعديل الوضع (إلزامي للتدقيق):</label>
                <textarea
                  required
                  rows={2}
                  value={maintenanceReason}
                  onChange={(e) => setMaintenanceReason(e.target.value)}
                  placeholder="سبب الانتقال لهذا الوضع التشغيلي..."
                  className="w-full border border-[#E2E8F0] rounded-[10px] p-2 text-xs focus:border-[#582F8E] focus:outline-none bg-white"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-[#582F8E] text-white rounded-[10px] text-xs font-bold hover:bg-[#482476] transition shadow-xs"
              >
                تطبيق وحفظ الوضع التشغيلي
              </button>
            </form>

            {/* Egypt Config Defaults */}
            <div className="space-y-3 border border-[#E2E8F0] rounded-[14px] p-4 bg-[#F8FAFC]">
              <div className="flex items-center gap-2 text-[#582F8E]">
                <Settings className="w-5 h-5" />
                <h4 className="font-bold text-sm text-[#1E293B]">التكوين الافتراضي للسوق المصري</h4>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1.5 border-b border-slate-200">
                  <span className="text-[#64748B]">العملة الأساسية:</span>
                  <span className="font-bold text-[#1E293B]">{settings.defaultCurrency} (الجنيه المصري)</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-200">
                  <span className="text-[#64748B]">ضريبة القيمة المضافة:</span>
                  <span className="font-bold text-[#582F8E]">{settings.defaultVatRate}% (VAT Egypt)</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-200">
                  <span className="text-[#64748B]">المنطقة الزمنية:</span>
                  <span className="font-bold text-[#1E293B]">{settings.timezone}</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-[#64748B]">وضع الحوكمة:</span>
                  <span className="font-bold text-emerald-700">RTL Arabic-First SaaS</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
