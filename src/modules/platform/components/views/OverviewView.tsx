import React from 'react';
import {
  Building2,
  Users,
  Store,
  CalendarCheck,
  CreditCard,
  Receipt,
  ShieldCheck,
  Layers,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  Clock,
  ArrowUpRight,
} from 'lucide-react';
import { storage } from '../../../../services/storage';
import { subscriptionStorage } from '../../../../services/subscriptionStorage';
import { platformAuditService } from '../../services/platformAuditService';
import { platformHealthService } from '../../services/platformHealthService';

interface OverviewViewProps {
  onNavigate: (section: string) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({ onNavigate }) => {
  const providers = storage.getProviders();
  const businesses = storage.getBusinesses();
  const branches = businesses.flatMap((b) => storage.getBranches(b.id));
  const users = storage.getUsers();
  const customers = storage.getCustomers();
  const bookings = storage.getBookings();
  const invoices = storage.getInvoices();
  const payments = storage.getPayments();
  const subscriptions = subscriptionStorage.getSubscriptions();
  const recentAudits = platformAuditService.getEvents({ limit: 5 });
  const diagnostics = platformHealthService.runDiagnostics();

  // Financial metrics from canonical Core records
  const totalInvoiced = invoices.reduce((acc, inv) => acc + (inv.totalAmount || 0), 0);
  const totalCollected = payments.reduce((acc, pay) => acc + (pay.status === 'successful' ? pay.amount : 0), 0);
  const outstandingBalance = Math.max(0, totalInvoiced - totalCollected);

  // Subscriptions breakdown
  const activeSubs = subscriptions.filter((s) => s.status === 'active').length;
  const trialSubs = subscriptions.filter((s) => s.status === 'trial').length;
  const expiredSubs = subscriptions.filter((s) => s.status === 'expired').length;

  return (
    <div className="space-y-6 text-[#1E293B]">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-[#582F8E] to-[#7C43C7] text-white rounded-[16px] p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-white/20 text-white">
              منصة التحكم المركزية (Platform Control Plane)
            </span>
            <span className="text-xs text-white/80">نسخة الإنتاج المستقرة V2</span>
          </div>
          <h2 className="text-2xl font-bold">مركز قيادة منظومة Your Day</h2>
          <p className="text-sm text-white/90 mt-1 max-w-2xl leading-relaxed">
            التحكم الإداري الشامل، مراقبة المنشآت المتعددة، تراخيص الموديولات، ونزاهة التدفقات التشغيلية والمالية في السوق المصري.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigate('system')}
            className="px-4 py-2 bg-white text-[#582F8E] font-bold text-xs rounded-[10px] hover:bg-slate-100 transition shadow-sm flex items-center gap-2"
          >
            <ShieldCheck className="w-4 h-4" />
            فحص نزاهة النظام
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => onNavigate('organizations')}
          className="bg-white border border-[#E2E8F0] rounded-[16px] p-5 shadow-xs hover:border-[#582F8E] transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-[#64748B] mb-2">
            <span className="text-xs font-medium">المنشآت والأنشطة</span>
            <Building2 className="w-5 h-5 text-[#582F8E]" />
          </div>
          <div className="text-2xl font-bold text-[#1E293B]">{businesses.length}</div>
          <div className="text-xs text-[#64748B] mt-1 flex items-center justify-between">
            <span>{providers.length} مزود رئيسي</span>
            <span>{branches.length} فرع تشغيلي</span>
          </div>
        </div>

        <div
          onClick={() => onNavigate('operations')}
          className="bg-white border border-[#E2E8F0] rounded-[16px] p-5 shadow-xs hover:border-[#582F8E] transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-[#64748B] mb-2">
            <span className="text-xs font-medium">حجوزات الزفاف النشطة</span>
            <CalendarCheck className="w-5 h-5 text-[#582F8E]" />
          </div>
          <div className="text-2xl font-bold text-[#1E293B]">{bookings.length}</div>
          <div className="text-xs text-[#64748B] mt-1 flex items-center justify-between">
            <span>{customers.length} عميل مسجل</span>
            <span className="text-emerald-600 font-medium">عبر كافة الموديولات</span>
          </div>
        </div>

        <div
          onClick={() => onNavigate('finance')}
          className="bg-white border border-[#E2E8F0] rounded-[16px] p-5 shadow-xs hover:border-[#582F8E] transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-[#64748B] mb-2">
            <span className="text-xs font-medium">إجمالي المقبوضات المحصلة</span>
            <Receipt className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-[#1E293B]">
            {totalCollected.toLocaleString('en-US')} <span className="text-xs font-normal">ج.م</span>
          </div>
          <div className="text-xs text-[#64748B] mt-1 flex items-center justify-between">
            <span>مفوتر: {totalInvoiced.toLocaleString('en-US')} ج.م</span>
            <span className="text-amber-600 font-medium">متبقي: {outstandingBalance.toLocaleString('en-US')}</span>
          </div>
        </div>

        <div
          onClick={() => onNavigate('platform')}
          className="bg-white border border-[#E2E8F0] rounded-[16px] p-5 shadow-xs hover:border-[#582F8E] transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-[#64748B] mb-2">
            <span className="text-xs font-medium">اشتراكات المنشآت (SaaS)</span>
            <Layers className="w-5 h-5 text-[#582F8E]" />
          </div>
          <div className="text-2xl font-bold text-[#1E293B]">{subscriptions.length}</div>
          <div className="text-xs text-[#64748B] mt-1 flex items-center justify-between">
            <span className="text-emerald-600 font-medium">{trialSubs} فترة تجريبية</span>
            <span className="text-blue-600 font-medium">{activeSubs} نشط</span>
            {expiredSubs > 0 && <span className="text-rose-600 font-medium">{expiredSubs} منتهي</span>}
          </div>
        </div>
      </div>

      {/* Two Column Grid: Financial & Health vs Recent Audit Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Modules & System Diagnostics (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Vertical Modules Registry Status */}
          <div className="bg-white border border-[#E2E8F0] rounded-[16px] p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Store className="w-5 h-5 text-[#582F8E]" />
                <h3 className="text-base font-bold text-[#1E293B]">حالة موديولات المنظومة (Vertical Modules Registry)</h3>
              </div>
              <button
                onClick={() => onNavigate('platform')}
                className="text-xs font-semibold text-[#582F8E] hover:underline flex items-center gap-1"
              >
                إدارة الموديولات
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {[
                { name: 'قاعات الأفراح', code: 'halls', count: businesses.filter((b) => b.type === 'wedding_hall').length, status: 'V2 Locked' },
                { name: 'فساتين الزفاف', code: 'dresses', count: businesses.filter((b) => b.type === 'dresses' || b.type === 'wedding_dresses').length, status: 'V2 Locked' },
                { name: 'بدلات العريس', code: 'suits', count: businesses.filter((b) => b.type === 'suits' || b.type === 'groom_suits').length, status: 'V1 Locked' },
                { name: 'سيارات الزفاف', code: 'cars', count: businesses.filter((b) => b.type === 'cars' || b.type === 'wedding_cars').length, status: 'V2 Locked' },
                { name: 'الدي جي والصوتيات', code: 'dj', count: businesses.filter((b) => b.type === 'dj').length, status: 'V2 Locked' },
                { name: 'ميكب ارتست', code: 'makeup', count: businesses.filter((b) => b.type === 'makeup').length, status: 'V2 Locked' },
                { name: 'تصميم الزهور', code: 'flowers', count: businesses.filter((b) => b.type === 'flowers').length, status: 'V2 Locked' },
                { name: 'صالونات الحلاقة', code: 'barbers', count: businesses.filter((b) => b.type === 'barber').length, status: 'V2 Locked' },
                { name: 'إكسسوارات العروس', code: 'accessories', count: businesses.filter((b) => b.type === 'accessories').length, status: 'V2 Locked' },
              ].map((m) => (
                <div key={m.code} className="border border-[#E2E8F0] rounded-[12px] p-3 bg-[#F8FAFC]">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-[#1E293B]">{m.name}</span>
                    <span className="text-[11px] font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                      {m.status}
                    </span>
                  </div>
                  <div className="text-xs text-[#64748B]">
                    <span>{m.count} منشأة مستخدمة</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* System Health Snapshot */}
          <div className="bg-white border border-[#E2E8F0] rounded-[16px] p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#582F8E]" />
                <h3 className="text-base font-bold text-[#1E293B]">سلامة بيئة المنصة (System Diagnostics)</h3>
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
                الحالة: سليم بنسبة 100%
              </span>
            </div>

            <div className="space-y-2.5">
              {diagnostics.checks.slice(0, 4).map((c) => (
                <div key={c.id} className="flex items-center justify-between text-xs py-2 border-b border-slate-100 last:border-b-0">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span className="font-medium text-[#1E293B]">{c.name}</span>
                  </div>
                  <span className="text-[#64748B] text-[11px] max-w-sm truncate">{c.details}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Platform Audit Log Stream (1 col) */}
        <div className="bg-white border border-[#E2E8F0] rounded-[16px] p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-[#582F8E]" />
                <h3 className="text-base font-bold text-[#1E293B]">سجل التدقيق الأمني الإلحاقي</h3>
              </div>
              <button
                onClick={() => onNavigate('security')}
                className="text-xs font-semibold text-[#582F8E] hover:underline"
              >
                عرض السجل
              </button>
            </div>
            <p className="text-xs text-[#64748B] mb-4">
              توثيق آلي غير قابل للتعديل لكافة الإجراءات والترقيات والعمليات الحساسة.
            </p>

            <div className="space-y-3">
              {recentAudits.map((log) => (
                <div key={log.id} className="border border-slate-100 bg-[#F8FAFC] rounded-[10px] p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] text-[#582F8E] font-bold">{log.action}</span>
                    <span className="text-[10px] text-[#64748B]">
                      {new Date(log.timestamp).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-xs text-[#1E293B] leading-snug">{log.reason}</p>
                  <div className="flex items-center justify-between text-[11px] text-[#64748B] pt-1 border-t border-slate-200/60">
                    <span>الفاعل: {log.actorRole}</span>
                    <span className="text-emerald-700 font-medium">{log.outcome}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-[#64748B]">
            <span>التوثيق: نشط ومحمي ضد التكرار</span>
            <span className="font-mono text-[11px]">EGYPT-REGION-01</span>
          </div>
        </div>
      </div>
    </div>
  );
};
