import React, { useState } from 'react';
import {
  ShieldCheck,
  Calendar,
  Sparkles,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Globe,
  Radio,
  Layers,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { subscriptionStorage } from '../../services/subscriptionStorage';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { MarketplaceConnectionStatus, SubscriptionPlan } from '../../types';

interface BusinessSubscriptionViewProps {
  onNavigateToPlans?: () => void;
}

export const BusinessSubscriptionView: React.FC<BusinessSubscriptionViewProps> = () => {
  const {
    currentBusiness,
    currentProvider,
    currentUser,
    currentSubscription,
    effectiveSubscriptionStatus,
    currentPlan,
    remainingTrialDays,
    daysUntilRenewal,
    isTrial,
    isSubscriptionExpired,
    marketplaceStatus,
    updateMarketplaceConnection,
    refreshSubscription,
  } = useAuth();

  const [savingMarketplace, setSavingMarketplace] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const plans = subscriptionStorage.getPlans();

  const handleMarketplaceChange = (status: MarketplaceConnectionStatus) => {
    setSavingMarketplace(true);
    updateMarketplaceConnection(status);
    setTimeout(() => {
      setSavingMarketplace(false);
      setSuccessMessage('تم تحديث حالة الربط مع سوق Your Day بنجاح');
      setTimeout(() => setSuccessMessage(null), 3000);
    }, 200);
  };

  const getStatusBadge = () => {
    switch (effectiveSubscriptionStatus) {
      case 'trial':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#F3EAFA] text-[#582F8E] border border-[#582F8E]/20">
            <Clock className="w-3.5 h-3.5" />
            فترة تجريبية سارية ({remainingTrialDays} يوم متبقي)
          </span>
        );
      case 'active':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5" />
            اشتراك رسمي نشط
          </span>
        );
      case 'expired':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-50 text-red-700 border border-red-200">
            <AlertTriangle className="w-3.5 h-3.5" />
            انتهت الفترة التجريبية
          </span>
        );
      case 'suspended':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
            <AlertTriangle className="w-3.5 h-3.5" />
            اشتراك موقوف مؤقتاً
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-300">
            اشتراك ملغي
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-[#E2E8F0]">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-black text-[#1E293B]">
              اشتراك المنشأة وباقة الـ SaaS
            </h2>
            {getStatusBadge()}
          </div>
          <p className="text-xs text-[#64748B] mt-1">
            إدارة اشتراك نظام «{currentBusiness?.name}» المستقل وإعدادات الربط الاختياري مع سوق Your Day
          </p>
        </div>
      </div>

      {successMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Expired Banner Notice (Non-aggressive, data preserved) */}
      {isSubscriptionExpired && (
        <div className="p-5 rounded-2xl bg-amber-50/80 border border-amber-300 space-y-2">
          <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <span>انتهت الفترة التجريبية لنشاط ({currentBusiness?.name})</span>
          </div>
          <p className="text-xs text-amber-800 leading-relaxed">
            كافة بياناتك، وسجلات العرسان، والحجوزات، والفواتير، والفروع محفوظة بأمان تام في المنظومة دون أي حذف.
            للاستمرار في تشغيل وإصدار الحجوزات، يرجى ترقية الاشتراك إلى إحدى باقات المنصة الرسمية أدناه أو التواصل مع إدارة المنصة.
          </p>
        </div>
      )}

      {/* Trial Countdown Card */}
      {isTrial && (
        <Card className="p-6 bg-gradient-to-l from-[#F3EAFA]/40 to-white border border-[#E2E8F0]">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#582F8E] animate-pulse" />
                <h3 className="text-sm font-extrabold text-[#1E293B]">
                  أنت الآن في الفترة التجريبية المجانية المعتمدة من المنصة
                </h3>
              </div>
              <p className="text-xs text-[#64748B]">
                تاريخ انتهاء التجربة: {currentSubscription?.trialEndDate ? new Date(currentSubscription.trialEndDate).toLocaleDateString('ar-EG', { dateStyle: 'full' }) : 'غير محدد'}
              </p>
            </div>
            <div className="text-start sm:text-end shrink-0">
              <div className="text-2xl font-black text-[#582F8E]">
                {remainingTrialDays} <span className="text-sm font-semibold text-[#64748B]">يوم متبقي</span>
              </div>
              <p className="text-[11px] text-[#64748B]">تجديد تلقائي غير مفعل</p>
            </div>
          </div>
        </Card>
      )}

      {/* Active Subscription Details */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Current Plan Card */}
        <Card className="p-5 space-y-4 md:col-span-2">
          <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
            <div>
              <span className="text-[11px] font-bold text-[#64748B] uppercase tracking-wider block">
                الباقة الحالية للنشاط
              </span>
              <h3 className="text-base font-black text-[#1E293B] mt-0.5">
                {currentPlan?.name || 'باقة مخصصة'}
              </h3>
            </div>
            <div className="text-end">
              <span className="text-lg font-black text-[#582F8E]">
                {currentSubscription?.price.toLocaleString('ar-EG')}
              </span>
              <span className="text-xs text-[#64748B] ms-1">
                {currentSubscription?.currency} / {currentSubscription?.billingCycle === 'yearly' ? 'سنوياً' : 'شهرياً'}
              </span>
            </div>
          </div>

          <p className="text-xs text-[#64748B] leading-relaxed">
            {currentPlan?.description}
          </p>

          {/* Entitlements Badges */}
          <div className="pt-2">
            <h4 className="text-xs font-bold text-[#1E293B] mb-2 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#582F8E]" />
              حدود ومزايا الباقة (Entitlements):
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <span className="text-[10px] text-[#64748B] block">الفروع المسموحة</span>
                <span className="font-extrabold text-[#1E293B]">
                  {currentPlan?.entitlements.maxBranches === -1 ? 'غير محدودة' : `${currentPlan?.entitlements.maxBranches} فرع`}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <span className="text-[10px] text-[#64748B] block">عدد الموظفين والمنسقين</span>
                <span className="font-extrabold text-[#1E293B]">
                  {currentPlan?.entitlements.maxEmployees === -1 ? 'غير محدود' : `حتى ${currentPlan?.entitlements.maxEmployees} موظف`}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <span className="text-[10px] text-[#64748B] block">التقارير والتحليلات</span>
                <span className="font-extrabold text-emerald-700">
                  {currentPlan?.entitlements.advancedReports ? 'تقارير متقدمة وذكاء أعمال' : 'تقارير تشغيلية أساسية'}
                </span>
              </div>
            </div>
          </div>

          {/* Features list */}
          <div className="pt-2 space-y-1.5">
            <span className="text-xs font-bold text-[#1E293B] block mb-1">
              المزايا المضمنة في الباقة:
            </span>
            {currentPlan?.features.map((feat, idx) => (
              <div key={idx} className="flex items-center gap-2 text-xs text-[#475569]">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#582F8E] shrink-0" />
                <span>{feat}</span>
              </div>
            ))}
          </div>
        </Card>

        {/* Marketplace Integration Setting Card */}
        <Card className="p-5 space-y-4">
          <div className="pb-3 border-b border-[#E2E8F0]">
            <h3 className="text-xs font-bold text-[#582F8E] uppercase tracking-wider flex items-center gap-1.5">
              <Globe className="w-4 h-4" />
              <span>الربط مع Your Day Marketplace</span>
            </h3>
            <p className="text-[11px] text-[#64748B] mt-1 leading-relaxed">
              نظامك يعمل بشكل مستقل تماماً (Standalone SaaS). تفعيل الربط مع سوق Your Day اختياري لعرض خدماتك أمام آلاف العرسان.
            </p>
          </div>

          <div className="space-y-2.5">
            {[
              {
                id: 'connected' as MarketplaceConnectionStatus,
                label: 'مربوط ونشط في السوق',
                desc: 'ظهور خدمات وأسعار النشاط في دليل وسوق الأعراس الموحد',
              },
              {
                id: 'not_connected' as MarketplaceConnectionStatus,
                label: 'غير مربوط (SaaS مستقل فقط)',
                desc: 'تشغيل النظام لإدارة العمليات الداخلية فقط دون الظهور بالسوق',
              },
              {
                id: 'paused' as MarketplaceConnectionStatus,
                label: 'متوقف مؤقتاً (Paused)',
                desc: 'إخفاء العروض مؤقتاً مع الحفاظ على إعدادات الربط',
              },
            ].map((opt) => (
              <label
                key={opt.id}
                className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                  marketplaceStatus === opt.id
                    ? 'border-[#582F8E] bg-[#F3EAFA]/30 ring-1 ring-[#582F8E]'
                    : 'border-[#E2E8F0] hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="marketplaceStatus"
                  value={opt.id}
                  checked={marketplaceStatus === opt.id}
                  onChange={() => handleMarketplaceChange(opt.id)}
                  disabled={savingMarketplace}
                  className="mt-0.5 text-[#582F8E] focus:ring-[#582F8E]"
                />
                <div>
                  <span className="text-xs font-bold text-[#1E293B] block">
                    {opt.label}
                  </span>
                  <span className="text-[10px] text-[#64748B] block mt-0.5 leading-normal">
                    {opt.desc}
                  </span>
                </div>
              </label>
            ))}
          </div>

          <div className="p-3 rounded-xl bg-purple-50/60 border border-purple-100 text-[11px] text-[#582F8E] leading-relaxed">
            💡 <strong>توضيح معمارية المنتج:</strong> كل نظام متخصص يعمل كبرنامج SaaS مستقل بالكامل، ويمكنك تغيير حالة الربط مع السوق في أي وقت بنقرة واحدة.
          </div>
        </Card>
      </div>

      {/* Available Plans Catalog for Upgrading */}
      <div className="pt-4 space-y-4">
        <div>
          <h3 className="text-base font-extrabold text-[#1E293B]">
            باقات المنصة المتاحة للاشتراك والترقية
          </h3>
          <p className="text-xs text-[#64748B]">
            اختر الباقة المناسبة لحجم أعمال نشاطك مع ضمان حفظ كافة بياناتك
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {plans.map((p) => {
            const isCurrent = currentPlan?.id === p.id;
            return (
              <Card
                key={p.id}
                className={`p-6 flex flex-col justify-between transition-all ${
                  isCurrent
                    ? 'border-2 border-[#582F8E] ring-2 ring-[#582F8E]/10 shadow-md'
                    : 'hover:border-[#CBD5E1]'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="text-sm font-black text-[#1E293B]">{p.name}</h4>
                      <p className="text-[11px] text-[#64748B] mt-0.5">{p.nameEn}</p>
                    </div>
                    {isCurrent && (
                      <span className="text-[10px] font-bold px-2 py-0.5 bg-[#582F8E] text-white rounded-full">
                        باقتك الحالية
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-[#64748B] leading-relaxed">
                    {p.description}
                  </p>

                  <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]">
                    <div className="text-xl font-black text-[#1E293B]">
                      {p.monthlyPrice.toLocaleString('ar-EG')}{' '}
                      <span className="text-xs font-normal text-[#64748B]">{p.currency} / شهر</span>
                    </div>
                    <div className="text-[11px] text-[#582F8E] font-semibold mt-0.5">
                      أو {p.yearlyPrice.toLocaleString('ar-EG')} {p.currency} سنوياً (خصم شهرين)
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-[#F1F5F9]">
                    <span className="text-[11px] font-bold text-[#1E293B] block">
                      المزايا الأساسية:
                    </span>
                    {p.features.map((f, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs text-[#475569]">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#582F8E] shrink-0 mt-0.5" />
                        <span className="leading-snug">{f}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-6 mt-6 border-t border-[#F1F5F9]">
                  {isCurrent ? (
                    <Button variant="outline" className="w-full text-xs font-bold" disabled>
                      الباقة المفعلة حالياً
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      className="w-full text-xs font-bold cursor-pointer"
                      onClick={() => {
                        // Notice for Mock/Demo mode
                        alert(`سيتم فتح طلب الترقية إلى ${p.name} للتواصل مع إدارة المنصة واعتماد الاشتراك.`);
                      }}
                    >
                      طلب الترقية للباقة
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
};
